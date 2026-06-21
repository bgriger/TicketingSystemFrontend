import { Component, OnInit, signal, effect } from '@angular/core';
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
  errorMessage = signal('');
  categories = signal<Category[]>([]);
  slaPolicies = signal<SlaPolicy[]>([]);
  showCreateUser = signal(false);
  showCreateTeam = signal(false);
  tempPassword = signal('');
  editingUserId = signal<number | null>(null);
  editUser = signal({ firstName: '', lastName: '', role: '', teamId: 0 });
  isSuperAdmin = signal(false);
  categoryDraft = signal('');
  categoryDrafts = signal<Record<number, string>>({});
  newUser = signal<CreateUserRequest>({
    firstName: '',
    lastName: '',
    email: '',
    role: 'Agent',
    teamId: 0
  });
  newTeam = signal<{ name: string; categoryNames: string[] }>({ name: '', categoryNames: [] });

  constructor(
    private adminService: AdminService,
    private ticketService: TicketService,
    private authService: AuthService,
    private router: Router
  ) {
    effect(() => {
      this.authService.authChanged();
      this.isSuperAdmin.set(this.authService.isSuperAdmin());
      this.loadAll();
    });
  }

  ngOnInit() {
    // initial setup now handled by the effect's first run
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
        this.errorMessage.set('');
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Something went wrong creating the user.');
      }
    });
  }

  createTeam() {
    const team = this.newTeam();
    if (!team.name || !team.categoryNames.length) return;

    this.adminService.createTeam(team).subscribe({
      next: (t) => {
        this.teams.update(prev => [...prev, t]);
        this.newTeam.set({ name: '', categoryNames: [] });
        this.showCreateTeam.set(false);
        this.errorMessage.set('');
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Something went wrong creating the team.');
      }
    });
  }

  addNewCategory() {
    const name = this.categoryDraft().trim();
    if (!name) return;
    if (this.newTeam().categoryNames.some(c => c.toLowerCase() === name.toLowerCase())) {
      this.categoryDraft.set('');
      return;
    }
    this.newTeam.set({ ...this.newTeam(), categoryNames: [...this.newTeam().categoryNames, name] });
    this.categoryDraft.set('');
  }

  removeNewCategory(name: string) {
    this.newTeam.set({
      ...this.newTeam(),
      categoryNames: this.newTeam().categoryNames.filter(c => c !== name)
    });
  }

  setCategoryDraft(teamId: number, value: string) {
    this.categoryDrafts.set({ ...this.categoryDrafts(), [teamId]: value });
  }

  addCategory(team: Team) {
    const name = (this.categoryDrafts()[team.id] || '').trim();
    if (!name) return;

    this.adminService.createCategory(name, team.id).subscribe({
      next: (cat) => {
        this.teams.update(prev => prev.map(t =>
          t.id === team.id
            ? { ...t, categoryIds: [...t.categoryIds, cat.id], categoryNames: [...t.categoryNames, cat.name] }
            : t
        ));
        this.setCategoryDraft(team.id, '');
      }
    });
  }

  removeCategory(team: Team, categoryId: number) {
    if (team.categoryIds.length === 1) {
      alert("A team must have at least one category.");
      return;
    }
    if (!confirm('Remove this category?')) return;

    this.adminService.deleteCategory(categoryId).subscribe({
      next: () => {
        this.teams.update(prev => prev.map(t => {
          if (t.id !== team.id) return t;
          const idx = t.categoryIds.indexOf(categoryId);
          return {
            ...t,
            categoryIds: t.categoryIds.filter(id => id !== categoryId),
            categoryNames: t.categoryNames.filter((_, i) => i !== idx)
          };
        }));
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
    if (user.isSuperAdmin) return;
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


  goBack() {
    this.router.navigate(['/dashboard']);
  }


}