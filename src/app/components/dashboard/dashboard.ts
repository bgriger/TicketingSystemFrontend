// src/app/components/dashboard/dashboard.ts
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth';
import { TicketService, Ticket, Category } from '../../services/ticket';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  tickets = signal<Ticket[]>([]);
  categories = signal<Category[]>([]);
  role = signal<string | null>('');
  showCreateForm = signal(false);
  statusFilter = signal('all');

  newTicket = signal({
    title: '',
    description: '',
    priority: 'Medium',
    categoryId: 0
  });

  filteredTickets = computed(() => {
    const filter = this.statusFilter();
    const tickets = this.tickets();
    if (filter === 'all') return tickets;
    if (filter === 'escalated') return tickets.filter(t => t.isEscalated);
    return tickets.filter(t => t.status === filter);
  });

  ticketCounts = computed(() => {
    const tickets = this.tickets();
    return {
      total: tickets.length,
      open: tickets.filter(t => t.status === 'Open').length,
      inProgress: tickets.filter(t => t.status === 'InProgress').length,
      escalated: tickets.filter(t => t.isEscalated).length
    };
  });

  constructor(
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.role.set(this.authService.getRole());
    this.loadTickets();
    this.ticketService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories)
    });
  }

  loadTickets() {
    this.ticketService.getTickets().subscribe({
      next: (tickets) => this.tickets.set(tickets)
    });
  }

  openCreateForm() {
    this.showCreateForm.set(true);
  }

  cancelCreate() {
    this.showCreateForm.set(false);
    this.newTicket.set({ title: '', description: '', priority: 'Medium', categoryId: 0 });
  }

  submitTicket() {
    const ticket = this.newTicket();
    if (!ticket.title || !ticket.categoryId) return;

    this.ticketService.createTicket(ticket).subscribe({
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
