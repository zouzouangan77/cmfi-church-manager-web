import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { CreateMemberRequest, Member, MemberService } from '../../core/services/member.service';

@Component({
    selector: 'app-member-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, CheckboxModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/members" class="text-sm text-primary no-underline font-medium">← Retour au registre</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">{{ editingId ? 'Modifier la fiche membre' : 'Ajouter un membre' }}</h1>
                    <p class="text-muted-color mt-1 mb-0">Enregistrement individuel dans le registre · Collecte limitée et traçable</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Annuler" severity="secondary" routerLink="/members" />
                    <p-button label="Enregistrer la fiche" icon="pi pi-check" (onClick)="save()" [disabled]="!form.firstName || !form.lastName || !form.currentAssemblyId" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Formulaire principal -->
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Identité -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">1. Identité & rattachement ecclésiastique</h2>
                            <span class="text-xs text-muted-color">Champs * obligatoires</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Prénom *</label>
                                <input pInputText [(ngModel)]="form.firstName" class="w-full" placeholder="Ex: Camille" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Nom *</label>
                                <input pInputText [(ngModel)]="form.lastName" class="w-full" placeholder="Ex: Laurent" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Assemblée de maison *</label>
                                <p-select [options]="assemblies()" [(ngModel)]="form.currentAssemblyId" optionLabel="name" optionValue="id" placeholder="Choisir une assemblée" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Faiseur de disciples (optionnel)</label>
                                <p-select [options]="memberOptions()" [(ngModel)]="form.currentDisciplerId" optionLabel="label" optionValue="id" placeholder="Aucun" [showClear]="true" class="w-full" />
                            </div>
                        </div>
                        <div>
                            <label class="block font-medium mb-2">Statut ecclésiastique *</label>
                            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                                @for (s of statusCards; track s.value) {
                                    <div
                                        (click)="form.ecclesiasticalStatus = s.value"
                                        class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                        [class.border-primary]="form.ecclesiasticalStatus === s.value"
                                        [class.border-surface-200]="form.ecclesiasticalStatus !== s.value"
                                    >
                                        <div class="font-medium text-sm">{{ s.label }}</div>
                                        <div class="text-xs text-muted-color">{{ s.desc }}</div>
                                    </div>
                                }
                            </div>
                        </div>
                    </div>

                    <!-- 2. Coordonnées & RGPD -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">2. Coordonnées & collecte limitée (RGPD)</h2>
                            <p-tag value="Accès restreint" severity="secondary" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Téléphone</label>
                                <input pInputText [(ngModel)]="form.phone" class="w-full" placeholder="+33 6 ..." />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Adresse postale (facultative)</label>
                                <input pInputText [(ngModel)]="form.address" class="w-full" placeholder="Ex: 14 rue Franklin" />
                            </div>
                        </div>
                        <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800 flex items-center gap-3">
                            <p-checkbox [(ngModel)]="rgpdConsent" [binary]="true" inputId="rgpd" />
                            <label for="rgpd" class="text-sm">La personne a été informée de l'enregistrement de ses coordonnées pour le suivi pastoral de son assemblée de maison.</label>
                        </div>
                    </div>

                    <!-- 3. Baptême -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">3. Baptême & suivi pastoral</h2>
                            <span class="text-xs text-muted-color">Séparé du suivi daté de la fraction du pain</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Statut de baptême</label>
                                <p-select [options]="baptismStatuses" [(ngModel)]="baptismStatus" optionLabel="label" optionValue="value" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Date du baptême</label>
                                <input pInputText type="date" [(ngModel)]="baptismDate" class="w-full" />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Colonne droite : Aperçu & Confidentialité -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <span class="text-xs uppercase font-semibold text-muted-color">Aperçu de la fiche</span>
                            <p-tag [value]="editingId ? 'MODIFICATION' : 'NOUVELLE'" severity="info" />
                        </div>
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-full bg-primary text-primary-contrast flex items-center justify-center font-bold text-lg">
                                {{ (form.firstName[0] || '') + (form.lastName[0] || '') | uppercase }}
                            </div>
                            <div>
                                <div class="font-semibold text-lg">{{ form.firstName || 'Prénom' }} {{ form.lastName || 'Nom' }}</div>
                                <p-tag [value]="form.ecclesiasticalStatus || 'NEW_CONTACT'" severity="info" />
                            </div>
                        </div>
                        <div class="border-t border-surface-200 dark:border-surface-700 pt-3 flex flex-col gap-2 text-sm">
                            <div class="flex justify-between">
                                <span class="text-muted-color">Assemblée</span>
                                <span class="font-medium">{{ assemblyName(form.currentAssemblyId) }}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-muted-color">Faiseur de disciples</span>
                                <span class="font-medium">{{ memberName(form.currentDisciplerId) }}</span>
                            </div>
                        </div>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Confidentialité & piste d'audit</div>
                        <ul class="text-xs text-muted-color pl-4 m-0 flex flex-col gap-1">
                            <li>La fiche est visible selon le périmètre (assemblée / ville).</li>
                            <li>Les coordonnées sont limitées au suivi pastoral.</li>
                            <li>La création/modification est horodatée et journalisée.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class MemberFormComponent implements OnInit {
    private readonly memberService = inject(MemberService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);

    assemblies = signal<HouseAssembly[]>([]);
    members = signal<Member[]>([]);
    editingId: string | null = null;
    rgpdConsent = true;
    baptismStatus = 'UNKNOWN';
    baptismDate = '';
    baptismStatuses = [
        { value: 'UNKNOWN', label: 'Non renseigné' },
        { value: 'BAPTIZED', label: 'Baptisé(e)' },
        { value: 'NOT_BAPTIZED', label: 'Non baptisé(e)' }
    ];

    form: CreateMemberRequest = {
        firstName: '',
        lastName: '',
        phone: '',
        address: '',
        currentAssemblyId: '',
        ecclesiasticalStatus: 'INTEGRATED'
    };

    statusCards = [
        { value: 'NEW_CONTACT', label: 'Nouveau contact', desc: 'Premier accueil' },
        { value: 'INTEGRATED', label: 'Intégré(e)', desc: 'Vie d\'assemblée' },
        { value: 'MEMBER', label: 'Membre', desc: 'Engagement acté' },
        { value: 'LEADER', label: 'Responsable', desc: 'Charge pastorale' },
        { value: 'BACKSLIDDEN', label: 'Rétrograde', desc: 'Suivi pastoral requis' }
    ];

    ngOnInit(): void {
        this.editingId = this.route.snapshot.paramMap.get('id');
        this.assemblyService.listAssemblies().subscribe((data) => {
            this.assemblies.set(data);
            if (!this.form.currentAssemblyId && data.length > 0) {
                this.form.currentAssemblyId = data[0].id;
            }
        });
        this.memberService.listMembers().subscribe((data) => {
            this.members.set(data);
            if (this.editingId) {
                const found = data.find((m) => m.id === this.editingId);
                if (found) {
                    this.form = {
                        firstName: found.firstName,
                        lastName: found.lastName,
                        currentAssemblyId: found.currentAssemblyId,
                        currentDisciplerId: found.currentDisciplerId,
                        ecclesiasticalStatus: found.ecclesiasticalStatus
                    };
                }
            }
        });
    }

    memberOptions() {
        return this.members()
            .filter((m) => m.id !== this.editingId)
            .map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName}` }));
    }

    assemblyName(id?: string): string {
        return this.assemblies().find((a) => a.id === id)?.name ?? '-';
    }

    memberName(id?: string): string {
        if (!id) return '-';
        const m = this.members().find((x) => x.id === id);
        return m ? `${m.firstName} ${m.lastName}` : '-';
    }

    save(): void {
        const req$ = this.editingId
            ? this.memberService.updateMember(this.editingId, this.form)
            : this.memberService.createMember(this.form);
        req$.subscribe(() => this.router.navigate(['/members']));
    }
}
