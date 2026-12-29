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
    userId = signal<string | null>(this.extractClaim(localStorage.getItem(TOKEN_KEY), 'sub'));
    pastoralLeadershipId = signal<string | null>(this.extractPastoralLeadershipId(localStorage.getItem(TOKEN_KEY)));
    countryId = signal<string | null>(this.extractClaim(localStorage.getItem(TOKEN_KEY), 'country_id'));
    roles = signal<string[]>(this.extractRoles(localStorage.getItem(TOKEN_KEY)));

    init(): Promise<boolean> {
        const token = localStorage.getItem(TOKEN_KEY);
        this.authenticated.set(!!token);
        this.currentUser.set(this.extractUsername(token));
        this.userId.set(this.extractClaim(token, 'sub'));
        this.pastoralLeadershipId.set(this.extractPastoralLeadershipId(token));
        this.countryId.set(this.extractClaim(token, 'country_id'));
        this.roles.set(this.extractRoles(token));
        return Promise.resolve(true);
    }

    /** True when no role is required, or when the user has at least one of the given roles. */
    hasAnyRole(required?: readonly string[] | null): boolean {
        if (!required || required.length === 0) {
            return true;
        }
        const userRoles = this.roles();
        return required.some((role) => userRoles.includes(role));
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
                    this.userId.set(this.extractClaim(res.access_token, 'sub'));
                    this.pastoralLeadershipId.set(this.extractPastoralLeadershipId(res.access_token));
                    this.countryId.set(this.extractClaim(res.access_token, 'country_id'));
                    this.roles.set(this.extractRoles(res.access_token));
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
        this.userId.set(null);
        this.pastoralLeadershipId.set(null);
        this.countryId.set(null);
        this.roles.set([]);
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

    private extractRoles(token: string | null): string[] {
        if (!token) return [];
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.realm_access?.roles ?? [];
        } catch {
            return [];
        }
    }

    private extractPastoralLeadershipId(token: string | null): string | null {
        return this.extractClaim(token, 'pastoral_leadership_id');
    }

    private extractClaim(token: string | null, claim: string): string | null {
        if (!token) return null;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload[claim] || null;
        } catch {
            return null;
        }
    }
}
