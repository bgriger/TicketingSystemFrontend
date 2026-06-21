import { Component, signal, HostListener, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-demo-bar',
  standalone: true,
  imports: [],
  templateUrl: './demo-bar.html',
  styleUrl: './demo-bar.scss'
})
export class DemoBarComponent {
  role = signal<string | null>(null);
  switcherOpen = signal(false);

  roleOptions = [
    { label: 'Admin', email: 'admin@acme.com' },
    { label: 'IT Team Lead', email: 'itlead@acme.com' },
    { label: 'IT Agent', email: 'itagent@acme.com' },
    { label: 'Facilities Team Lead', email: 'faclead@acme.com' },
    { label: 'Facilities Agent', email: 'facagent@acme.com' },
    { label: 'Requester', email: 'requester@acme.com' }
  ];

  constructor(private authService: AuthService, private router: Router, private elementRef: ElementRef) {
    this.role.set(this.authService.getRole());
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.switcherOpen() && !this.elementRef.nativeElement.contains(event.target)) {
      this.switcherOpen.set(false);
    }
  }

  switchRole(option: { label: string; email: string }) {
    this.switcherOpen.set(false);
    this.authService.switchRole(option.email).subscribe({
      next: () => {
        this.role.set(this.authService.getRole());
        this.router.navigate(['/dashboard']);
      }
    });
  }
}
