// src/app/components/ticket-detail/ticket-detail.ts
import { Component, OnInit } from '@angular/core';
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
  ticket: Ticket | null = null;
  comments: TicketComment[] = [];
  role: string | null = '';
  newComment = '';
  isInternal = false;
  editing = false;

  editForm: UpdateTicketRequest = {
    status: '',
    priority: '',
    assignedAgentId: null
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ticketService: TicketService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.role = this.authService.getRole();
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTicket(id);
    this.loadComments(id);
  }

  loadTicket(id: number) {
    this.ticketService.getTicket(id).subscribe({
      next: (ticket) => {
        this.ticket = ticket;
        this.editForm = {
          status: ticket.status,
          priority: ticket.priority,
          assignedAgentId: ticket.assignedAgentId
        };
      },
      error: () => this.router.navigate(['/dashboard'])
    });
  }

  loadComments(id: number) {
    this.ticketService.getComments(id).subscribe({
      next: (comments) => this.comments = comments
    });
  }

  startEditing() {
    this.editing = true;
  }

  cancelEditing() {
    if (this.ticket) {
      this.editForm = {
        status: this.ticket.status,
        priority: this.ticket.priority,
        assignedAgentId: this.ticket.assignedAgentId
      };
    }
    this.editing = false;
  }

  saveTicket() {
    if (!this.ticket) return;

    this.ticketService.updateTicket(this.ticket.id, this.editForm).subscribe({
      next: (updated) => {
        this.ticket = updated;
        this.editing = false;
      }
    });
  }

  addComment() {
    if (!this.ticket || !this.newComment.trim()) return;

    const isInternal = this.role === 'Requester' ? false : this.isInternal;

    this.ticketService.addComment(this.ticket.id, this.newComment, isInternal).subscribe({
      next: (comment) => {
        this.comments.push(comment);
        this.newComment = '';
        this.isInternal = false;
      }
    });
  }

  canEdit(): boolean {
    return this.role === 'Agent' || this.role === 'TeamLead' || this.role === 'Admin';
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  isOverdue(): boolean {
    if (!this.ticket?.slaDeadline || this.ticket.status === 'Resolved' || this.ticket.status === 'Closed') return false;
    return new Date(this.ticket.slaDeadline) < new Date();
  }

  getTimeRemaining(): string {
    if (!this.ticket?.slaDeadline) return '';
    const deadline = new Date(this.ticket.slaDeadline);
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();

    if (diff <= 0) return 'Overdue';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m remaining`;
  }
}
