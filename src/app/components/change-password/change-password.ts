import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './change-password.html',
  styleUrl: './change-password.scss'
})
export class ChangePasswordComponent {
  currentPassword = signal('');
  newPassword = signal('');
  confirmPassword = signal('');
  error = signal('');
  forcedChange = signal(false);

  constructor(private authService: AuthService, private router: Router) {
  this.forcedChange.set(this.authService.mustChangePassword());
}

  onSubmit() {
  this.error.set('');

  if (this.newPassword() !== this.confirmPassword()) {
    this.error.set('Passwords do not match');
    return;
  }

  if (this.newPassword().length < 8) {
    this.error.set('Password must be at least 8 characters');
    return;
  }

  const currentPwd = this.forcedChange() ? '' : this.currentPassword();

  this.authService.changePassword(currentPwd, this.newPassword()).subscribe({
    next: () => {
      this.router.navigate(['/dashboard']);
    },
    error: () => {
      this.error.set('Current password is incorrect');
    }
  });
}
}
