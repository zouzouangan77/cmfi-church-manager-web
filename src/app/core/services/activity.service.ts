import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Activity {
    id: string;
    title: string;
    activityType: string;
    organizingAssemblyId?: string;
    cityId: string;
    activityDate: string;
    startTime: string;
    location?: string;
    speakerName?: string;
    theme?: string;
    hasBreakingOfBread: boolean;
    reportStatus: string;
}

export interface CreateActivityRequest {
    title: string;
    activityType: string;
    organizingAssemblyId?: string;
    cityId: string;
    activityDate: string;
    startTime: string;
    location?: string;
    speakerName?: string;
    theme?: string;
    hasBreakingOfBread: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class ActivityService {
    private readonly http = inject(HttpClient);

    listActivities(): Observable<Activity[]> {
        return this.http.get<Activity[]>('/api/v1/activities');
    }

    createActivity(request: CreateActivityRequest): Observable<Activity> {
        return this.http.post<Activity>('/api/v1/activities', request);
    }

    submitReport(id: string): Observable<Activity> {
        return this.http.post<Activity>(`/api/v1/activities/${id}/report/submit`, {});
    }

    validateReport(id: string): Observable<Activity> {
        return this.http.post<Activity>(`/api/v1/activities/${id}/report/validate`, {});
    }
}
