import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface HouseAssembly {
    id: string;
    cityId: string;
    name: string;
    neighborhood?: string;
    meetingPlace?: string;
    usualDay?: string;
    usualTime?: string;
    status: string;
}

export interface CreateHouseAssemblyRequest {
    cityId: string;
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

    listAssemblies(): Observable<HouseAssembly[]> {
        return this.http.get<HouseAssembly[]>('/api/v1/assemblies');
    }

    createAssembly(request: CreateHouseAssemblyRequest): Observable<HouseAssembly> {
        return this.http.post<HouseAssembly>('/api/v1/assemblies', request);
    }
}
