import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface AbsenceAlert {
    id: string;
    memberId: string;
    consecutiveAbsences: number;
    notifiedLeaderId?: string;
    notifiedDisciplerId?: string;
    status: string;
    createdAt: string;
}

export interface PastoralVisit {
    id: string;
    memberId: string;
    alertId?: string;
    visitedByUserId: string;
    visitDate: string;
    visitType: string;
    confidentiality: string;
    notes?: string;
}

@Injectable({
    providedIn: 'root'
})
export class PastoralCareService {
    private readonly http = inject(HttpClient);

    listAlerts(): Observable<AbsenceAlert[]> {
        return this.http.get<AbsenceAlert[]>('/api/v1/absence-alerts');
    }

    resolveAlert(id: string): Observable<AbsenceAlert> {
        return this.http.post<AbsenceAlert>(`/api/v1/absence-alerts/${id}/resolve`, {});
    }

    listVisits(memberId?: string): Observable<PastoralVisit[]> {
        const url = memberId ? `/api/v1/pastoral-visits?memberId=${memberId}` : '/api/v1/pastoral-visits';
        return this.http.get<PastoralVisit[]>(url);
    }

    createVisit(payload: {
        memberId: string;
        alertId?: string;
        visitDate: string;
        visitType: string;
        confidentiality: string;
        notes?: string;
    }): Observable<PastoralVisit> {
        return this.http.post<PastoralVisit>('/api/v1/pastoral-visits', payload);
    }
}
