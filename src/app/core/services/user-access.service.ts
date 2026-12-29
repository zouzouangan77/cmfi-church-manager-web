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
    cityId?: string;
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
    cityId?: string;
}

export interface UpdateUserAccessRequest {
    firstName: string;
    lastName: string;
    roles: string[];
    pastoralLeadershipId?: string;
    assemblyId?: string;
    ministryId?: string;
    countryId?: string;
    cityId?: string;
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

    updateUser(id: string, request: UpdateUserAccessRequest): Observable<UserAccess> {
        return this.http.put<UserAccess>(`/api/v1/users/${id}`, request);
    }

    resetPassword(id: string, password: string, temporaryPassword: boolean): Observable<void> {
        return this.http.post<void>(`/api/v1/users/${id}/reset-password`, { password, temporaryPassword });
    }

    deleteUser(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/users/${id}`);
    }
}
