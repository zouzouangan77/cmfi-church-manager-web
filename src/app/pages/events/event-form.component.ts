import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { forkJoin } from 'rxjs';
import { ChurchEvent } from './events.component';

@Component({
    selector: 'app-event-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, CheckboxModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/events" class="text-sm text-primary no-underline font-medium">← Retour aux événements</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Créer un événement</h1>
                    <p class="text-muted-color mt-1 mb-0">Planifiez un rassemblement local ou multi-villes et préparez les pôles d'équipe</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Annuler" severity="secondary" routerLink="/events" />
                    <p-button label="Créer l'événement" icon="pi pi-check" (onClick)="save()" [disabled]="!form.title || !form.startDate" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Niveau d'organisation -->
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">1. Niveau d'organisation</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div
                                (click)="form.level = 'LOCAL'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="form.level === 'LOCAL'"
                                [class.border-surface-200]="form.level !== 'LOCAL'"
                            >
                                <div class="font-medium">Local · Ville</div>
                                <div class="text-xs text-muted-color">Rassemblement inter-assemblées sur une ville</div>
                            </div>
                            <div
                                (click)="form.level = 'GENERAL'"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="form.level === 'GENERAL'"
                                [class.border-surface-200]="form.level !== 'GENERAL'"
                            >
                                <div class="font-medium">Général · Multi-villes</div>
                                <div class="text-xs text-muted-color">Convention nationale, retraite ou séminaire global</div>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Informations & dates -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">2. Informations, dates & lieu</h2>
                        <div>
                            <label class="block font-medium mb-1">Titre de l'événement *</label>
                            <input pInputText [(ngModel)]="form.title" class="w-full" placeholder="Ex : Veillée de prière et d'actions de grâce" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Date de début *</label>
                                <input pInputText type="date" [(ngModel)]="form.startDate" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Date de fin *</label>
                                <input pInputText type="date" [(ngModel)]="form.endDate" class="w-full" />
                            </div>
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Lieu / adresse</label>
                            <input pInputText [(ngModel)]="form.location" class="w-full" placeholder="Ex : Palais des Congrès" />
                        </div>
                    </div>

                    <!-- 3. Pôles d'équipe à activer -->
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">3. Pôles d'équipe à activer</h2>
                        <div class="flex flex-wrap gap-3">
                            @for (pole of poles; track pole.name) {
                                <div class="p-2 px-3 rounded-lg border border-surface-200 dark:border-surface-700 flex items-center gap-2">
                                    <p-checkbox [(ngModel)]="pole.selected" [binary]="true" [inputId]="pole.name" />
                                    <label [for]="pole.name" class="text-sm font-medium">{{ pole.name }}</label>
                                </div>
                            }
                        </div>
                    </div>
                </div>

                <!-- Aperçu -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <span class="text-xs uppercase font-semibold text-muted-color">Aperçu dans l'agenda</span>
                        <p-tag [value]="form.level === 'LOCAL' ? 'Local · Ville' : 'Général · Multi-villes'" severity="info" />
                        <div class="text-xl font-semibold">{{ form.title || 'Titre de l\'événement' }}</div>
                        <div class="text-sm text-muted-color">{{ form.startDate }} → {{ form.endDate }}</div>
                        <div class="text-sm text-muted-color">{{ form.location || 'Lieu à préciser' }}</div>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Espace de coordination</div>
                        <p class="text-xs text-muted-color m-0">
                            Dès la création, les pôles d'équipe cochés sont créés automatiquement pour l'affectation des membres.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class EventFormComponent {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);

    form = {
        title: '',
        level: 'LOCAL',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        location: ''
    };

    poles = [
        { name: 'Accueil & protocole', selected: true },
        { name: 'Louange & technique', selected: true },
        { name: 'Intercession', selected: true },
        { name: 'Logistique & salle', selected: false },
        { name: 'Communication', selected: false }
    ];

    save(): void {
        this.http.post<ChurchEvent>('/api/v1/events', this.form).subscribe((created) => {
            const selectedPoles = this.poles.filter((p) => p.selected);
            if (selectedPoles.length === 0) {
                this.router.navigate(['/events']);
                return;
            }
            forkJoin(selectedPoles.map((p) => this.http.post(`/api/v1/events/${created.id}/teams`, { name: p.name }))).subscribe(() => {
                this.router.navigate(['/events']);
            });
        });
    }
}
