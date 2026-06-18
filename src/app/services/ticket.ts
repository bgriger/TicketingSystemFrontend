import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment';

export interface Ticket {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    categoryId: number;
    categoryName: string;
    requesterId: number;
    requesterName: string;
    assignedAgentId: number | null;
    assignedAgentName: string | null;
    isEscalated: boolean;
    createdAt: string;
    slaDeadline: string | null;
    resolvedAt: string | null;
}

export interface Category {
    id: number;
    name: string;
}

export interface CreateTicketRequest {
    title: string;
    description: string;
    priority: string;
    categoryId: number;
}

export interface UpdateTicketRequest {
    status: string;
    priority: string;
    assignedAgentId: number | null;
}


export interface TicketComment {
    id: number;
    ticketId: number;
    authorId: number;
    authorName: string;
    content: string;
    isInternal: boolean;
    createdAt: string;
}

@Injectable({
    providedIn: 'root'
})
export class TicketService {
    constructor(private http: HttpClient) { }

    getTickets() {
        return this.http.get<Ticket[]>(`${environment.apiUrl}/Tickets`);
    }

    getTicket(id: number) {
        return this.http.get<Ticket>(`${environment.apiUrl}/Tickets/${id}`);
    }

    createTicket(request: CreateTicketRequest) {
        return this.http.post<Ticket>(`${environment.apiUrl}/Tickets`, request);
    }

    updateTicket(id: number, request: UpdateTicketRequest) {
        return this.http.put<Ticket>(`${environment.apiUrl}/Tickets/${id}`, request);
    }

    createCategory(name: string) {
        return this.http.post<Category>(`${environment.apiUrl}/Categories`, { name });
    }

    getAgentsByCategory(categoryId: number) {
        return this.http.get<{ id: number, firstName: string, lastName: string }[]>(
            `${environment.apiUrl}/Users/by-category/${categoryId}`
        );
    }

    getComments(ticketId: number) {
        return this.http.get<TicketComment[]>(`${environment.apiUrl}/Tickets/${ticketId}/comments`);
    }

    addComment(ticketId: number, content: string, isInternal: boolean) {
        return this.http.post<TicketComment>(`${environment.apiUrl}/Tickets/${ticketId}/comments`, {
            content,
            isInternal
        });
    }

    getCategories(assignableOnly: boolean = false) {
        const params = assignableOnly ? '?assignableOnly=true' : '';
        return this.http.get<Category[]>(`${environment.apiUrl}/Categories${params}`);
    }
}