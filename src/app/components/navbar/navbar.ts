import { Component, signal, HostListener, ElementRef } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth';

interface RoleOption {
  label: string;
  email: string;
  password: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class NavbarComponent {
  role = signal<string | null>(null);
  userName = signal('');
  darkMode = signal(false);
  switcherOpen = signal(false);
  isDemoAccount = signal(false);
  demoBlockedMessage = signal('');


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
    this.userName.set(this.authService.getUserName());
    this.isDemoAccount.set(this.authService.isDemoAccount());
    this.demoBlockedMessage = this.authService.demoBlockedMessage;
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      this.darkMode.set(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.switcherOpen() && !this.elementRef.nativeElement.contains(event.target)) {
      this.switcherOpen.set(false);
    }
  }

  dismissDemoMessage() {
    this.authService.demoBlockedMessage.set('');
  }

  toggleTheme() {
    const isDark = !this.darkMode();
    this.darkMode.set(isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : '');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }

  switchRole(option: { label: string; email: string }) {
    this.switcherOpen.set(false);
    this.authService.switchRole(option.email).subscribe({
      next: () => {
        this.role.set(this.authService.getRole());
        this.userName.set(this.authService.getUserName());
        this.router.navigate(['/dashboard']);
      }
    });
  }

  logout() {
    this.authService.logout();
  }
}
