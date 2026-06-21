import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { TicketService, Ticket, TicketComment } from '../../services/ticket';

@Component({
  selector: 'app-archive-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './archive-detail.html',
  styleUrl: './archive-detail.scss'
})
export class ArchiveDetailComponent implements OnInit {
  ticket = signal<Ticket | null>(null);
  comments = signal<TicketComment[]>([]);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ticketService: TicketService
  ) { }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.ticketService.getArchivedTicket(id).subscribe({
      next: (ticket) => this.ticket.set(ticket),
      error: () => this.router.navigate(['/archive'])
    });
    this.ticketService.getArchivedTicketComments(id).subscribe({
      next: (comments) => this.comments.set(comments)
    });
  }

  goBack() {
    this.router.navigate(['/archive']);
  }
}