// src/app/components/account/account.ts
import { Component, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './account.html',
  styleUrl: './account.scss'
})
export class AccountComponent {
  currentPassword = signal('');
  newPassword = signal('');
  confirmPassword = signal('');
  error = signal('');
  success = signal('');

  userName = signal('');
  userEmail = signal('');
  userRole = signal('');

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

  constructor(private authService: AuthService) {
    this.userName.set(this.authService.getUserName());
    this.userEmail.set(this.decodeField('http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'));
    this.userRole.set(this.authService.getRole() ?? '');
  }

  private decodeField(key: string): string {
    const payload = (this.authService as any).decodeToken();
    return payload?.[key] ?? '';
  }

  changePassword() {
    this.error.set('');
    this.success.set('');

    if (!this.passwordsMatch()) {
      this.error.set('Passwords do not match');
      return;
    }

    this.authService.changePassword(this.currentPassword(), this.newPassword()).subscribe({
      next: () => {
        this.success.set('Password updated successfully');
        this.currentPassword.set('');
        this.newPassword.set('');
        this.confirmPassword.set('');
      },
      error: (err) => {
        this.error.set(err.error?.message || 'An error occurred');
      }
    });
  }
}
