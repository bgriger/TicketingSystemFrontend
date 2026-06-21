import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { environment } from '../../../environment';


interface DemoStatus {
  isActive: boolean;
  expiresAt: string | null;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent implements OnInit, OnDestroy {
  email = signal('');
  password = signal('');
  error = signal('');
  demoLocked = signal(false);
  demoExpiresAt = signal<Date | null>(null);
  secondsRemaining = signal(0);

  private pollHandle: any;
  private countdownHandle: any;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient
  ) {
    if (this.route.snapshot.queryParams['sessionExpired']) {
      this.error.set('Your session has expired. Please log in again.');
    }
  }

  ngOnInit() {
    this.checkDemoStatus();
    this.pollHandle = setInterval(() => this.checkDemoStatus(), 15000);
    this.countdownHandle = setInterval(() => this.tickCountdown(), 1000);
  }

  ngOnDestroy() {
    clearInterval(this.pollHandle);
    clearInterval(this.countdownHandle);
  }

  checkDemoStatus() {
    this.http.get<DemoStatus>(`${environment.apiUrl}/DemoSession/status`).subscribe({
      next: (status) => {
        this.demoLocked.set(status.isActive);
        this.demoExpiresAt.set(status.expiresAt ? new Date(status.expiresAt) : null);
        this.tickCountdown();
      }
    });
  }

  tickCountdown() {
    const expires = this.demoExpiresAt();
    if (!expires) {
      this.secondsRemaining.set(0);
      return;
    }
    const diff = Math.max(0, Math.floor((expires.getTime() - Date.now()) / 1000));
    this.secondsRemaining.set(diff);
    if (diff === 0 && this.demoLocked()) {
      this.demoLocked.set(false);
    }
  }

  formattedCountdown(): string {
    const total = this.secondsRemaining();
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  demoLogin() {
    this.error.set('');
    this.authService.demoLogin().subscribe({
      next: (response) => {
        if (response.mustChangePassword) {
          this.router.navigate(['/change-password']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        if (err.status === 409) {
          this.demoLocked.set(true);
          this.demoExpiresAt.set(err.error?.expiresAt ? new Date(err.error.expiresAt) : null);
          this.tickCountdown();
        } else {
          this.error.set('Something went wrong starting the demo.');
        }
      }
    });
  }

  onSubmit() {
    this.error.set('');
    this.authService.login(this.email(), this.password()).subscribe({
      next: (response) => {
        if (response.mustChangePassword) {
          this.router.navigate(['/change-password']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: () => {
        this.error.set('Invalid email or password');
      }
    });
  }
}