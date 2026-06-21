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

export interface TicketCounts {
    open: number;
    assigned: number;
    waiting: number;
    inProgress: number;
    escalated: number;
    resolved: number;
}

export interface TeamWithCategories {
    id: number;
    name: string;
    categoryIds: number[];
    categoryNames: string[];
    memberCount: number;
}

export interface Category {
    id: number;
    name: string;
}

export interface PaginatedResponse {
    tickets: Ticket[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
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

export interface ArchiveFilters {
    page?: number;
    pageSize?: number;
    search?: string;
    categoryId?: number | null;
    priority?: string | null;
    resolvedAfter?: string | null;
    resolvedBefore?: string | null;
}

@Injectable({
    providedIn: 'root'
})
export class TicketService {
    constructor(private http: HttpClient) { }

    getTickets(page: number = 1, pageSize: number = 10, status?: string) {
        const statusParam = status ? `&status=${status}` : '';
        return this.http.get<PaginatedResponse>(
            `${environment.apiUrl}/Tickets?page=${page}&pageSize=${pageSize}${statusParam}`
        );
    }

    getTeamsWithCategories() {
        return this.http.get<TeamWithCategories[]>(`${environment.apiUrl}/Teams/with-categories`);
    }

    getTicket(id: number) {
        return this.http.get<Ticket>(`${environment.apiUrl}/Tickets/${id}`);
    }

    createTicket(request: CreateTicketRequest) {
        return this.http.post<Ticket>(`${environment.apiUrl}/Tickets`, request);
    }

    getTicketCounts() {
        return this.http.get<TicketCounts>(`${environment.apiUrl}/Tickets/counts`);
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

    getArchivedTickets(filters: ArchiveFilters) {
        let params = new URLSearchParams();
        params.set('page', String(filters.page ?? 1));
        params.set('pageSize', String(filters.pageSize ?? 10));
        if (filters.search) params.set('search', filters.search);
        if (filters.categoryId) params.set('categoryId', String(filters.categoryId));
        if (filters.priority) params.set('priority', filters.priority);
        if (filters.resolvedAfter) params.set('resolvedAfter', filters.resolvedAfter);
        if (filters.resolvedBefore) params.set('resolvedBefore', filters.resolvedBefore);

        return this.http.get<PaginatedResponse>(
            `${environment.apiUrl}/Tickets/archived?${params.toString()}`
        );
    }

    getArchivedTicket(id: number) {
        return this.http.get<Ticket>(`${environment.apiUrl}/Tickets/archived/${id}`);
    }

    getArchivedTicketComments(id: number) {
        return this.http.get<TicketComment[]>(`${environment.apiUrl}/Tickets/archived/${id}/comments`);
    }
}