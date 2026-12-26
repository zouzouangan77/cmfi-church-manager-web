import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Activity, ActivityService } from '../../core/services/activity.service';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { Member, MemberService } from '../../core/services/member.service';
import { PrayerRequest, PrayerService } from '../../core/services/prayer.service';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, TableModule, TagModule],
    template: `
        <div class="flex flex-col gap-5">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Pilotage pastoral</h1>
                    <p class="text-muted-color mt-1 mb-0">
                        Vue consolidée de {{ assemblies().length }} assemblées de maison · {{ members().length }} membres répertoriés
                    </p>
                </div>
                <p-button label="Nouveau rapport" icon="pi pi-plus" routerLink="/activities/new" />
            </div>

            <!-- 4 KPI -->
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

            <!-- Grille principale -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Rapports d'activité -->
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

                <!-- Prières & témoignages -->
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
    `
})
export class Dashboard implements OnInit {
    private readonly assemblyService = inject(AssemblyService);
    private readonly memberService = inject(MemberService);
    private readonly activityService = inject(ActivityService);
    private readonly prayerService = inject(PrayerService);

    assemblies = signal<HouseAssembly[]>([]);
    members = signal<Member[]>([]);
    activities = signal<Activity[]>([]);
    prayers = signal<PrayerRequest[]>([]);

    activeAssembliesCount = computed(() => this.assemblies().filter((a) => a.status === 'ACTIVE').length);
    pendingReportsCount = computed(() => this.activities().filter((a) => a.reportStatus === 'SUBMITTED' || a.reportStatus === 'TO_CORRECT').length);

    ngOnInit(): void {
        this.assemblyService.listAssemblies().subscribe((d) => this.assemblies.set(d));
        this.memberService.listMembers().subscribe((d) => this.members.set(d));
        this.activityService.listActivities().subscribe((d) => this.activities.set(d));
        this.prayerService.listPrayerRequests().subscribe((d) => this.prayers.set(d));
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
