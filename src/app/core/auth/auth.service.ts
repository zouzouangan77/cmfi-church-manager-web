import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';

const TOKEN_KEY = 'church_access_token';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);

    authenticated = signal(!!localStorage.getItem(TOKEN_KEY));
    currentUser = signal<string | null>(this.extractUsername(localStorage.getItem(TOKEN_KEY)));
    pastoralLeadershipId = signal<string | null>(this.extractPastoralLeadershipId(localStorage.getItem(TOKEN_KEY)));

    init(): Promise<boolean> {
        const token = localStorage.getItem(TOKEN_KEY);
        this.authenticated.set(!!token);
        this.currentUser.set(this.extractUsername(token));
        this.pastoralLeadershipId.set(this.extractPastoralLeadershipId(token));
        return Promise.resolve(true);
    }

    login(username: string, password: string): Observable<void> {
        const body = new HttpParams()
            .set('grant_type', 'password')
            .set('client_id', 'church-web')
            .set('username', username)
            .set('password', password);

        return this.http
            .post<{ access_token: string }>(
                'http://localhost:8180/realms/church-manager/protocol/openid-connect/token',
                body.toString(),
                { headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }) }
            )
            .pipe(
                tap((res) => {
                    localStorage.setItem(TOKEN_KEY, res.access_token);
                    this.authenticated.set(true);
                    this.currentUser.set(this.extractUsername(res.access_token));
                    this.pastoralLeadershipId.set(this.extractPastoralLeadershipId(res.access_token));
                }),
                map(() => void 0)
            );
    }

    getToken(): Promise<string | undefined> {
        return Promise.resolve(localStorage.getItem(TOKEN_KEY) ?? undefined);
    }

    logout(): void {
        localStorage.removeItem(TOKEN_KEY);
        this.authenticated.set(false);
        this.currentUser.set(null);
        this.pastoralLeadershipId.set(null);
        this.router.navigate(['/auth/login']);
    }

    private extractUsername(token: string | null): string | null {
        if (!token) return null;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.name || payload.preferred_username || payload.email || null;
        } catch {
            return null;
        }
    }

    private extractPastoralLeadershipId(token: string | null): string | null {
        if (!token) return null;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.pastoral_leadership_id || null;
        } catch {
            return null;
        }
    }
}
