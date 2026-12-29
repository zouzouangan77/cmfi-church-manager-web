import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PageResult } from './user-access.service';

export interface Organization {
    id: string;
    name: string;
    country?: string;
}

export interface City {
    id: string;
    organizationId: string;
    name: string;
    country: string;
    isPilot: boolean;
}

export interface PastoralLeadership {
    id: string;
    cityId: string;
    userId: string;
    roleLabel: string;
    startDate: string;
    endDate?: string;
}

@Injectable({
    providedIn: 'root'
})
export class OrganizationService {
    private readonly http = inject(HttpClient);

    listOrganizations(): Observable<Organization[]> {
        return this.http.get<Organization[]>('/api/v1/organizations');
    }

    createOrganization(name: string, country?: string): Observable<Organization> {
        return this.http.post<Organization>('/api/v1/organizations', { name, country });
    }

    updateOrganization(id: string, name: string, country?: string): Observable<Organization> {
        return this.http.put<Organization>(`/api/v1/organizations/${id}`, { name, country });
    }

    deleteOrganization(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/organizations/${id}`);
    }

    listCities(): Observable<City[]> {
        return this.http.get<City[]>('/api/v1/cities');
    }

    createCity(payload: { organizationId: string; name: string; country: string; isPilot: boolean }): Observable<City> {
        return this.http.post<City>('/api/v1/cities', payload);
    }

    updateCity(id: string, payload: { organizationId: string; name: string; country: string; isPilot: boolean }): Observable<City> {
        return this.http.put<City>(`/api/v1/cities/${id}`, payload);
    }

    deleteCity(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/cities/${id}`);
    }

    listPastoralLeaderships(): Observable<PastoralLeadership[]> {
        return this.http.get<PastoralLeadership[]>('/api/v1/pastoral-leaderships');
    }

    searchPastoralLeaderships(q = '', page = 0, size = 10): Observable<PageResult<PastoralLeadership>> {
        return this.http.get<PageResult<PastoralLeadership>>('/api/v1/pastoral-leaderships/search', {
            params: { q, page: String(page), size: String(size) }
        });
    }

    createPastoralLeadership(payload: { cityId: string; userId?: string; roleLabel: string; startDate?: string }): Observable<PastoralLeadership> {
        return this.http.post<PastoralLeadership>('/api/v1/pastoral-leaderships', payload);
    }

    deletePastoralLeadership(id: string): Observable<void> {
        return this.http.delete<void>(`/api/v1/pastoral-leaderships/${id}`);
    }
}
