import { Component, signal, computed } from '@angular/core';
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

  passwordRequirements = computed(() => {
    const pwd = this.newPassword();
    return {
      minLength: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /[0-9]/.test(pwd),
      special: /[^a-zA-Z0-9]/.test(pwd)
    };
  });

  passwordValid = computed(() => {
    const req = this.passwordRequirements();
    return req.minLength && req.uppercase && req.lowercase && req.number && req.special;
  });

  passwordsMatch = computed(() => {
    const confirm = this.confirmPassword();
    if (!confirm) return true;
    return this.newPassword() === confirm;
  });

  constructor(private authService: AuthService, private router: Router) {
    this.forcedChange.set(this.authService.mustChangePassword());
  }

  onSubmit() {
    this.error.set('');

    if (this.newPassword() !== this.confirmPassword()) {
      this.error.set('Passwords do not match');
      return;
    }

    const currentPwd = this.forcedChange() ? '' : this.currentPassword();

    this.authService.changePassword(currentPwd, this.newPassword()).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'An error occurred');
      }
    });
  }
}
