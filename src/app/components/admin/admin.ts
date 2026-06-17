// src/app/components/admin/admin.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService, User, Team, SlaPolicy, CreateUserRequest } from '../../services/admin';
import { TicketService, Category } from '../../services/ticket';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})
export class AdminComponent implements OnInit {
  activeTab = 'users';
  users: User[] = [];
  teams: Team[] = [];
  categories: Category[] = [];
  slaPolicies: SlaPolicy[] = [];

  showCreateUser = false;
  showCreateTeam = false;
  showCreateCategory = false;
  tempPassword = '';

  newUser: CreateUserRequest = {
    firstName: '',
    lastName: '',
    email: '',
    role: 'Agent',
    teamId: 0
  };

  newTeam = { name: '', categoryId: 0 };
  newCategory = { name: '' };

  constructor(
    private adminService: AdminService,
    private ticketService: TicketService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.adminService.getUsers().subscribe({ next: (u) => this.users = u });
    this.adminService.getTeams().subscribe({ next: (t) => this.teams = t });
    this.ticketService.getCategories().subscribe({ next: (c) => this.categories = c });
    this.adminService.getSlaPolicies().subscribe({ next: (s) => this.slaPolicies = s });
  }

  createUser() {
    if (!this.newUser.firstName || !this.newUser.email || !this.newUser.teamId) return;

    this.adminService.createUser(this.newUser).subscribe({
      next: (response) => {
        this.tempPassword = response.temporaryPassword;
        this.users.push(response.user);
        this.newUser = { firstName: '', lastName: '', email: '', role: 'Agent', teamId: 0 };
        this.showCreateUser = false;
      }
    });
  }

  createTeam() {
    if (!this.newTeam.name || !this.newTeam.categoryId) return;

    this.adminService.createTeam(this.newTeam).subscribe({
      next: (team) => {
        this.teams.push(team);
        this.newTeam = { name: '', categoryId: 0 };
        this.showCreateTeam = false;
      }
    });
  }

  createCategory() {
    if (!this.newCategory.name) return;

    this.ticketService.getCategories().subscribe();
    this.ticketService['http'].post<Category>(`${environment.apiUrl}/Categories`, this.newCategory).subscribe({
      next: (cat) => {
        this.categories.push(cat);
        this.newCategory = { name: '' };
        this.showCreateCategory = false;
      }
    });
  }

  updateSlaPolicy(policy: SlaPolicy) {
    this.adminService.updateSlaPolicy(policy.id, policy.priority, policy.resolutionTimeMinutes).subscribe();
  }

  dismissTempPassword() {
    this.tempPassword = '';
  }

  getTeamName(teamId: number): string {
    return this.teams.find(t => t.id === teamId)?.name ?? 'Unknown';
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }
}