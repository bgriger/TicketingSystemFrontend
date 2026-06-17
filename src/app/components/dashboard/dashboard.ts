// src/app/components/dashboard/dashboard.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { TicketService, Ticket, Category } from '../../services/ticket';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  tickets: Ticket[] = [];
  categories: Category[] = [];
  role: string | null = '';
  showCreateForm = false;
  statusFilter = 'all';

  newTicket = {
    title: '',
    description: '',
    priority: 'Medium',
    categoryId: 0
  };

  constructor(
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.role = this.authService.getRole();
    this.loadTickets();
    this.ticketService.getCategories().subscribe({
      next: (categories) => this.categories = categories
    });
  }

  loadTickets() {
    this.ticketService.getTickets().subscribe({
      next: (tickets) => this.tickets = tickets
    });
  }

  get filteredTickets(): Ticket[] {
    if (this.statusFilter === 'all') return this.tickets;
    if (this.statusFilter === 'escalated') return this.tickets.filter(t => t.isEscalated);
    return this.tickets.filter(t => t.status === this.statusFilter);
  }

  get ticketCounts() {
    return {
      total: this.tickets.length,
      open: this.tickets.filter(t => t.status === 'Open').length,
      inProgress: this.tickets.filter(t => t.status === 'InProgress').length,
      escalated: this.tickets.filter(t => t.isEscalated).length
    };
  }

  openCreateForm() {
    this.showCreateForm = true;
  }

  cancelCreate() {
    this.showCreateForm = false;
    this.newTicket = { title: '', description: '', priority: 'Medium', categoryId: 0 };
  }

  submitTicket() {
    if (!this.newTicket.title || !this.newTicket.categoryId) return;

    this.ticketService.createTicket(this.newTicket).subscribe({
      next: () => {
        this.cancelCreate();
        this.loadTickets();
      }
    });
  }

  viewTicket(id: number) {
    this.router.navigate(['/tickets', id]);
  }

  logout() {
    this.authService.logout();
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority.toLowerCase()}`;
  }

  getStatusClass(status: string): string {
    return `status-${status.toLowerCase()}`;
  }

  isOverdue(ticket: Ticket): boolean {
    if (!ticket.slaDeadline || ticket.status === 'Resolved' || ticket.status === 'Closed') return false;
    return new Date(ticket.slaDeadline) < new Date();
  }
}
