import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS, Role } from '../../core/auth/roles';
import { Activity, ActivityService } from '../../core/services/activity.service';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { Member, MemberService } from '../../core/services/member.service';
import { City, Organization, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';
import { PrayerRequest, PrayerService } from '../../core/services/prayer.service';
import { UserAccess, UserAccessService } from '../../core/services/user-access.service';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, TableModule, TagModule],
    template: `
        @if (isAdminView) {
            <div class="flex flex-col gap-5">
                <div class="flex flex-wrap justify-between items-center gap-3">
                    <div>
                        <h1 class="text-2xl font-bold m-0">Administration générale</h1>
                        <p class="text-muted-color mt-1 mb-0">
                            Structuration territoriale, nomination des dirigeants et gestion des comptes d'accès
                        </p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <p-button label="Organisations & Villes" icon="pi pi-globe" severity="secondary" routerLink="/organizations" />
                        <p-button label="Nouveau dirigeant" icon="pi pi-shield" severity="secondary" routerLink="/leaderships" />
                        <p-button label="Gestion des accès" icon="pi pi-key" routerLink="/users" />
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Organisations</div>
                        <div class="text-2xl font-bold mt-1">{{ organizations().length }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Villes enregistrées</div>
                        <div class="text-2xl font-bold mt-1">{{ cities().length }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Dirigeants de localité</div>
                        <div class="text-2xl font-bold mt-1">{{ leaderships().length }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Comptes d'accès</div>
                        <div class="text-2xl font-bold mt-1">{{ users().length }}</div>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div class="lg:col-span-7 card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">Comptes d'accès récents</h2>
                            <a routerLink="/users" class="text-sm text-primary no-underline font-medium">Gérer les accès →</a>
                        </div>
                        <p-table [value]="users().slice(0, 6)">
                            <ng-template #header>
                                <tr>
                                    <th>Nom</th>
                                    <th>Identifiant</th>
                                    <th>Rôle(s)</th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-u>
                                <tr>
                                    <td class="font-medium">{{ u.firstName }} {{ u.lastName }}</td>
                                    <td class="text-sm text-muted-color">{{ u.email || u.username }}</td>
                                    <td>
                                        <div class="flex flex-wrap gap-1">
                                            @for (r of u.roles; track r) {
                                                <p-tag [value]="roleLabel(r)" severity="info" />
                                            }
                                        </div>
                                    </td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="3" class="text-center py-4 text-muted-color">Aucun compte enregistré.</td></tr>
                            </ng-template>
                        </p-table>
                    </div>

                    <div class="lg:col-span-5 card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">Dirigeants de localité</h2>
                            <a routerLink="/leaderships" class="text-sm text-primary no-underline font-medium">Tout voir →</a>
                        </div>
                        @for (l of leaderships().slice(0, 5); track l.id) {
                            <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800 flex justify-between items-center">
                                <span class="font-medium text-sm">{{ l.roleLabel }}</span>
                                <span class="text-xs text-muted-color">{{ cityName(l.cityId) }}</span>
                            </div>
                        } @empty {
                            <div class="text-sm text-muted-color text-center py-4">Aucun dirigeant enregistré.</div>
                        }
                    </div>
                </div>
            </div>
        } @else {
            <div class="flex flex-col gap-5">
                <div class="flex flex-wrap justify-between items-center gap-3">
                    <div>
                        <h1 class="text-2xl font-bold m-0">Pilotage pastoral</h1>
                        <p class="text-muted-color mt-1 mb-0">
                            Vue consolidée de {{ assemblies().length }} assemblées de maison · {{ members().length }} membres répertoriés
                        </p>
                    </div>
                    <p-button label="Nouveau rapport" icon="pi pi-plus" routerLink="/activities/new" />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Assemblées actives</div>
                        <div class="text-2xl font-bold mt-1">{{ activeAssembliesCount() }} / {{ assemblies().length }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Membres enregistrés</div>
                        <div class="text-2xl font-bold mt-1">{{ members().length }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Rapports à traiter</div>
                        <div class="text-2xl font-bold mt-1">{{ pendingReportsCount() }}</div>
                    </div>
                    <div class="card !p-4">
                        <div class="text-xs text-muted-color">Sujets de prière suivis</div>
                        <div class="text-2xl font-bold mt-1">{{ prayers().length }}</div>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div class="lg:col-span-8 card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">Rapports d'activité récents</h2>
                            <a routerLink="/activities" class="text-sm text-primary no-underline font-medium">Tout voir →</a>
                        </div>
                        <p-table [value]="activities().slice(0, 6)">
                            <ng-template #header>
                                <tr>
                                    <th>Activité</th>
                                    <th>Date</th>
                                    <th>État</th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-a>
                                <tr>
                                    <td class="font-medium">{{ a.title }}</td>
                                    <td>{{ a.activityDate }}</td>
                                    <td><p-tag [value]="a.reportStatus" [severity]="reportSeverity(a.reportStatus)" /></td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="3" class="text-center py-4 text-muted-color">Aucun rapport enregistré.</td></tr>
                            </ng-template>
                        </p-table>
                    </div>

                    <div class="lg:col-span-4 card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">Prières & témoignages</h2>
                            <a routerLink="/prayer" class="text-sm text-primary no-underline font-medium">Tout voir →</a>
                        </div>
                        @for (p of prayers().slice(0, 4); track p.id) {
                            <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                <div class="flex justify-between items-start gap-2">
                                    <span class="font-medium text-sm">{{ p.title }}</span>
                                    <p-tag [value]="p.status" severity="info" />
                                </div>
                                <div class="text-xs text-muted-color mt-1">{{ p.category }} · {{ p.formulatedAt }}</div>
                            </div>
                        } @empty {
                            <div class="text-sm text-muted-color text-center py-4">Aucun sujet de prière.</div>
                        }
                    </div>
                </div>
            </div>
        }
    `
})
export class Dashboard implements OnInit {
    private readonly auth = inject(AuthService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly memberService = inject(MemberService);
    private readonly activityService = inject(ActivityService);
    private readonly prayerService = inject(PrayerService);
    private readonly orgService = inject(OrganizationService);
    private readonly userAccessService = inject(UserAccessService);

    readonly isAdminView = this.auth.hasAnyRole([Role.ADMIN]);

    organizations = signal<Organization[]>([]);
    cities = signal<City[]>([]);
    leaderships = signal<PastoralLeadership[]>([]);
    users = signal<UserAccess[]>([]);

    assemblies = signal<HouseAssembly[]>([]);
    members = signal<Member[]>([]);
    activities = signal<Activity[]>([]);
    prayers = signal<PrayerRequest[]>([]);

    activeAssembliesCount = computed(() => this.assemblies().filter((a) => a.status === 'ACTIVE').length);
    pendingReportsCount = computed(() => this.activities().filter((a) => a.reportStatus === 'SUBMITTED' || a.reportStatus === 'TO_CORRECT').length);

    ngOnInit(): void {
        if (this.isAdminView) {
            this.orgService.listOrganizations().subscribe((d) => this.organizations.set(d));
            this.orgService.listCities().subscribe((d) => this.cities.set(d));
            this.orgService.listPastoralLeaderships().subscribe((d) => this.leaderships.set(d));
            this.userAccessService.listUsers().subscribe((d) => this.users.set(d));
            return;
        }
        const leadershipId = this.auth.pastoralLeadershipId() ?? undefined;
        this.assemblyService.listAssemblies(leadershipId).subscribe((d) => this.assemblies.set(d));
        this.memberService.listMembers(leadershipId).subscribe((d) => this.members.set(d));
        this.activityService.listActivities(leadershipId).subscribe((d) => this.activities.set(d));
        this.prayerService.listPrayerRequests().subscribe((d) => this.prayers.set(d));
    }

    cityName(id: string): string {
        return this.cities().find((c) => c.id === id)?.name ?? '-';
    }

    roleLabel(role: string): string {
        return ROLE_LABELS[role] ?? role;
    }

    reportSeverity(status: string): 'success' | 'info' | 'warn' | 'secondary' {
        switch (status) {
            case 'VALIDATED': return 'success';
            case 'SUBMITTED': return 'info';
            case 'TO_CORRECT': return 'warn';
            default: return 'secondary';
        }
    }
}
