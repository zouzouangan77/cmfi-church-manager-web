import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PageResult } from './user-access.service';

export interface Member {
    id: string;
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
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

    searchMembers(options: {
        pastoralLeadershipId?: string;
        assemblyId?: string;
        cityId?: string;
        q?: string;
        status?: string;
        page?: number;
        size?: number;
    }): Observable<PageResult<Member>> {
        const params: Record<string, string> = {
            page: String(options.page ?? 0),
            size: String(options.size ?? 10)
        };
        if (options.pastoralLeadershipId && options.pastoralLeadershipId !== 'ALL') {
            params['pastoralLeadershipId'] = options.pastoralLeadershipId;
        }
        if (options.assemblyId && options.assemblyId !== 'ALL') params['assemblyId'] = options.assemblyId;
        if (options.cityId && options.cityId !== 'ALL') params['cityId'] = options.cityId;
        if (options.q) params['q'] = options.q;
        if (options.status && options.status !== 'ALL') params['status'] = options.status;
        return this.http.get<PageResult<Member>>('/api/v1/members/search', { params });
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
