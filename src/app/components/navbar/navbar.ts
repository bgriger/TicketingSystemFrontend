import { Component, signal, effect } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth';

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
  isDemoAccount = signal(false);
  demoBlockedMessage = signal('');

  constructor(private authService: AuthService) {
    this.demoBlockedMessage = this.authService.demoBlockedMessage;

    effect(() => {
      this.authService.authChanged();
      this.role.set(this.authService.getRole());
      this.userName.set(this.authService.getUserName());
      this.isDemoAccount.set(this.authService.isDemoAccount());
    });

    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      this.darkMode.set(true);
      document.documentElement.setAttribute('data-theme', 'dark');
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

  logout() {
    this.authService.logout();
  }
}