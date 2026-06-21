import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent {
  email = signal('');
  password = signal('');
  error = signal('');

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    if (this.route.snapshot.queryParams['sessionExpired']) {
      this.error.set('Your session has expired. Please log in again.');
    }
  }

  demoLogin() {
    this.error.set('');
    this.authService.demoLogin().subscribe({
      next: (response) => {
        this.router.navigate([response.mustChangePassword ? '/change-password' : '/dashboard']);
      },
      error: () => {
        this.error.set('Something went wrong starting the demo.');
      }
    });
  }

  onSubmit() {
    this.error.set('');
    this.authService.login(this.email(), this.password()).subscribe({
      next: (response) => {
        this.router.navigate([response.mustChangePassword ? '/change-password' : '/dashboard']);
      },
      error: () => {
        this.error.set('Invalid email or password');
      }
    });
  }
}