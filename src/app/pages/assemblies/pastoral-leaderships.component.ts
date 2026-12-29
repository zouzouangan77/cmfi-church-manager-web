import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Role } from '../../core/auth/roles';
import { City, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';
import { UserAccess, UserAccessService } from '../../core/services/user-access.service';

@Component({
    selector: 'app-pastoral-leaderships',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, TableModule, TagModule],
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
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <h2 class="text-lg font-semibold m-0">Missionnaires Pays ({{ missionaryTotal() }})</h2>
                    <input
                        pInputText
                        [(ngModel)]="missionarySearch"
                        (ngModelChange)="onMissionarySearchChange()"
                        placeholder="Rechercher par nom, email ou pays..."
                        class="w-full md:w-80"
                    />
                </div>
                <p-table
                    [value]="missionaries()"
                    [lazy]="true"
                    [paginator]="true"
                    [rows]="missionaryPageSize"
                    [totalRecords]="missionaryTotal()"
                    [loading]="missionaryLoading()"
                    (onLazyLoad)="onMissionaryLazyLoad($event)"
                    [tableStyle]="{ 'min-width': '35rem' }"
                >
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
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <h2 class="text-lg font-semibold m-0">Dirigeants de localité ({{ totalRecords() }})</h2>
                    <input
                        pInputText
                        [(ngModel)]="searchQuery"
                        (ngModelChange)="onSearchChange()"
                        placeholder="Rechercher par nom, ville ou pays..."
                        class="w-full md:w-80"
                    />
                </div>
                <p-table
                    [value]="leaderships()"
                    [lazy]="true"
                    [paginator]="true"
                    [rows]="pageSize"
                    [totalRecords]="totalRecords()"
                    [loading]="loading()"
                    (onLazyLoad)="onLazyLoad($event)"
                    [tableStyle]="{ 'min-width': '35rem' }"
                >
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
    totalRecords = signal(0);
    loading = signal(false);
    pageSize = 10;
    currentPage = 0;
    searchQuery = '';

    cities = signal<City[]>([]);
    missionaries = signal<UserAccess[]>([]);
    missionaryTotal = signal(0);
    missionaryLoading = signal(false);
    missionaryPageSize = 10;
    missionaryPage = 0;
    missionarySearch = '';

    ngOnInit(): void {
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
    }

    loadMissionaries(): void {
        this.missionaryLoading.set(true);
        this.userAccessService
            .searchUsers(this.missionarySearch, this.missionaryPage, this.missionaryPageSize, Role.MISSIONARY)
            .subscribe({
                next: (res) => {
                    this.missionaries.set(res.items);
                    this.missionaryTotal.set(res.total);
                    this.missionaryLoading.set(false);
                },
                error: () => this.missionaryLoading.set(false)
            });
    }

    onMissionaryLazyLoad(event: TableLazyLoadEvent): void {
        const rows = event.rows || this.missionaryPageSize;
        const first = event.first || 0;
        this.missionaryPageSize = rows;
        this.missionaryPage = Math.floor(first / rows);
        this.loadMissionaries();
    }

    onMissionarySearchChange(): void {
        this.missionaryPage = 0;
        this.loadMissionaries();
    }

    loadLeaderships(): void {
        this.loading.set(true);
        this.orgService.searchPastoralLeaderships(this.searchQuery, this.currentPage, this.pageSize).subscribe({
            next: (res) => {
                this.leaderships.set(res.items);
                this.totalRecords.set(res.total);
                this.loading.set(false);
            },
            error: () => this.loading.set(false)
        });
    }

    onLazyLoad(event: TableLazyLoadEvent): void {
        const rows = event.rows || this.pageSize;
        const first = event.first || 0;
        this.pageSize = rows;
        this.currentPage = Math.floor(first / rows);
        this.loadLeaderships();
    }

    onSearchChange(): void {
        this.currentPage = 0;
        this.loadLeaderships();
    }

    cityName(id: string): string {
        return this.cities().find((c) => c.id === id)?.name ?? '-';
    }

    cityCountry(id: string): string {
        return this.cities().find((c) => c.id === id)?.country ?? '-';
    }
}
