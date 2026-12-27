import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Member {
    id: string;
    firstName: string;
    lastName: string;
    currentAssemblyId: string;
    currentDisciplerId?: string;
    ecclesiasticalStatus: string;
}

export interface CreateMemberRequest {
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
    currentAssemblyId: string;
    currentDisciplerId?: string;
    ecclesiasticalStatus?: string;
}

@Injectable({
    providedIn: 'root'
})
export class MemberService {
    private readonly http = inject(HttpClient);

    listMembers(pastoralLeadershipId?: string): Observable<Member[]> {
        const params: Record<string, string> = {};
        if (pastoralLeadershipId) {
            params['pastoralLeadershipId'] = pastoralLeadershipId;
        }
        return this.http.get<Member[]>('/api/v1/members', { params });
    }

    createMember(request: CreateMemberRequest): Observable<Member> {
        return this.http.post<Member>('/api/v1/members', request);
    }

    updateMember(id: string, request: CreateMemberRequest): Observable<Member> {
        return this.http.put<Member>(`/api/v1/members/${id}`, request);
    }

    deleteMember(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/members/${id}`);
    }

    handoverDisciple(memberId: string, newDisciplerId: string, reason?: string): Observable<void> {
        return this.http.post<void>(`/api/v1/members/${memberId}/discipleship/handover`, {
            newDisciplerId,
            reason
        });
    }
}
