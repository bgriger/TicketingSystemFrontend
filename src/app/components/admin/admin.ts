import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService, User, Team, SlaPolicy, CreateUserRequest } from '../../services/admin';
import { TicketService, Category } from '../../services/ticket';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})
export class AdminComponent implements OnInit {
  activeTab = signal('users');
  users = signal<User[]>([]);
  teams = signal<Team[]>([]);
  categories = signal<Category[]>([]);
  slaPolicies = signal<SlaPolicy[]>([]);
  showCreateUser = signal(false);
  showCreateTeam = signal(false);
  showCreateCategory = signal(false);
  tempPassword = signal('');
  editingUserId = signal<number | null>(null);
  editUser = signal({ firstName: '', lastName: '', role: '', teamId: 0 });
  categoryDropdownOpen = signal(false);
  isSuperAdmin = signal(false);

  newUser = signal<CreateUserRequest>({
    firstName: '',
    lastName: '',
    email: '',
    role: 'Agent',
    teamId: 0
  });

  newTeam = signal({ name: '', categoryIds: [] as number[] });
  newCategory = signal({ name: '' });

  constructor(
    private adminService: AdminService,
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit() {
  this.isSuperAdmin.set(this.authService.isSuperAdmin());
  this.loadAll();
}

  loadAll() {
    this.adminService.getUsers().subscribe({ next: (u) => this.users.set(u) });
    this.adminService.getTeams().subscribe({ next: (t) => this.teams.set(t) });
    this.ticketService.getCategories().subscribe({ next: (c) => this.categories.set(c) });
    this.adminService.getSlaPolicies().subscribe({ next: (s) => this.slaPolicies.set(s) });
  }

  createUser() {
    const user = this.newUser();
    if (!user.firstName || !user.email) return;
    if (user.role !== 'Requester' && user.role !== 'Admin' && !user.teamId) return;

    this.adminService.createUser(user).subscribe({
      next: (response) => {
        this.tempPassword.set(response.temporaryPassword);
        this.users.update(prev => [...prev, response.user]);
        this.newUser.set({ firstName: '', lastName: '', email: '', role: 'Requester', teamId: null });
        this.showCreateUser.set(false);
      }
    });
  }

  createTeam() {
    const team = this.newTeam();
    if (!team.name || !team.categoryIds.length) return;

    this.adminService.createTeam(team).subscribe({
      next: (t) => {
        this.teams.update(prev => [...prev, t]);
        this.newTeam.set({ name: '', categoryIds: [] });
        this.showCreateTeam.set(false);
      }
    });
  }

  onRoleChange(role: string) {
    const updated = { ...this.newUser(), role };
    if (role === 'Requester' || role === 'Admin') {
      updated.teamId = null;
    }
    this.newUser.set(updated);
  }

  startEditUser(user: User) {
    if (user.role === 'Admin') return;
    this.editingUserId.set(user.id);
    this.editUser.set({
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      teamId: user.teamId
    });
  }

  cancelEditUser() {
    this.editingUserId.set(null);
  }



  saveUser() {
    const id = this.editingUserId();
    if (!id) return;

    this.adminService.updateUser(id, this.editUser()).subscribe({
      next: (updated) => {
        this.users.update(prev => prev.map(u => u.id === id ? updated : u));
        this.editingUserId.set(null);
      }
    });
  }

  createCategory() {
    const cat = this.newCategory();
    if (!cat.name) return;

    this.ticketService.createCategory(cat.name).subscribe({
      next: (c) => {
        this.categories.update(prev => [...prev, c]);
        this.newCategory.set({ name: '' });
        this.showCreateCategory.set(false);
      }
    });
  }

  onCategorySelectionChange(values: any[]) {
    this.newTeam.set({ ...this.newTeam(), categoryIds: values.map(v => +v) });
  }

  updateSlaPolicy(policy: SlaPolicy) {
    this.adminService.updateSlaPolicy(policy.id, policy.priority, policy.resolutionTimeMinutes).subscribe();
  }

  dismissTempPassword() {
    this.tempPassword.set('');
  }

  deactivateUser(userId: number) {
    if (!confirm('Are you sure you want to deactivate this user?')) return;

    this.adminService.deleteUser(userId).subscribe({
      next: () => {
        this.users.update(prev => prev.filter(u => u.id !== userId));
      }
    });
  }

  getTeamName(teamId: number | null): string {
    if (!teamId) return '—';
    return this.teams().find(t => t.id === teamId)?.name ?? 'Unknown';
  }

  copyPassword() {
    navigator.clipboard.writeText(this.tempPassword());
  }

  toggleCategory(categoryId: number) {
    const current = this.newTeam().categoryIds;
    const updated = current.includes(categoryId)
      ? current.filter(id => id !== categoryId)
      : [...current, categoryId];
    this.newTeam.set({ ...this.newTeam(), categoryIds: updated });
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }
}