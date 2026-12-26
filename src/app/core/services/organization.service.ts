import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Organization {
    id: string;
    name: string;
}

export interface City {
    id: string;
    organizationId: string;
    name: string;
    country: string;
    isPilot: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class OrganizationService {
    private readonly http = inject(HttpClient);

    listOrganizations(): Observable<Organization[]> {
        return this.http.get<Organization[]>('/api/v1/organizations');
    }

    createOrganization(name: string): Observable<Organization> {
        return this.http.post<Organization>('/api/v1/organizations', { name });
    }

    updateOrganization(id: string, name: string): Observable<Organization> {
        return this.http.put<Organization>(`/api/v1/organizations/${id}`, { name });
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
}
