import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface UserAccess {
    id: string;
    username: string;
    email: string;
    firstName?: string;
    lastName?: string;
    enabled: boolean;
    roles: string[];
    pastoralLeadershipId?: string;
    assemblyId?: string;
    ministryId?: string;
    countryId?: string;
}

export interface CreateUserAccessRequest {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    temporaryPassword: boolean;
    roles: string[];
    pastoralLeadershipId?: string;
    assemblyId?: string;
    ministryId?: string;
    countryId?: string;
}

@Injectable({
    providedIn: 'root'
})
export class UserAccessService {
    private readonly http = inject(HttpClient);

    listUsers(): Observable<UserAccess[]> {
        return this.http.get<UserAccess[]>('/api/v1/users');
    }

    createUser(request: CreateUserAccessRequest): Observable<UserAccess> {
        return this.http.post<UserAccess>('/api/v1/users', request);
    }

    deleteUser(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/users/${id}`);
    }
}
