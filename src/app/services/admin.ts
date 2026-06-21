import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment';
import { Category } from './ticket';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  teamId: number;
  isSuperAdmin: boolean;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  teamId: number | null;
}

export interface CreateUserResponse {
  user: User;
  temporaryPassword: string;
}

export interface Team {
  id: number;
  name: string;
  categoryIds: number[];
  categoryNames: string[];
  memberCount: number;
}

export interface CreateTeamRequest {
  name: string;
  categoryNames: string[];
}

export interface UpdateTeamRequest {
  name: string;
}

export interface SlaPolicy {
  id: number;
  priority: string;
  resolutionTimeMinutes: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  constructor(private http: HttpClient) { }

  getUsers() {
    return this.http.get<User[]>(`${environment.apiUrl}/Users`);
  }

  createUser(request: CreateUserRequest) {
    return this.http.post<CreateUserResponse>(`${environment.apiUrl}/Users`, request);
  }

  deleteUser(id: number) {
    return this.http.delete(`${environment.apiUrl}/Users/${id}`);
  }

  getTeams() {
    return this.http.get<Team[]>(`${environment.apiUrl}/Teams`);
  }

  updateTeam(id: number, request: UpdateTeamRequest) {
    return this.http.put<Team>(`${environment.apiUrl}/Teams/${id}`, request);
  }

  createCategory(name: string, teamId: number) {
    return this.http.post<Category>(`${environment.apiUrl}/Categories`, { name, teamId });
  }

  updateCategory(id: number, name: string, teamId: number) {
    return this.http.put<Category>(`${environment.apiUrl}/Categories/${id}`, { name, teamId });
  }

  deleteCategory(id: number) {
    return this.http.delete(`${environment.apiUrl}/Categories/${id}`);
  }

  updateUser(id: number, request: { firstName: string, lastName: string, role: string, teamId: number }) {
    return this.http.put<User>(`${environment.apiUrl}/Users/${id}`, request);
  }

  createTeam(request: CreateTeamRequest) {
    return this.http.post<Team>(`${environment.apiUrl}/Teams`, request);
  }

  getSlaPolicies() {
    return this.http.get<SlaPolicy[]>(`${environment.apiUrl}/SlaPolicies`);
  }

  updateSlaPolicy(id: number, priority: string, resolutionTimeMinutes: number) {
    return this.http.put<SlaPolicy>(`${environment.apiUrl}/SlaPolicies/${id}`, {
      priority,
      resolutionTimeMinutes
    });
  }
}