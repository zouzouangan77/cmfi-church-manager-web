import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PageResult } from './user-access.service';

export interface HouseAssembly {
    id: string;
    cityId: string;
    pastoralLeadershipId?: string;
    name: string;
    neighborhood?: string;
    meetingPlace?: string;
    usualDay?: string;
    usualTime?: string;
    status: string;
}

export interface CreateHouseAssemblyRequest {
    cityId: string;
    pastoralLeadershipId?: string;
    name: string;
    neighborhood?: string;
    meetingPlace?: string;
    usualDay?: string;
    usualTime?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AssemblyService {
    private readonly http = inject(HttpClient);

    listAssemblies(pastoralLeadershipId?: string): Observable<HouseAssembly[]> {
        const params: Record<string, string> = {};
        if (pastoralLeadershipId) {
            params['pastoralLeadershipId'] = pastoralLeadershipId;
        }
        return this.http.get<HouseAssembly[]>('/api/v1/assemblies', { params });
    }

    searchAssemblies(options: {
        pastoralLeadershipId?: string;
        q?: string;
        page?: number;
        size?: number;
    }): Observable<PageResult<HouseAssembly>> {
        const params: Record<string, string> = {
            page: String(options.page ?? 0),
            size: String(options.size ?? 10)
        };
        if (options.pastoralLeadershipId) params['pastoralLeadershipId'] = options.pastoralLeadershipId;
        if (options.q) params['q'] = options.q;
        return this.http.get<PageResult<HouseAssembly>>('/api/v1/assemblies/search', { params });
    }

    createAssembly(request: CreateHouseAssemblyRequest): Observable<HouseAssembly> {
        return this.http.post<HouseAssembly>('/api/v1/assemblies', request);
    }
}
