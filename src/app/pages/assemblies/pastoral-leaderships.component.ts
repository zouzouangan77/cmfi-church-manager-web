import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Role } from '../../core/auth/roles';
import { City, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';
import { UserAccess, UserAccessService } from '../../core/services/user-access.service';

@Component({
    selector: 'app-pastoral-leaderships',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, TableModule, TagModule],
    template: `
        <div class="flex flex-col gap-5">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Dirigeants & Missionnaires</h1>
                    <p class="text-muted-color mt-1 mb-0">
                        Vue consolidée des missionnaires pays et des dirigeants de localité (création dans Gestion des accès)
                    </p>
                </div>
                <p-button label="Gérer dans Accès" icon="pi pi-key" routerLink="/users" />
            </div>

            <!-- Missionnaires Pays -->
            <div class="card flex flex-col gap-3">
                <h2 class="text-lg font-semibold m-0">Missionnaires Pays ({{ missionaries().length }})</h2>
                <p-table [value]="missionaries()" [tableStyle]="{ 'min-width': '35rem' }">
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th>Email</th>
                            <th>Pays supervisé</th>
                            <th>Statut</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-m>
                        <tr>
                            <td class="font-medium">{{ m.firstName }} {{ m.lastName }}</td>
                            <td class="text-sm text-muted-color">{{ m.email || m.username }}</td>
                            <td>{{ m.countryId || 'Non défini' }}</td>
                            <td><p-tag value="Actif" severity="success" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="4" class="text-center text-muted-color py-5">Aucun missionnaire pays enregistré.</td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>

            <!-- Dirigeants de localité -->
            <div class="card flex flex-col gap-3">
                <h2 class="text-lg font-semibold m-0">Dirigeants de localité ({{ leaderships().length }})</h2>
                <p-table [value]="leaderships()" [tableStyle]="{ 'min-width': '35rem' }">
                    <ng-template #header>
                        <tr>
                            <th>Nom / Couple pastoral</th>
                            <th>Ville</th>
                            <th>Pays</th>
                            <th>Début</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-item>
                        <tr>
                            <td class="font-medium">{{ item.roleLabel }}</td>
                            <td>{{ cityName(item.cityId) }}</td>
                            <td>{{ cityCountry(item.cityId) }}</td>
                            <td>{{ item.startDate }}</td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="4" class="text-center text-muted-color py-5">Aucun dirigeant de localité enregistré.</td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>
    `
})
export class PastoralLeadershipsComponent implements OnInit {
    private readonly orgService = inject(OrganizationService);
    private readonly userAccessService = inject(UserAccessService);

    leaderships = signal<PastoralLeadership[]>([]);
    cities = signal<City[]>([]);
    users = signal<UserAccess[]>([]);

    missionaries = computed(() =>
        this.users().filter((u) => u.roles?.includes(Role.MISSIONARY))
    );

    ngOnInit(): void {
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
        this.orgService.listPastoralLeaderships().subscribe((data) => this.leaderships.set(data));
        this.userAccessService.listUsers().subscribe((data) => this.users.set(data));
    }

    cityName(id: string): string {
        return this.cities().find((c) => c.id === id)?.name ?? '-';
    }

    cityCountry(id: string): string {
        return this.cities().find((c) => c.id === id)?.country ?? '-';
    }
}
