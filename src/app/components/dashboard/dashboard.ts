import { Component, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth';
import { TicketService, Ticket, Category, TicketCounts, TeamWithCategories } from '../../services/ticket';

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
  currentPage = signal(1);
  totalPages = signal(1);
  totalCount = signal(0);
  pageSize = 10;
  teams = signal<TeamWithCategories[]>([]);
  selectedTeamId = signal<number>(0);
  availableCategories = computed(() => {
    const team = this.teams().find(t => t.id === this.selectedTeamId());
    if (!team) return [];
    return team.categoryIds.map((id, i) => ({ id, name: team.categoryNames[i] }));
  });
  ticketCounts = signal<TicketCounts>({
    open: 0, assigned: 0, waiting: 0, inProgress: 0, escalated: 0, resolved: 0
  });
  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  });
  newTicket = signal({
    title: '',
    description: '',
    priority: 'Medium',
    categoryId: 0
  });
  private now = signal(new Date());
  userName = signal('');

  constructor(
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    setInterval(() => this.now.set(new Date()), 60000);
    effect(() => {
      this.authService.authChanged();
      const newRole = this.authService.getRole();
      this.role.set(newRole);
      this.userName.set(this.authService.getUserName());

      if (newRole === 'Agent' && this.statusFilter() === 'Open') {
        this.statusFilter.set('Assigned');
      }
      this.currentPage.set(1);
      this.loadTickets();
      this.loadCounts();
    });
  }
  ngOnInit() {
    this.role.set(this.authService.getRole());
    this.userName.set(this.authService.getUserName());
    const savedFilter = this.route.snapshot.queryParams['filter'];
    if (savedFilter) {
      this.statusFilter.set(savedFilter);
    } else if (this.authService.getRole() === 'Agent') {
      this.statusFilter.set('Assigned');
    }
    this.ticketService.getTeamsWithCategories().subscribe({
      next: (teams) => this.teams.set(teams)
    });

  }

  loadTickets() {
    this.ticketService.getTickets(this.currentPage(), this.pageSize, this.statusFilter()).subscribe({
      next: (response) => {
        this.tickets.set(response.tickets);
        this.totalPages.set(response.totalPages);
        this.totalCount.set(response.totalCount);
      }
    });
  }



  loadCounts() {
    this.ticketService.getTicketCounts().subscribe({
      next: (counts) => this.ticketCounts.set(counts)
    });
  }

  setFilter(filter: string) {
    this.statusFilter.set(filter);
    this.currentPage.set(1);
    this.loadTickets();
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadTickets();
    }
  }

  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.loadTickets();
    }
  }

  goToPage(page: number) {
    this.currentPage.set(page);
    this.loadTickets();
  }

  openCreateForm() {
    this.showCreateForm.set(true);
  }

  cancelCreate() {
    this.showCreateForm.set(false);
    this.selectedTeamId.set(0);
    this.newTicket.set({ title: '', description: '', priority: 'Medium', categoryId: 0 });
  }

  onTeamChange(teamId: any) {
    this.selectedTeamId.set(+teamId);
    this.newTicket.set({ ...this.newTicket(), categoryId: 0 });
  }

  submitTicket() {
    const ticket = this.newTicket();
    if (!ticket.title || !ticket.categoryId) return;

    this.ticketService.createTicket(ticket).subscribe({
      next: () => {
        this.cancelCreate();
        this.loadTickets();
        this.loadCounts();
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