import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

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

    createAssembly(request: CreateHouseAssemblyRequest): Observable<HouseAssembly> {
        return this.http.post<HouseAssembly>('/api/v1/assemblies', request);
    }
}
