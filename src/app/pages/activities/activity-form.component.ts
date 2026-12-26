import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { ActivityService, CreateActivityRequest } from '../../core/services/activity.service';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { Member, MemberService } from '../../core/services/member.service';
import { City, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-activity-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, CheckboxModule, TextareaModule, TableModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/activities" class="text-sm text-primary no-underline font-medium">← Retour aux rapports</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Nouveau rapport d'activité</h1>
                    <p class="text-muted-color mt-1 mb-0">Saisie des présences, de la fraction du pain et du compte-rendu avant transmission</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Enregistrer en brouillon" icon="pi pi-save" severity="secondary" (onClick)="save(false)" [disabled]="!form.title || !form.cityId" />
                    <p-button label="Transmettre au couple pastoral" icon="pi pi-send" (onClick)="save(true)" [disabled]="!form.title || !form.cityId" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Formulaire principal -->
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Cadre de la réunion -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">1. Cadre de la réunion</h2>
                            <span class="text-xs text-muted-color">Champs * obligatoires</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Titre *</label>
                                <input pInputText [(ngModel)]="form.title" class="w-full" placeholder="Ex: Culte dominical" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Type de réunion *</label>
                                <p-select [options]="activityTypes" [(ngModel)]="form.activityType" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Assemblée de maison</label>
                                <p-select [options]="assemblies()" [(ngModel)]="selectedAssemblyId" (ngModelChange)="onAssemblyChange($event)" optionLabel="name" optionValue="id" [showClear]="true" placeholder="Toutes / Ville" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Ville *</label>
                                <p-select [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Date de la réunion *</label>
                                <input pInputText type="date" [(ngModel)]="form.activityDate" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Heure de début *</label>
                                <input pInputText [(ngModel)]="form.startTime" class="w-full" placeholder="10:00" />
                            </div>
                            <div class="md:col-span-2">
                                <label class="block font-medium mb-1">Thème & passage biblique</label>
                                <input pInputText [(ngModel)]="form.theme" class="w-full" placeholder="Ex: La persévérance fraternelle · Actes 2, 42-47" />
                            </div>
                        </div>
                    </div>

                    <!-- 2. Présences, en ligne, invités & absents -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">2. Présences, en ligne, invités & absents</h2>
                            <span class="text-xs text-muted-color">Pointage nominatif par statut</span>
                        </div>
                        <p-table [value]="assemblyMembers()">
                            <ng-template #header>
                                <tr>
                                    <th>Frère / Sœur</th>
                                    <th style="width: 11rem">Statut</th>
                                    <th>Précision / motif</th>
                                    <th style="width: 9rem">Fraction du pain</th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-m>
                                <tr>
                                    <td class="font-medium">{{ m.firstName }} {{ m.lastName }}</td>
                                    <td>
                                        <p-select [options]="attendanceStatuses" [(ngModel)]="attendanceMap[m.id].status" optionLabel="label" optionValue="value" class="w-full" />
                                    </td>
                                    <td>
                                        <input pInputText [(ngModel)]="attendanceMap[m.id].note" class="w-full" placeholder="Optionnel (ex. retard)" />
                                    </td>
                                    <td>
                                        <p-checkbox [(ngModel)]="attendanceMap[m.id].breakingOfBread" [binary]="true" />
                                    </td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="4" class="text-center py-4 text-muted-color">Sélectionne une assemblée pour pointer ses membres.</td></tr>
                            </ng-template>
                        </p-table>
                        <div>
                            <label class="block font-medium mb-1">Invités (noms séparés par des virgules, laisser vide si aucun)</label>
                            <input pInputText [(ngModel)]="guests" class="w-full" placeholder="Ex. Paul M., Famille Bernard" />
                        </div>
                    </div>

                    <!-- 3. Déroulement du culte -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">3. Déroulement du culte</h2>
                        <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center gap-3">
                            <p-checkbox [(ngModel)]="worshipAndThanksgiving" [binary]="true" inputId="worship" />
                            <label for="worship" class="font-medium">Louange et actions de grâce</label>
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Enseignement (orateur & passage)</label>
                            <input pInputText [(ngModel)]="form.speakerName" class="w-full" placeholder="Ex: Fr Yannick a enseigné sur Éphésiens 5." />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Fraction du pain</label>
                                <p-select [options]="yesNoOptions" [(ngModel)]="form.hasBreakingOfBread" optionLabel="label" optionValue="value" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Communion fraternelle</label>
                                <p-select [options]="yesNoOptions" [(ngModel)]="fellowship" optionLabel="label" optionValue="value" class="w-full" />
                            </div>
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Déroulement et faits marquants</label>
                            <textarea pTextarea [(ngModel)]="notes" rows="4" class="w-full" placeholder="Temps de louange, partage, visiteurs accueillis..."></textarea>
                        </div>
                    </div>
                </div>

                <!-- Colonne droite : État & Circuit -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <span class="text-xs uppercase font-semibold text-muted-color">État de transmission</span>
                            <p-tag value="Brouillon" severity="secondary" />
                        </div>
                        <div class="text-xl font-semibold">{{ form.title || 'Nouvelle réunion' }}</div>
                        <div class="text-sm text-muted-color">{{ assemblyName(selectedAssemblyId) }} · {{ form.activityDate }}</div>
                        <div class="border-t border-surface-200 dark:border-surface-700 pt-3 flex flex-col gap-2 text-sm">
                            <div class="flex justify-between">
                                <span class="text-muted-color">Total présents</span>
                                <span class="font-medium">{{ presentCount() }} personnes</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-muted-color">Fraction du pain</span>
                                <span class="font-medium">{{ bobCount() }} participants</span>
                            </div>
                        </div>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Circuit de validation</div>
                        <ol class="text-xs text-muted-color pl-4 m-0 flex flex-col gap-1">
                            <li><strong>Brouillon</strong> — modifiable par l'équipe de l'assemblée.</li>
                            <li><strong>Transmis</strong> — horodaté et envoyé au couple pastoral.</li>
                            <li><strong>Validé</strong> ou <strong>À corriger</strong> — relecture pastorale.</li>
                        </ol>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class ActivityFormComponent implements OnInit {
    private readonly activityService = inject(ActivityService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly orgService = inject(OrganizationService);
    private readonly memberService = inject(MemberService);
    private readonly router = inject(Router);

    assemblies = signal<HouseAssembly[]>([]);
    cities = signal<City[]>([]);
    members = signal<Member[]>([]);
    selectedAssemblyId: string | undefined = undefined;
    selectedAssemblySignal = signal<string | undefined>(undefined);

    activityTypes = ['SUNDAY_SERVICE', 'PRAYER_MEETING', 'BIBLE_STUDY', 'EVANGELISM', 'PRAYER_NIGHT', 'GENERAL_GATHERING'];
    attendanceStatuses = [
        { value: 'PRESENT', label: 'Présent(e)' },
        { value: 'REMOTE', label: 'En ligne' },
        { value: 'ABSENT', label: 'Absent(e)' },
        { value: 'EXCUSED', label: 'Absent excusé' },
        { value: 'LATE', label: 'En retard' },
        { value: 'NOT_CONCERNED', label: 'Non concerné' }
    ];
    notes = '';
    guests = '';
    worshipAndThanksgiving = true;
    fellowship = true;
    yesNoOptions = [
        { value: true, label: 'Oui' },
        { value: false, label: 'Non' }
    ];
    attendanceMap: Record<string, { status: string; note: string; breakingOfBread: boolean }> = {};

    form: CreateActivityRequest = {
        title: 'Culte dominical',
        activityType: 'SUNDAY_SERVICE',
        cityId: '',
        activityDate: new Date().toISOString().slice(0, 10),
        startTime: '10:00',
        hasBreakingOfBread: true
    };

    assemblyMembers = computed(() => {
        const asmId = this.selectedAssemblySignal();
        if (!asmId) return [];
        return this.members().filter((m) => m.currentAssemblyId === asmId);
    });

    ngOnInit(): void {
        this.orgService.listCities().subscribe((d) => {
            this.cities.set(d);
            if (d.length > 0) this.form.cityId = d[0].id;
        });
        this.assemblyService.listAssemblies().subscribe((d) => {
            this.assemblies.set(d);
            if (d.length > 0) {
                this.onAssemblyChange(d[0].id);
            }
        });
        this.memberService.listMembers().subscribe((d) => {
            this.members.set(d);
            for (const m of d) {
                this.attendanceMap[m.id] = { status: 'PRESENT', note: '', breakingOfBread: false };
            }
        });
    }

    onAssemblyChange(id?: string): void {
        this.selectedAssemblyId = id;
        this.selectedAssemblySignal.set(id);
        this.form.organizingAssemblyId = id;
    }

    presentCount(): number {
        return this.assemblyMembers().filter((m) => {
            const s = this.attendanceMap[m.id]?.status;
            return s === 'PRESENT' || s === 'REMOTE' || s === 'LATE';
        }).length;
    }

    bobCount(): number {
        return this.assemblyMembers().filter((m) => this.attendanceMap[m.id]?.breakingOfBread).length;
    }

    assemblyName(id?: string): string {
        if (!id) return 'Ville / Général';
        return this.assemblies().find((a) => a.id === id)?.name ?? '-';
    }

    save(submitImmediately: boolean): void {
        this.form.hasBreakingOfBread = this.bobCount() > 0;
        this.activityService.createActivity(this.form).subscribe((created) => {
            if (submitImmediately) {
                this.activityService.submitReport(created.id).subscribe(() => this.router.navigate(['/activities']));
            } else {
                this.router.navigate(['/activities']);
            }
        });
    }
}
