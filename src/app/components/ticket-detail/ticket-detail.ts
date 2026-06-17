import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { TicketService, Ticket, TicketComment, UpdateTicketRequest } from '../../services/ticket';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ticket-detail.html',
  styleUrl: './ticket-detail.scss'
})
export class TicketDetailComponent implements OnInit {
  ticket = signal<Ticket | null>(null);
  comments = signal<TicketComment[]>([]);
  role = signal<string | null>('');
  newComment = signal('');
  isInternal = signal(false);
  editing = signal(false);
  availableAgents = signal<{ id: number, firstName: string, lastName: string }[]>([]);

  editForm = signal<UpdateTicketRequest>({
    status: '',
    priority: '',
    assignedAgentId: null
  });

  canEdit = computed(() => {
    const role = this.role();
    return role === 'Agent' || role === 'TeamLead' || role === 'Admin';
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ticketService: TicketService,
    private authService: AuthService
  ) { }

  ngOnInit() {
    this.role.set(this.authService.getRole());
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTicket(id);
    this.loadComments(id);
  }

  loadTicket(id: number) {
    this.ticketService.getTicket(id).subscribe({
      next: (ticket) => {
        this.ticket.set(ticket);
        this.editForm.set({
          status: ticket.status,
          priority: ticket.priority,
          assignedAgentId: ticket.assignedAgentId
        });
        this.ticketService.getAgentsByCategory(ticket.categoryId).subscribe({
          next: (agents) => this.availableAgents.set(agents)
        });
      },
      error: () => this.router.navigate(['/dashboard'])
    });
  }

  loadComments(id: number) {
    this.ticketService.getComments(id).subscribe({
      next: (comments) => this.comments.set(comments)
    });
  }

  startEditing() {
    this.editing.set(true);
  }

  cancelEditing() {
    const ticket = this.ticket();
    if (ticket) {
      this.editForm.set({
        status: ticket.status,
        priority: ticket.priority,
        assignedAgentId: ticket.assignedAgentId
      });
    }
    this.editing.set(false);
  }

  saveTicket() {
    const ticket = this.ticket();
    if (!ticket) return;

    this.ticketService.updateTicket(ticket.id, this.editForm()).subscribe({
      next: (updated) => {
        this.ticket.set(updated);
        this.editing.set(false);
      }
    });
  }

  addComment() {
    const ticket = this.ticket();
    const content = this.newComment().trim();
    if (!ticket || !content) return;

    const isInternal = this.role() === 'Requester' ? false : this.isInternal();

    this.ticketService.addComment(ticket.id, content, isInternal).subscribe({
      next: (comment) => {
        this.comments.update(prev => [...prev, comment]);
        this.newComment.set('');
        this.isInternal.set(false);
      }
    });
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  isOverdue(): boolean {
    const ticket = this.ticket();
    if (!ticket?.slaDeadline || ticket.status === 'Resolved' || ticket.status === 'Closed') return false;
    return new Date(ticket.slaDeadline) < new Date();
  }

  getTimeRemaining(): string {
    const ticket = this.ticket();
    if (!ticket?.slaDeadline) return '';
    const deadline = new Date(ticket.slaDeadline);
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();

    if (diff <= 0) return 'Overdue';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m remaining`;
  }
}