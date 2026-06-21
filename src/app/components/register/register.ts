// src/app/components/register/register.ts
import { Component, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './register.html',
  styleUrl: '../change-password/change-password.scss'
})
export class RegisterComponent {
  organizationName = signal('');
  firstName = signal('');
  lastName = signal('');
  email = signal('');
  password = signal('');
  confirmPassword = signal('');
  error = signal('');

  passwordRequirements = computed(() => {
    const pwd = this.password();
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
    return this.password() === confirm;
  });

  formValid = computed(() => {
    return !!this.organizationName() && !!this.firstName() && !!this.lastName()
      && !!this.email() && this.passwordValid() && this.password() === this.confirmPassword();
  });

  constructor(private authService: AuthService, private router: Router) { }

  onSubmit() {
    this.error.set('');

    if (this.password() !== this.confirmPassword()) {
      this.error.set('Passwords do not match');
      return;
    }

    this.authService.register({
      organizationName: this.organizationName(),
      firstName: this.firstName(),
      lastName: this.lastName(),
      email: this.email(),
      password: this.password()
    }).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'An error occurred');
      }
    });
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}