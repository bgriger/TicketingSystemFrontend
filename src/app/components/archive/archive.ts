import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TicketService, Ticket, Category, ArchiveFilters } from '../../services/ticket';

@Component({
  selector: 'app-archive',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './archive.html',
  styleUrl: './archive.scss'
})
export class ArchiveComponent implements OnInit {
  tickets = signal<Ticket[]>([]);
  categories = signal<Category[]>([]);
  totalCount = signal(0);
  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 10;

  search = signal('');
  categoryFilter = signal<number | null>(null);
  priorityFilter = signal<string | null>(null);
  resolvedAfter = signal<string | null>(null);
  resolvedBefore = signal<string | null>(null);

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  });

  constructor(private ticketService: TicketService, private router: Router) { }

  ngOnInit() {
    this.ticketService.getCategories().subscribe({
      next: (c) => this.categories.set(c)
    });
    this.load();
  }

  load() {
    const filters: ArchiveFilters = {
      page: this.currentPage(),
      pageSize: this.pageSize,
      search: this.search() || undefined,
      categoryId: this.categoryFilter(),
      priority: this.priorityFilter(),
      resolvedAfter: this.resolvedAfter(),
      resolvedBefore: this.resolvedBefore()
    };
    this.ticketService.getArchivedTickets(filters).subscribe({
      next: (response) => {
        this.tickets.set(response.tickets);
        this.totalPages.set(response.totalPages);
        this.totalCount.set(response.totalCount);
      }
    });
  }

  applyFilters() {
    this.currentPage.set(1);
    this.load();
  }

  clearFilters() {
    this.search.set('');
    this.categoryFilter.set(null);
    this.priorityFilter.set(null);
    this.resolvedAfter.set(null);
    this.resolvedBefore.set(null);
    this.currentPage.set(1);
    this.load();
  }

  goToPage(page: number) {
    this.currentPage.set(page);
    this.load();
  }

  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.load();
    }
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.load();
    }
  }

  viewTicket(id: number) {
    this.router.navigate(['/archive', id]);
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority.toLowerCase()}`;
  }
}
