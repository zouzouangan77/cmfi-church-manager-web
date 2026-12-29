import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';
import { Activity, ActivityService, CreateActivityRequest } from '../../core/services/activity.service';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { City, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-activities',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, DialogModule, InputTextModule, SelectModule, CheckboxModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Réunions & rapports</h1>
                    <p class="text-muted-color mt-1 mb-0">
                        Suivi hebdomadaire et mensuel des assemblées · {{ countByStatus('SUBMITTED') }} rapport(s) en attente de validation
                    </p>
                </div>
                <p-button label="Nouveau rapport" icon="pi pi-plus" routerLink="/activities/new" />
            </div>

            <!-- 4 KPI -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Total réunions</div>
                    <div class="text-2xl font-bold mt-1">{{ activities().length }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">À traiter (Transmis)</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('SUBMITTED') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Brouillons</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('DRAFT') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Validés</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('VALIDATED') }}</div>
                </div>
            </div>

            <!-- Recherche & Filtres -->
            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input
                    pInputText
                    [(ngModel)]="searchQuery"
                    (ngModelChange)="search.set($event)"
                    placeholder="Rechercher une assemblée, un thème ou un titre..."
                    class="w-full md:w-80"
                />
                <div class="flex flex-wrap gap-2">
                    <p-button [label]="'Tous (' + activities().length + ')'" size="small" [severity]="statusFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('ALL')" />
                    <p-button [label]="'Transmis (' + countByStatus('SUBMITTED') + ')'" size="small" [severity]="statusFilter() === 'SUBMITTED' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('SUBMITTED')" />
                    <p-button [label]="'À corriger (' + countByStatus('TO_CORRECT') + ')'" size="small" [severity]="statusFilter() === 'TO_CORRECT' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('TO_CORRECT')" />
                    <p-button [label]="'Brouillons (' + countByStatus('DRAFT') + ')'" size="small" [severity]="statusFilter() === 'DRAFT' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('DRAFT')" />
                    <p-button [label]="'Validés (' + countByStatus('VALIDATED') + ')'" size="small" [severity]="statusFilter() === 'VALIDATED' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('VALIDATED')" />
                </div>
            </div>

            <!-- Vue Master-Detail -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Colonne gauche -->
                <div class="lg:col-span-5 flex flex-col gap-3">
                    @for (a of filteredActivities(); track a.id) {
                        <div
                            (click)="selectedActivity.set(a)"
                            class="card !p-4 cursor-pointer transition-all border-2"
                            [class.border-primary]="selectedActivity()?.id === a.id"
                            [class.border-transparent]="selectedActivity()?.id !== a.id"
                        >
                            <div class="flex justify-between items-start gap-2 mb-1">
                                <span class="font-semibold text-base">{{ a.title }}</span>
                                <p-tag [value]="a.reportStatus" [severity]="reportSeverity(a.reportStatus)" />
                            </div>
                            <div class="text-sm text-muted-color mb-2">
                                {{ assemblyName(a.organizingAssemblyId) }} · {{ a.activityDate }} ({{ a.startTime }})
                            </div>
                            <div class="flex justify-between items-center text-xs text-muted-color">
                                <span>{{ a.activityType }}</span>
                                <span>{{ a.speakerName || 'Orateur non renseigné' }}</span>
                            </div>
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucune réunion enregistrée.</div>
                    }
                </div>

                <!-- Colonne droite -->
                <div class="lg:col-span-7">
                    @if (selectedActivity(); as current) {
                        <div class="card flex flex-col gap-5">
                            <div class="flex flex-wrap justify-between items-start gap-3">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2 class="text-2xl font-semibold m-0">{{ current.title }}</h2>
                                        <p-tag [value]="current.reportStatus" [severity]="reportSeverity(current.reportStatus)" />
                                    </div>
                                    <p class="text-muted-color mt-1 mb-0">
                                        {{ assemblyName(current.organizingAssemblyId) }} · {{ current.activityDate }} ({{ current.startTime }})
                                    </p>
                                </div>
                                <div class="flex gap-2">
                                    @if (current.reportStatus === 'DRAFT') {
                                        <p-button label="Transmettre" icon="pi pi-send" size="small" severity="secondary" (onClick)="submit(current.id)" />
                                    }
                                    @if (current.reportStatus === 'SUBMITTED') {
                                        <p-button label="Valider" icon="pi pi-check" size="small" (onClick)="validate(current.id)" />
                                    }
                                </div>
                            </div>

                            <!-- 4 KPI réunion -->
                            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Type</div>
                                    <div class="font-semibold mt-1 text-sm">{{ current.activityType }}</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Fraction du pain</div>
                                    <div class="font-semibold mt-1 text-sm">{{ current.hasBreakingOfBread ? 'Oui' : 'Non' }}</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Orateur</div>
                                    <div class="font-semibold mt-1 text-sm">{{ current.speakerName || '-' }}</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Statut</div>
                                    <div class="font-semibold mt-1 text-sm">{{ current.reportStatus }}</div>
                                </div>
                            </div>

                            <!-- Onglets -->
                            <div class="flex flex-wrap gap-2 border-b border-surface-200 dark:border-surface-700 pb-3">
                                <p-button label="Synthèse & déroulé" size="small" [severity]="activeTab() === 'summary' ? 'primary' : 'secondary'" (onClick)="activeTab.set('summary')" />
                                <p-button label="Présences nominatives" size="small" [severity]="activeTab() === 'attendance' ? 'primary' : 'secondary'" (onClick)="activeTab.set('attendance')" />
                            </div>

                            @if (activeTab() === 'summary') {
                                <div class="flex flex-col gap-3">
                                    <div class="p-4 rounded-lg bg-surface-100 dark:bg-surface-800">
                                        <div class="text-xs uppercase text-muted-color font-semibold mb-1">Thème & enseignement</div>
                                        <div class="font-medium">{{ current.theme || 'Aucun thème renseigné' }}</div>
                                    </div>
                                    <div class="p-4 rounded-lg bg-surface-100 dark:bg-surface-800">
                                        <div class="text-xs uppercase text-muted-color font-semibold mb-1">Lieu</div>
                                        <div class="font-medium">{{ current.location || 'Lieu habituel de l\'assemblée' }}</div>
                                    </div>
                                </div>
                            } @else {
                                <div class="text-center py-6 text-muted-color">
                                    Pointage nominatif des présences disponible prochainement.
                                </div>
                            }
                        </div>
                    } @else {
                        <div class="card text-center py-12 text-muted-color">
                            Sélectionne une réunion à gauche pour afficher le rapport détaillé.
                        </div>
                    }
                </div>
            </div>
        </div>

        <p-dialog header="Nouvelle réunion / activité" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '34rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Titre *</label>
                    <input pInputText [(ngModel)]="form.title" class="w-full" placeholder="Ex: Culte dominical" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Type *</label>
                        <p-select appendTo="body" [options]="activityTypes" [(ngModel)]="form.activityType" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Ville *</label>
                        <p-select appendTo="body" [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" class="w-full" />
                    </div>
                </div>
                <div>
                    <label class="block font-medium mb-1">Assemblée organisatrice (optionnel)</label>
                    <p-select appendTo="body" [options]="assemblies()" [(ngModel)]="form.organizingAssemblyId" optionLabel="name" optionValue="id" [showClear]="true" placeholder="Toutes / Ville" class="w-full" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Date *</label>
                        <input pInputText type="date" [(ngModel)]="form.activityDate" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Heure de début *</label>
                        <input pInputText [(ngModel)]="form.startTime" class="w-full" placeholder="10:00" />
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Orateur</label>
                        <input pInputText [(ngModel)]="form.speakerName" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Thème</label>
                        <input pInputText [(ngModel)]="form.theme" class="w-full" />
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="form.hasBreakingOfBread" [binary]="true" inputId="bob" />
                    <label for="bob">Fraction du pain célébrée</label>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.title || !form.cityId || !form.activityDate" />
            </ng-template>
        </p-dialog>
    `
})
export class ActivitiesComponent implements OnInit {
    private readonly activityService = inject(ActivityService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly orgService = inject(OrganizationService);
    private readonly authService = inject(AuthService);

    activities = signal<Activity[]>([]);
    assemblies = signal<HouseAssembly[]>([]);
    cities = signal<City[]>([]);
    selectedActivity = signal<Activity | null>(null);

    searchQuery = '';
    search = signal('');
    statusFilter = signal('ALL');
    activeTab = signal<'summary' | 'attendance'>('summary');
    dialogVisible = false;

    activityTypes = ['SUNDAY_SERVICE', 'PRAYER_MEETING', 'BIBLE_STUDY', 'EVANGELISM', 'PRAYER_NIGHT', 'GENERAL_GATHERING'];

    form: CreateActivityRequest = {
        title: '',
        activityType: 'SUNDAY_SERVICE',
        cityId: '',
        activityDate: new Date().toISOString().slice(0, 10),
        startTime: '10:00',
        hasBreakingOfBread: false
    };

    filteredActivities = computed(() => {
        const q = this.search().toLowerCase().trim();
        const status = this.statusFilter();
        return this.activities().filter((a) => {
            const matchesStatus = status === 'ALL' || a.reportStatus === status;
            const asm = this.assemblyName(a.organizingAssemblyId).toLowerCase();
            const matchesQuery =
                !q ||
                a.title.toLowerCase().includes(q) ||
                asm.includes(q) ||
                (a.theme ?? '').toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    });

    ngOnInit(): void {
        this.load();
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.assemblyService.listAssemblies(leadershipId).subscribe((d) => this.assemblies.set(d));
        this.orgService.listCities().subscribe((d) => this.cities.set(d));
    }

    load(): void {
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.activityService.listActivities(leadershipId).subscribe((data) => {
            this.activities.set(data);
            if (!this.selectedActivity() && data.length > 0) {
                this.selectedActivity.set(data[0]);
            }
        });
    }

    countByStatus(status: string): number {
        return this.activities().filter((a) => a.reportStatus === status).length;
    }

    assemblyName(id?: string): string {
        if (!id) return 'Ville / Général';
        return this.assemblies().find((a) => a.id === id)?.name ?? '-';
    }

    reportSeverity(status: string): 'success' | 'info' | 'warn' | 'secondary' {
        switch (status) {
            case 'VALIDATED': return 'success';
            case 'SUBMITTED': return 'info';
            case 'TO_CORRECT': return 'warn';
            default: return 'secondary';
        }
    }

    openNew(): void {
        this.form = {
            title: '',
            activityType: 'SUNDAY_SERVICE',
            cityId: this.cities()[0]?.id ?? '',
            organizingAssemblyId: this.assemblies()[0]?.id,
            activityDate: new Date().toISOString().slice(0, 10),
            startTime: '10:00',
            hasBreakingOfBread: false
        };
        this.dialogVisible = true;
    }

    save(): void {
        this.activityService.createActivity(this.form).subscribe((created) => {
            this.dialogVisible = false;
            this.selectedActivity.set(created);
            this.load();
        });
    }

    submit(id: string): void {
        this.activityService.submitReport(id).subscribe((updated) => {
            this.selectedActivity.set(updated);
            this.load();
        });
    }

    validate(id: string): void {
        this.activityService.validateReport(id).subscribe((updated) => {
            this.selectedActivity.set(updated);
            this.load();
        });
    }
}
