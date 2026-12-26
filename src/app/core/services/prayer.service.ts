import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface PrayerRequest {
    id: string;
    title: string;
    description: string;
    category: string;
    confidentiality: string;
    status: string;
    formulatedAt: string;
    answeredAt?: string;
    originAssemblyId?: string;
}

export interface PrayerUpdate {
    id: string;
    prayerRequestId: string;
    updateNote: string;
    newStatus?: string;
    createdAt: string;
}

export interface Testimony {
    id: string;
    title: string;
    description: string;
    declarantName?: string;
    communicatedAt: string;
    confidentiality: string;
}

@Injectable({
    providedIn: 'root'
})
export class PrayerService {
    private readonly http = inject(HttpClient);

    listPrayerRequests(): Observable<PrayerRequest[]> {
        return this.http.get<PrayerRequest[]>('/api/v1/prayer-requests');
    }

    createPrayerRequest(payload: Partial<PrayerRequest>): Observable<PrayerRequest> {
        return this.http.post<PrayerRequest>('/api/v1/prayer-requests', payload);
    }

    listUpdates(id: string): Observable<PrayerUpdate[]> {
        return this.http.get<PrayerUpdate[]>(`/api/v1/prayer-requests/${id}/updates`);
    }

    addUpdate(id: string, updateNote: string, newStatus?: string): Observable<PrayerUpdate> {
        return this.http.post<PrayerUpdate>(`/api/v1/prayer-requests/${id}/updates`, { updateNote, newStatus });
    }

    listTestimonies(): Observable<Testimony[]> {
        return this.http.get<Testimony[]>('/api/v1/testimonies');
    }

    createTestimony(payload: Partial<Testimony>): Observable<Testimony> {
        return this.http.post<Testimony>('/api/v1/testimonies', payload);
    }
}
