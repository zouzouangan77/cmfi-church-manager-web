import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ROUTE_ROLES } from './roles';

export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    if (auth.authenticated()) {
        return true;
    }
    return inject(Router).createUrlTree(['/auth/login']);
};

/** Blocks access to a route when the user has none of the roles declared in ROUTE_ROLES. */
export const roleGuard: CanActivateFn = (route) => {
    const auth = inject(AuthService);
    const path = route.routeConfig?.path ?? '';
    if (auth.hasAnyRole(ROUTE_ROLES[path])) {
        return true;
    }
    return inject(Router).createUrlTree(['/auth/access']);
};
