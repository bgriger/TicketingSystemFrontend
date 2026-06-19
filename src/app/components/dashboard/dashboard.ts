// src/app/components/dashboard/dashboard.ts
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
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
  statusFilter = signal('Open');

  newTicket = signal({
    title: '',
    description: '',
    priority: 'Medium',
    categoryId: 0
  });

  filteredTickets = computed(() => {
    const filter = this.statusFilter();
    const tickets = this.tickets();
    const now = this.now();

    let result: Ticket[];

    if (filter === 'resolved') {
      result = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed');
    } else if (filter === 'escalated') {
      result = tickets.filter(t => t.isEscalated && t.status !== 'Resolved' && t.status !== 'Closed');
    } else {
      const active = tickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed');
      result = filter === 'all' ? active : active.filter(t => t.status === filter);
    }

    return result.sort((a, b) => {
      if (!a.slaDeadline) return 1;
      if (!b.slaDeadline) return -1;
      return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime();
    });
  });

  ticketCounts = computed(() => {
    const tickets = this.tickets();
    return {
      open: tickets.filter(t => t.status === 'Open').length,
      assigned: tickets.filter(t => t.status === 'Assigned').length,
      waiting: tickets.filter(t => t.status === 'Waiting').length,
      inProgress: tickets.filter(t => t.status === 'InProgress').length,
      escalated: tickets.filter(t => t.isEscalated && t.status !== 'Resolved' && t.status !== 'Closed').length,
      resolved: tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length
    };
  });

  private now = signal(new Date());

  constructor(
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    setInterval(() => this.now.set(new Date()), 60000);
  }

  ngOnInit() {
  this.role.set(this.authService.getRole());
  const savedFilter = this.route.snapshot.queryParams['filter'];
  if (savedFilter) this.statusFilter.set(savedFilter);
  this.loadTickets();
  this.ticketService.getCategories(true).subscribe({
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
  this.router.navigate(['/tickets', id], {
    queryParams: { from: this.statusFilter() }
  });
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

  getTimeRemaining(ticket: Ticket): string {
    if (!ticket.slaDeadline || ticket.status === 'Resolved' || ticket.status === 'Closed') return '';
    const deadline = new Date(ticket.slaDeadline);
    const diff = deadline.getTime() - this.now().getTime();

    if (diff <= 0) return 'Overdue';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }

  isOverdue(ticket: Ticket): boolean {
    if (!ticket.slaDeadline || ticket.status === 'Resolved' || ticket.status === 'Closed') return false;
    return new Date(ticket.slaDeadline) < this.now();
  }
}
