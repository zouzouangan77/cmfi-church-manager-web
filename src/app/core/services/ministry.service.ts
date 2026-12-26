import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Ministry {
    id: string;
    organizationId: string;
    name: string;
    description?: string;
}

export interface MemberAssignment {
    id: string;
    memberId: string;
    ministryId?: string;
    functionCategory: string;
    functionName: string;
    scopeType: string;
    scopeId: string;
    startDate: string;
    endDate?: string;
    status: string;
}

@Injectable({
    providedIn: 'root'
})
export class MinistryService {
    private readonly http = inject(HttpClient);

    listMinistries(): Observable<Ministry[]> {
        return this.http.get<Ministry[]>('/api/v1/ministries');
    }

    createMinistry(payload: { organizationId: string; name: string; description?: string }): Observable<Ministry> {
        return this.http.post<Ministry>('/api/v1/ministries', payload);
    }

    deleteMinistry(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/ministries/${id}`);
    }

    listAssignments(): Observable<MemberAssignment[]> {
        return this.http.get<MemberAssignment[]>('/api/v1/assignments');
    }

    createAssignment(payload: {
        memberId: string;
        ministryId?: string;
        functionCategory: string;
        functionName: string;
        scopeType: string;
        scopeId: string;
        startDate: string;
    }): Observable<MemberAssignment> {
        return this.http.post<MemberAssignment>('/api/v1/assignments', payload);
    }

    approveAssignment(id: string): Observable<MemberAssignment> {
        return this.http.post<MemberAssignment>(`/api/v1/assignments/${id}/approve`, {});
    }

    deleteAssignment(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/assignments/${id}`);
    }
}
