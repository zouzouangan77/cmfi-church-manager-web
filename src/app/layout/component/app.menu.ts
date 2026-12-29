import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { AuthService } from '../../core/auth/auth.service';
import { ROUTE_ROLES } from '../../core/auth/roles';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        @for (item of model; track item.label) {
            @if (!item.separator) {
                <li app-menuitem [item]="item" [root]="true"></li>
            } @else {
                <li class="menu-separator"></li>
            }
        }
    </ul> `,
})
export class AppMenu {
    private readonly auth = inject(AuthService);

    model: MenuItem[] = [];

    ngOnInit() {
        this.model = this.filterByRole(this.buildModel());
    }

    /** Keeps only the entries the user can access, and drops sections left empty. */
    private filterByRole(items: MenuItem[]): MenuItem[] {
        return items
            .filter((item) => item.visible !== false)
            .filter((item) => {
                const link = item.routerLink?.[0] as string | undefined;
                if (!link) return true;
                const path = link.replace(/^\//, '').split('/')[0];
                return this.auth.hasAnyRole(ROUTE_ROLES[link.replace(/^\//, '')] ?? ROUTE_ROLES[path]);
            })
            .map((item) => (item.items ? { ...item, items: this.filterByRole(item.items) } : item))
            .filter((item) => !item.items || item.items.length > 0);
    }

    private buildModel(): MenuItem[] {
        return [
            {
                label: 'Church Manager',
                items: [
                    { label: 'Tableau de bord', icon: 'pi pi-fw pi-home', routerLink: ['/'] },
                    { label: 'Organisations & Villes', icon: 'pi pi-fw pi-globe', routerLink: ['/organizations'] },
                    { label: 'Assemblées de maison', icon: 'pi pi-fw pi-building', routerLink: ['/assemblies'] },
                    { label: 'Dirigeants & Missionnaires', icon: 'pi pi-fw pi-shield', routerLink: ['/leaderships'] },
                    { label: 'Gestion des accès', icon: 'pi pi-fw pi-key', routerLink: ['/users'] },
                    { label: 'Membres & Discipulat', icon: 'pi pi-fw pi-users', routerLink: ['/members'] },
                    { label: 'Réunions & Rapports', icon: 'pi pi-fw pi-calendar', routerLink: ['/activities'] },
                    { label: 'Alertes & Visites', icon: 'pi pi-fw pi-heart', routerLink: ['/pastoral-care'] },
                    { label: 'Prières & Témoignages', icon: 'pi pi-fw pi-sparkles', routerLink: ['/prayer'] },
                    { label: 'Compte rendu prière', icon: 'pi pi-fw pi-clock', routerLink: ['/prayer-slots'] },
                    { label: 'Événements', icon: 'pi pi-fw pi-calendar-plus', routerLink: ['/events'] },
                    { label: 'Évangélisation', icon: 'pi pi-fw pi-megaphone', routerLink: ['/evangelism'] },
                    { label: 'Finances & Bilans', icon: 'pi pi-fw pi-wallet', routerLink: ['/finance'] },
                    { label: 'Saisir une offrande', icon: 'pi pi-fw pi-plus-circle', routerLink: ['/finance/new'], visible: !this.auth.hasAnyRole(ROUTE_ROLES['finance']) },
                    { label: 'Bilans & Rapports', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/reports'] },
                    { label: 'Ministères & Affectations', icon: 'pi pi-fw pi-sitemap', routerLink: ['/ministries'] }
                ]
            }
        ];
    }
}
