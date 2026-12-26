import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface DashboardSummary {
    activeMembersCount: number;
    pendingReportsCount: number;
    activePrayerRequestsCount: number;
    averageAttendanceRate: number;
}

@Injectable({
    providedIn: 'root'
})
export class DashboardService {
    private readonly http = inject(HttpClient);

    getSummary(): Observable<DashboardSummary> {
        return this.http.get<DashboardSummary>('/api/v1/dashboard/summary');
    }
}
