import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from '../../environment';

interface LoginResponse {
  token: string;
  mustChangePassword: boolean;
}

interface TokenPayload {
  [key: string]: string;
}

interface RegisterRequest {
  organizationName: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<TokenPayload | null>(this.decodeToken());
  private demoEmails = [
    'admin@acme.com', 'itlead@acme.com', 'itagent@acme.com',
    'faclead@acme.com', 'facagent@acme.com', 'requester@acme.com'
  ];

  currentUser$ = this.currentUserSubject.asObservable();
  authChanged = signal(0);
  demoBlockedMessage = signal('');

  constructor(private http: HttpClient, private router: Router) { }

  login(email: string, password: string) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/Auth/login`, { email, password })
      .pipe(
        tap(response => {
          localStorage.setItem('token', response.token);
          this.currentUserSubject.next(this.decodeToken());
          this.authChanged.update(v => v + 1);
        })
      );
  }

  register(request: RegisterRequest) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/Auth/register`, request)
      .pipe(
        tap(response => {
          localStorage.setItem('token', response.token);
          this.currentUserSubject.next(this.decodeToken());
          this.authChanged.update(v => v + 1);
        })
      );
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<{ token: string }>(`${environment.apiUrl}/Auth/change-password`, {
      currentPassword,
      newPassword
    }).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        this.currentUserSubject.next(this.decodeToken());
      })
    );
  }

  switchRole(email: string) {
    return this.http.post<{ token: string, mustChangePassword: boolean }>(
      `${environment.apiUrl}/Auth/switch-role`,
      { email }
    ).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        this.currentUserSubject.next(this.decodeToken());
        this.authChanged.update(v => v + 1);
      })
    );
  }

  demoLogin() {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/Auth/login`, {
      email: 'admin@acme.com',
      password: 'TempPassword123!'
    }).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        this.currentUserSubject.next(this.decodeToken());
        this.authChanged.update(v => v + 1);
      })
    );
  }

  isDemoAccount(): boolean {
    const payload = this.decodeToken();
    const email = payload?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'];
    return !!email && this.demoEmails.includes(email);
  }

  logout() {
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  isSuperAdmin(): boolean {
    const payload = this.decodeToken();
    return payload?.['IsSuperAdmin']?.toLowerCase() === 'true';
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getRole(): string | null {
    const payload = this.decodeToken();
    return payload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? null;
  }

  getUserId(): string | null {
    const payload = this.decodeToken();
    return payload?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? null;
  }

  getTeamId(): string | null {
    const payload = this.decodeToken();
    return payload?.['TeamId'] ?? null;
  }

  mustChangePassword(): boolean {
    const payload = this.decodeToken();
    return payload?.['MustChangePassword']?.toLowerCase() === 'true';
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getUserName(): string {
    const payload = this.decodeToken();
    if (!payload) return '';
    const first = payload['FirstName'] ?? '';
    const last = payload['LastName'] ?? '';
    return `${first} ${last}`.trim();
  }

  private decodeToken(): TokenPayload | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  }
}