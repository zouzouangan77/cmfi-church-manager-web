import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/roles';
import { Member, MemberService } from '../../core/services/member.service';
import { AbsenceAlert, PastoralCareService, PastoralVisit } from '../../core/services/pastoral-care.service';

@Component({
    selector: 'app-pastoral-care',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, SelectModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div>
                <h1 class="text-2xl font-bold m-0">Alertes d'absence & visites pastorales</h1>
                <p class="text-muted-color mt-1 mb-0">Veille pastorale sur les absences prolongées et suivi confidentiel des visites d'accompagnement</p>
            </div>

            <!-- 4 KPI -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Alertes ouvertes</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('OPEN') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Contacts en cours</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('IN_PROGRESS') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Visites enregistrées</div>
                    <div class="text-2xl font-bold mt-1">{{ visits().length }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Résolues</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('RESOLVED') }}</div>
                </div>
            </div>

            <!-- Recherche & Filtres -->
            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input pInputText [(ngModel)]="searchQuery" (ngModelChange)="search.set($event)" placeholder="Rechercher un membre..." class="w-full md:w-72" />
                <div class="flex flex-wrap gap-2">
                    <p-button [label]="'Toutes (' + alerts().length + ')'" size="small" [severity]="statusFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('ALL')" />
                    <p-button [label]="'Ouvertes (' + countByStatus('OPEN') + ')'" size="small" [severity]="statusFilter() === 'OPEN' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('OPEN')" />
                    <p-button [label]="'En cours (' + countByStatus('IN_PROGRESS') + ')'" size="small" [severity]="statusFilter() === 'IN_PROGRESS' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('IN_PROGRESS')" />
                    <p-button [label]="'Résolues (' + countByStatus('RESOLVED') + ')'" size="small" [severity]="statusFilter() === 'RESOLVED' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('RESOLVED')" />
                </div>
            </div>

            <!-- Vue Master-Detail -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Colonne gauche -->
                <div class="lg:col-span-5 flex flex-col gap-3">
                    @for (a of filteredAlerts(); track a.id) {
                        <div
                            (click)="selectedAlert.set(a)"
                            class="card !p-4 cursor-pointer transition-all border-2"
                            [class.border-primary]="selectedAlert()?.id === a.id"
                            [class.border-transparent]="selectedAlert()?.id !== a.id"
                        >
                            <div class="flex justify-between items-start gap-2 mb-1">
                                <span class="font-semibold text-base">{{ memberName(a.memberId) }}</span>
                                <p-tag [value]="a.status" [severity]="alertSeverity(a.status)" />
                            </div>
                            <div class="text-sm text-muted-color">{{ a.consecutiveAbsences }} absences consécutives</div>
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucune alerte d'absence.</div>
                    }
                </div>

                <!-- Colonne droite -->
                <div class="lg:col-span-7">
                    @if (selectedAlert(); as current) {
                        <div class="card flex flex-col gap-5">
                            <div class="flex flex-wrap justify-between items-start gap-3">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2 class="text-xl font-semibold m-0">{{ memberName(current.memberId) }}</h2>
                                        <p-tag [value]="current.status" [severity]="alertSeverity(current.status)" />
                                    </div>
                                    <div class="text-sm text-muted-color mt-1">{{ current.consecutiveAbsences }} absences consécutives</div>
                                </div>
                                @if (current.status !== 'RESOLVED' && canManageVisits) {
                                    <p-button label="Marquer résolue" icon="pi pi-check" size="small" (onClick)="resolve(current.id)" />
                                }
                            </div>

                            @if (canManageVisits) {
                            <!-- Historique des visites -->
                            <div>
                                <div class="font-semibold mb-2">Historique des visites & contacts ({{ selectedVisits().length }})</div>
                                <div class="flex flex-col gap-2">
                                    @for (v of selectedVisits(); track v.id) {
                                        <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                            <div class="flex justify-between items-center mb-1">
                                                <span class="font-medium text-sm">{{ v.visitType }} · {{ v.visitDate }}</span>
                                                <p-tag [value]="v.confidentiality" severity="secondary" />
                                            </div>
                                            <div class="text-sm text-muted-color">{{ v.notes || 'Aucune note' }}</div>
                                        </div>
                                    } @empty {
                                        <div class="text-sm text-muted-color">Aucune visite enregistrée pour ce membre.</div>
                                    }
                                </div>
                            </div>

                            <!-- Formulaire visite -->
                            <div class="border-t border-surface-200 dark:border-surface-700 pt-4 flex flex-col gap-3">
                                <div class="font-semibold">Enregistrer une visite ou un contact</div>
                                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label class="block text-sm font-medium mb-1">Type</label>
                                        <p-select [options]="visitTypes" [(ngModel)]="visitForm.visitType" optionLabel="label" optionValue="value" class="w-full" />
                                    </div>
                                    <div>
                                        <label class="block text-sm font-medium mb-1">Date</label>
                                        <input pInputText type="date" [(ngModel)]="visitForm.visitDate" class="w-full" />
                                    </div>
                                    <div>
                                        <label class="block text-sm font-medium mb-1">Confidentialité</label>
                                        <p-select [options]="confidentialities" [(ngModel)]="visitForm.confidentiality" optionLabel="label" optionValue="value" class="w-full" />
                                    </div>
                                </div>
                                <div>
                                    <label class="block text-sm font-medium mb-1">Notes pastorales</label>
                                    <textarea pTextarea [(ngModel)]="visitForm.notes" rows="3" class="w-full" placeholder="Compte-rendu de la visite..."></textarea>
                                </div>
                                <div class="flex justify-end">
                                    <p-button label="Enregistrer la visite" icon="pi pi-save" (onClick)="saveVisit(current)" />
                                </div>
                            </div>
                            }
                        </div>
                    } @else {
                        <div class="card text-center py-12 text-muted-color">
                            Sélectionne une alerte à gauche pour voir l'historique et enregistrer une visite.
                        </div>
                    }
                </div>
            </div>
        </div>
    `
})
export class PastoralCareComponent implements OnInit {
    private readonly pastoralService = inject(PastoralCareService);
    private readonly memberService = inject(MemberService);
    private readonly auth = inject(AuthService);

    readonly canManageVisits = this.auth.hasAnyRole([Role.PASTOR, Role.ASSEMBLY]);

    alerts = signal<AbsenceAlert[]>([]);
    visits = signal<PastoralVisit[]>([]);
    members = signal<Member[]>([]);
    selectedAlert = signal<AbsenceAlert | null>(null);

    searchQuery = '';
    search = signal('');
    statusFilter = signal('ALL');

    visitTypes = [
        { value: 'HOME_VISIT', label: 'Visite à domicile' },
        { value: 'PHONE_CALL', label: 'Appel téléphonique' },
        { value: 'PASTORAL_MEETING', label: 'Entretien pastoral' }
    ];
    confidentialities = [
        { value: 'RESTRICTED', label: 'Restreint' },
        { value: 'CONFIDENTIAL', label: 'Confidentiel' }
    ];

    visitForm = {
        visitType: 'HOME_VISIT',
        visitDate: new Date().toISOString().slice(0, 10),
        confidentiality: 'RESTRICTED',
        notes: ''
    };

    filteredAlerts = computed(() => {
        const q = this.search().toLowerCase().trim();
        const status = this.statusFilter();
        return this.alerts().filter((a) => {
            const matchesStatus = status === 'ALL' || a.status === status;
            const matchesQuery = !q || this.memberName(a.memberId).toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    });

    selectedVisits = computed(() => {
        const current = this.selectedAlert();
        if (!current) return [];
        return this.visits().filter((v) => v.memberId === current.memberId);
    });

    ngOnInit(): void {
        this.load();
        this.memberService.listMembers().subscribe((d) => this.members.set(d));
    }

    load(): void {
        this.pastoralService.listAlerts().subscribe((d) => {
            this.alerts.set(d);
            if (!this.selectedAlert() && d.length > 0) this.selectedAlert.set(d[0]);
        });
        if (this.canManageVisits) {
            this.pastoralService.listVisits().subscribe((d) => this.visits.set(d));
        }
    }

    countByStatus(status: string): number {
        return this.alerts().filter((a) => a.status === status).length;
    }

    alertSeverity(status: string): 'success' | 'warn' | 'danger' | 'secondary' {
        switch (status) {
            case 'RESOLVED': return 'success';
            case 'IN_PROGRESS': return 'warn';
            default: return 'danger';
        }
    }

    memberName(id: string): string {
        const m = this.members().find((x) => x.id === id);
        return m ? `${m.firstName} ${m.lastName}` : id;
    }

    resolve(id: string): void {
        this.pastoralService.resolveAlert(id).subscribe((updated) => {
            this.selectedAlert.set(updated);
            this.load();
        });
    }

    saveVisit(alert: AbsenceAlert): void {
        this.pastoralService
            .createVisit({
                memberId: alert.memberId,
                alertId: alert.id,
                visitDate: this.visitForm.visitDate,
                visitType: this.visitForm.visitType,
                confidentiality: this.visitForm.confidentiality,
                notes: this.visitForm.notes
            })
            .subscribe(() => {
                this.visitForm.notes = '';
                this.load();
            });
    }
}
