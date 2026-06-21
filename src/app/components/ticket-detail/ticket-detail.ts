import { Component, OnInit, signal, effect } from '@angular/core';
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
  editingField = signal<string | null>(null);
  availableAgents = signal<{ id: number, firstName: string, lastName: string }[]>([]);

  startEdit(field: string) {
    if (this.role() === 'Requester') return;
    if (field === 'assignedAgentId' && this.role() === 'Agent') return;
    if (field === 'status' && !this.ticket()?.assignedAgentId) return;
    this.editingField.set(field);
  }

  updateField(field: string, value: any) {
    const ticket = this.ticket();
    if (!ticket) return;

    const request: UpdateTicketRequest = {
      status: ticket.status,
      priority: ticket.priority,
      assignedAgentId: ticket.assignedAgentId
    };

    (request as any)[field] = value;

    if (field === 'assignedAgentId' && value != null && request.status === 'Open') {
      request.status = 'Assigned';
    }

    if (field === 'assignedAgentId' && value == null && request.status === 'Assigned') {
      request.status = 'Open';
    }

    this.ticketService.updateTicket(ticket.id, request).subscribe({
      next: (updated) => {
        this.ticket.set(updated);
        this.editingField.set(null);
      }
    });
  }

  cancelEdit() {
    this.editingField.set(null);
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ticketService: TicketService,
    private authService: AuthService
  ) {
    this.ticketId = Number(this.route.snapshot.paramMap.get('id'));

    effect(() => {
      this.authService.authChanged();
      this.loadTicket(this.ticketId);
      this.loadComments(this.ticketId);
    });
  }

  private ticketId = 0;
  private returnFilter = '';

  ngOnInit() {
    this.role.set(this.authService.getRole());
    this.returnFilter = this.route.snapshot.queryParams['from'] || 'Open';
  }

  goBack() {
    this.router.navigate(['/dashboard'], {
      queryParams: { filter: this.returnFilter }
    });
  }

  loadTicket(id: number) {
  this.ticketService.getTicket(id).subscribe({
    next: (ticket) => {
      this.ticket.set(ticket);
      if (this.role() !== 'Requester') {
        this.ticketService.getAgentsByCategory(ticket.categoryId).subscribe({
          next: (agents) => this.availableAgents.set(agents)
        });
      }
    },
    error: () => this.router.navigate(['/dashboard'])
  });
}


  loadComments(id: number) {
    this.ticketService.getComments(id).subscribe({
      next: (comments) => this.comments.set(comments)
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