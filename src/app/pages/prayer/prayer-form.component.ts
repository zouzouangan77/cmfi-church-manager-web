import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { Member, MemberService } from '../../core/services/member.service';
import { PrayerService } from '../../core/services/prayer.service';

@Component({
    selector: 'app-prayer-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/prayer" class="text-sm text-primary no-underline font-medium">← Retour aux prières & témoignages</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Nouveau sujet de prière ou témoignage</h1>
                    <p class="text-muted-color mt-1 mb-0">Déposez une demande d'intercession ou partagez une action de grâce</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Annuler" severity="secondary" routerLink="/prayer" />
                    <p-button label="Enregistrer et publier" icon="pi pi-send" (onClick)="save()" [disabled]="!title || !description" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Nature -->
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">1. Nature de la publication</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div
                                (click)="nature = 'PRAYER'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="nature === 'PRAYER'"
                                [class.border-surface-200]="nature !== 'PRAYER'"
                            >
                                <div class="font-medium">Sujet de prière</div>
                                <div class="text-xs text-muted-color">Demande d'intercession ou d'accompagnement</div>
                            </div>
                            <div
                                (click)="nature = 'TESTIMONY'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="nature === 'TESTIMONY'"
                                [class.border-surface-200]="nature !== 'TESTIMONY'"
                            >
                                <div class="font-medium">Témoignage</div>
                                <div class="text-xs text-muted-color">Action de grâce, guérison ou exaucement reçu</div>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Membre & assemblée -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">2. Membre & assemblée concernée</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Membre concerné (optionnel)</label>
                                <p-select [options]="memberOptions()" [(ngModel)]="concernedMemberId" optionLabel="label" optionValue="id" [showClear]="true" placeholder="Choisir un membre" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Assemblée de maison</label>
                                <p-select [options]="assemblies()" [(ngModel)]="originAssemblyId" optionLabel="name" optionValue="id" [showClear]="true" placeholder="Toutes / Ville" class="w-full" />
                            </div>
                        </div>
                    </div>

                    <!-- 3. Contenu -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">3. Contenu du sujet ou récit</h2>
                        <div>
                            <label class="block font-medium mb-1">Catégorie</label>
                            <p-select [options]="categories" [(ngModel)]="category" class="w-full" />
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Titre court *</label>
                            <input pInputText [(ngModel)]="title" class="w-full" placeholder="Ex : Opération prévue mardi matin..." />
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Détails / texte complet *</label>
                            <textarea pTextarea [(ngModel)]="description" rows="4" class="w-full" placeholder="Décrivez précisément le sujet d'intercession ou le témoignage..."></textarea>
                        </div>
                    </div>

                    <!-- 4. Visibilité -->
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">4. Visibilité & confidentialité</h2>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div
                                (click)="confidentiality = 'COLLECTIVE'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="confidentiality === 'COLLECTIVE'"
                                [class.border-surface-200]="confidentiality !== 'COLLECTIVE'"
                            >
                                <div class="font-medium text-sm">Assemblée</div>
                                <div class="text-xs text-muted-color">Visible par toute l'assemblée</div>
                            </div>
                            <div
                                (click)="confidentiality = 'RESTRICTED'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="confidentiality === 'RESTRICTED'"
                                [class.border-surface-200]="confidentiality !== 'RESTRICTED'"
                            >
                                <div class="font-medium text-sm">Intercesseurs / Responsables</div>
                                <div class="text-xs text-muted-color">Accès restreint aux responsables</div>
                            </div>
                            <div
                                (click)="confidentiality = 'CONFIDENTIAL'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="confidentiality === 'CONFIDENTIAL'"
                                [class.border-surface-200]="confidentiality !== 'CONFIDENTIAL'"
                            >
                                <div class="font-medium text-sm">Confidentiel</div>
                                <div class="text-xs text-muted-color">Couple pastoral uniquement</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Aperçu -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <span class="text-xs uppercase font-semibold text-muted-color">Aperçu dans le fil</span>
                        <div class="flex gap-2">
                            <p-tag [value]="nature === 'PRAYER' ? 'Sujet de prière' : 'Témoignage'" severity="info" />
                            <p-tag [value]="confidentiality" severity="secondary" />
                        </div>
                        <div class="text-lg font-semibold">{{ title || 'Titre de votre sujet' }}</div>
                        <p class="text-sm text-muted-color m-0">{{ description || 'Votre texte apparaîtra ici...' }}</p>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Protection des données pastorales</div>
                        <p class="text-xs text-muted-color m-0">
                            Les sujets marqués « Confidentiel » ne sont jamais visibles dans le fil d'assemblée et restent strictement réservés au couple pastoral.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class PrayerFormComponent implements OnInit {
    private readonly prayerService = inject(PrayerService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly memberService = inject(MemberService);
    private readonly router = inject(Router);

    assemblies = signal<HouseAssembly[]>([]);
    members = signal<Member[]>([]);

    nature: 'PRAYER' | 'TESTIMONY' = 'PRAYER';
    category = 'ASSEMBLY_LIFE';
    confidentiality = 'COLLECTIVE';
    title = '';
    description = '';
    originAssemblyId?: string;
    concernedMemberId?: string;

    categories = ['ASSEMBLY_LIFE', 'CHURCH_LIFE', 'MEMBER', 'MINISTRY', 'LEADERS', 'PROJECT', 'NATIONS'];

    ngOnInit(): void {
        this.assemblyService.listAssemblies().subscribe((d) => this.assemblies.set(d));
        this.memberService.listMembers().subscribe((d) => this.members.set(d));
    }

    memberOptions() {
        return this.members().map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName}` }));
    }

    save(): void {
        if (this.nature === 'PRAYER') {
            this.prayerService
                .createPrayerRequest({
                    title: this.title,
                    description: this.description,
                    category: this.category,
                    confidentiality: this.confidentiality,
                    originAssemblyId: this.originAssemblyId
                })
                .subscribe(() => this.router.navigate(['/prayer']));
        } else {
            this.prayerService
                .createTestimony({
                    title: this.title,
                    description: this.description,
                    confidentiality: this.confidentiality
                })
                .subscribe(() => this.router.navigate(['/prayer']));
        }
    }
}
