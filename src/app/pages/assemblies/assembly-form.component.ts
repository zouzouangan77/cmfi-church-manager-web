import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { AssemblyService, CreateHouseAssemblyRequest } from '../../core/services/assembly.service';
import { City, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';

@Component({
    selector: 'app-assembly-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/assemblies" class="text-sm text-primary no-underline font-medium">← Retour aux assemblées</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Créer une assemblée de maison</h1>
                    <p class="text-muted-color mt-1 mb-0">Rattachement territorial, lieu d'accueil et horaires de réunion</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Annuler" severity="secondary" routerLink="/assemblies" />
                    <p-button label="Créer l'assemblée" icon="pi pi-check" (onClick)="save()" [disabled]="!form.name || !form.cityId" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Formulaire principal -->
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Identité -->
                    <div class="card flex flex-col gap-4">
                        <div class="flex justify-between items-center">
                            <h2 class="text-lg font-semibold m-0">1. Identité & rattachement territorial</h2>
                            <span class="text-xs text-muted-color">Champs * obligatoires</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Nom de l'assemblée *</label>
                                <input pInputText [(ngModel)]="form.name" class="w-full" placeholder="Ex: Assemblée Garibaldi" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Ville de rattachement *</label>
                                <p-select [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" placeholder="Choisir une ville" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Dirigeant de localité</label>
                                <p-select [options]="leaderships()" [(ngModel)]="form.pastoralLeadershipId" optionLabel="roleLabel" optionValue="id" [showClear]="true" placeholder="Choisir un dirigeant" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Quartier / Secteur</label>
                                <input pInputText [(ngModel)]="form.neighborhood" class="w-full" placeholder="Ex: Sotteville-lès-Rouen" />
                            </div>
                        </div>
                        <div>
                            <label class="block font-medium mb-2">Statut initial *</label>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div
                                    (click)="initialStatus = 'DEVELOPING'"
                                    class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                    [class.border-primary]="initialStatus === 'DEVELOPING'"
                                    [class.border-surface-200]="initialStatus !== 'DEVELOPING'"
                                >
                                    <div class="font-medium text-sm">En développement</div>
                                    <div class="text-xs text-muted-color">Noyau naissant accompagné par le couple pastoral</div>
                                </div>
                                <div
                                    (click)="initialStatus = 'ACTIVE'"
                                    class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                    [class.border-primary]="initialStatus === 'ACTIVE'"
                                    [class.border-surface-200]="initialStatus !== 'ACTIVE'"
                                >
                                    <div class="font-medium text-sm">Active</div>
                                    <div class="text-xs text-muted-color">Réunions hebdomadaires et culte autonomes</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Lieu & rythme -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">2. Lieu d'accueil & rythme des réunions</h2>
                        <div>
                            <label class="block font-medium mb-1">Adresse / Intitulé du lieu</label>
                            <input pInputText [(ngModel)]="form.meetingPlace" class="w-full" placeholder="Ex: 1 rue Benoit Malon, 76300" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Jour habituel</label>
                                <input pInputText [(ngModel)]="form.usualDay" class="w-full" placeholder="SUNDAY" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Heure</label>
                                <input pInputText [(ngModel)]="form.usualTime" class="w-full" placeholder="10:00" />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Colonne droite : Aperçu -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <div class="flex justify-between items-center">
                            <span class="text-xs uppercase font-semibold text-muted-color">Aperçu de l'assemblée</span>
                            <p-tag [value]="initialStatus" [severity]="initialStatus === 'ACTIVE' ? 'success' : 'warn'" />
                        </div>
                        <div class="text-xl font-semibold">{{ form.name || 'Nouvelle assemblée' }}</div>
                        <div class="text-sm text-muted-color">{{ cityName(form.cityId) }} · {{ form.neighborhood || 'Quartier' }}</div>
                        <div class="border-t border-surface-200 dark:border-surface-700 pt-3 flex flex-col gap-2 text-sm">
                            <div class="flex justify-between">
                                <span class="text-muted-color">Lieu</span>
                                <span class="font-medium">{{ form.meetingPlace || '-' }}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-muted-color">Horaire</span>
                                <span class="font-medium">{{ form.usualDay || 'SUNDAY' }} {{ form.usualTime || '10:00' }}</span>
                            </div>
                        </div>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Mise en route automatique</div>
                        <ul class="text-xs text-muted-color pl-4 m-0 flex flex-col gap-1">
                            <li>Rattachement immédiat au tableau de bord de la ville.</li>
                            <li>Ouverture du carnet de rapports hebdomadaires (Brouillon → Validé).</li>
                            <li>Création du périmètre dans le registre des membres.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class AssemblyFormComponent implements OnInit {
    private readonly assemblyService = inject(AssemblyService);
    private readonly orgService = inject(OrganizationService);
    private readonly router = inject(Router);

    cities = signal<City[]>([]);
    leaderships = signal<PastoralLeadership[]>([]);
    initialStatus: 'ACTIVE' | 'DEVELOPING' = 'ACTIVE';

    form: CreateHouseAssemblyRequest = {
        cityId: '',
        name: '',
        neighborhood: '',
        meetingPlace: '',
        usualDay: 'SUNDAY',
        usualTime: '10:00'
    };

    ngOnInit(): void {
        this.orgService.listCities().subscribe((data) => {
            this.cities.set(data);
            if (data.length > 0) {
                this.form.cityId = data[0].id;
            }
        });
        this.orgService.listPastoralLeaderships().subscribe((data) => this.leaderships.set(data));
    }

    cityName(id?: string): string {
        return this.cities().find((c) => c.id === id)?.name ?? '-';
    }

    save(): void {
        this.assemblyService.createAssembly(this.form).subscribe(() => {
            this.router.navigate(['/assemblies']);
        });
    }
}
