import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { PrayerRequest, PrayerService, PrayerUpdate, Testimony } from '../../core/services/prayer.service';

@Component({
    selector: 'app-prayer',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Prières & témoignages</h1>
                    <p class="text-muted-color mt-1 mb-0">Intercession communautaire, sujets confidentiels et actions de grâce des assemblées</p>
                </div>
                <p-button label="Nouveau sujet" icon="pi pi-plus" routerLink="/prayer/new" />
            </div>

            <!-- 4 KPI -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Sujets actifs</div>
                    <div class="text-2xl font-bold mt-1">{{ activePrayersCount() }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Exaucements</div>
                    <div class="text-2xl font-bold mt-1">{{ answeredCount() }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Témoignages</div>
                    <div class="text-2xl font-bold mt-1">{{ testimonies().length }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Sujets confidentiels</div>
                    <div class="text-2xl font-bold mt-1">{{ confidentialCount() }}</div>
                </div>
            </div>

            <!-- Recherche & Filtres -->
            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input pInputText [(ngModel)]="searchQuery" (ngModelChange)="search.set($event)" placeholder="Rechercher un sujet ou témoignage..." class="w-full md:w-80" />
                <div class="flex flex-wrap gap-2">
                    <p-button [label]="'Tout (' + (prayers().length + testimonies().length) + ')'" size="small" [severity]="typeFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="typeFilter.set('ALL')" />
                    <p-button [label]="'Sujets de prière (' + prayers().length + ')'" size="small" [severity]="typeFilter() === 'PRAYER' ? 'primary' : 'secondary'" (onClick)="typeFilter.set('PRAYER')" />
                    <p-button [label]="'Témoignages (' + testimonies().length + ')'" size="small" [severity]="typeFilter() === 'TESTIMONY' ? 'primary' : 'secondary'" (onClick)="typeFilter.set('TESTIMONY')" />
                </div>
            </div>

            <!-- Vue Master-Detail + Formulaire inline -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Colonne gauche : Flux -->
                <div class="lg:col-span-7 flex flex-col gap-3">
                    @if (typeFilter() !== 'TESTIMONY') {
                        @for (p of filteredPrayers(); track p.id) {
                            <div
                                (click)="selectPrayer(p)"
                                class="card !p-4 cursor-pointer transition-all border-2"
                                [class.border-primary]="selected()?.id === p.id"
                                [class.border-transparent]="selected()?.id !== p.id"
                            >
                                <div class="flex justify-between items-start gap-2 mb-1">
                                    <span class="font-semibold text-base">{{ p.title }}</span>
                                    <div class="flex gap-1">
                                        <p-tag [value]="p.confidentiality" severity="secondary" />
                                        <p-tag [value]="p.status" severity="info" />
                                    </div>
                                </div>
                                <p class="text-sm text-muted-color mt-1 mb-2">{{ p.description }}</p>
                                <div class="text-xs text-muted-color">{{ p.category }} · Formulé le {{ p.formulatedAt }}</div>
                            </div>
                        }
                    }

                    @if (typeFilter() !== 'PRAYER') {
                        @for (t of filteredTestimonies(); track t.id) {
                            <div class="card !p-4">
                                <div class="flex justify-between items-start gap-2 mb-1">
                                    <span class="font-semibold text-base">{{ t.title }}</span>
                                    <p-tag value="Témoignage" severity="success" />
                                </div>
                                <p class="text-sm text-muted-color mt-1 mb-2">{{ t.description }}</p>
                                <div class="text-xs text-muted-color">{{ t.declarantName || 'Anonyme' }} · {{ t.communicatedAt }}</div>
                            </div>
                        }
                    }
                </div>

                <!-- Colonne droite : Partager + Suivi -->
                <div class="lg:col-span-5 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">Partager un sujet ou témoignage</h2>
                        <p class="text-xs text-muted-color m-0">Choisissez la visibilité adaptée : assemblée, équipe ou couple pastoral.</p>

                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-sm font-medium mb-1">Nature</label>
                                <p-select [options]="natures" [(ngModel)]="publishNature" optionLabel="label" optionValue="value" class="w-full" />
                            </div>
                            <div>
                                <label class="block text-sm font-medium mb-1">Visibilité</label>
                                <p-select [options]="confidentialities" [(ngModel)]="publishForm.confidentiality" optionLabel="label" optionValue="value" class="w-full" />
                            </div>
                        </div>

                        <div>
                            <label class="block text-sm font-medium mb-1">Titre court *</label>
                            <input pInputText [(ngModel)]="publishForm.title" class="w-full" placeholder="Ex : Intervention chirurgicale..." />
                        </div>

                        <div>
                            <label class="block text-sm font-medium mb-1">Détails / récit *</label>
                            <textarea pTextarea [(ngModel)]="publishForm.description" rows="4" class="w-full" placeholder="Partagez le sujet de prière ou l'action de grâce..."></textarea>
                        </div>

                        <div class="flex justify-end">
                            <p-button label="Publier" icon="pi pi-send" (onClick)="publish()" [disabled]="!publishForm.title || !publishForm.description" />
                        </div>
                    </div>

                    @if (selected(); as current) {
                        <div class="card flex flex-col gap-3">
                            <div class="font-semibold">Suivi : {{ current.title }}</div>
                            <div class="flex flex-col gap-2">
                                @for (u of updates(); track u.id) {
                                    <div class="p-2 rounded bg-surface-100 dark:bg-surface-800 text-sm">
                                        {{ u.updateNote }}
                                    </div>
                                }
                            </div>
                            <div class="flex gap-2">
                                <input pInputText [(ngModel)]="updateNote" class="flex-1" placeholder="Ajouter une mise à jour..." />
                                <p-button icon="pi pi-plus" (onClick)="addUpdate(current.id)" [disabled]="!updateNote" />
                            </div>
                        </div>
                    }
                </div>
            </div>
        </div>
    `
})
export class PrayerComponent implements OnInit {
    private readonly prayerService = inject(PrayerService);

    prayers = signal<PrayerRequest[]>([]);
    selected = signal<PrayerRequest | null>(null);
    updates = signal<PrayerUpdate[]>([]);
    testimonies = signal<Testimony[]>([]);

    searchQuery = '';
    search = signal('');
    typeFilter = signal<'ALL' | 'PRAYER' | 'TESTIMONY'>('ALL');
    updateNote = '';

    natures = [
        { value: 'PRAYER', label: 'Sujet de prière' },
        { value: 'TESTIMONY', label: 'Témoignage' }
    ];
    confidentialities = [
        { value: 'COLLECTIVE', label: 'Assemblée & Église' },
        { value: 'RESTRICTED', label: 'Restreint (Responsables)' },
        { value: 'CONFIDENTIAL', label: 'Confidentiel (Pastoral)' }
    ];

    publishNature: 'PRAYER' | 'TESTIMONY' = 'PRAYER';
    publishForm = { title: '', description: '', confidentiality: 'COLLECTIVE' };

    activePrayersCount = computed(() => this.prayers().filter((p) => p.status !== 'CLOSED' && p.status !== 'ARCHIVED').length);
    answeredCount = computed(() => this.prayers().filter((p) => p.status === 'ANSWERED_ACCORDING_TO_TESTIMONY').length);
    confidentialCount = computed(() => this.prayers().filter((p) => p.confidentiality === 'CONFIDENTIAL').length);

    filteredPrayers = computed(() => {
        const q = this.search().toLowerCase().trim();
        return this.prayers().filter((p) => !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    });

    filteredTestimonies = computed(() => {
        const q = this.search().toLowerCase().trim();
        return this.testimonies().filter((t) => !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
    });

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.prayerService.listPrayerRequests().subscribe((d) => {
            this.prayers.set(d);
            if (!this.selected() && d.length > 0) this.selectPrayer(d[0]);
        });
        this.prayerService.listTestimonies().subscribe((d) => this.testimonies.set(d));
    }

    selectPrayer(p: PrayerRequest): void {
        this.selected.set(p);
        this.prayerService.listUpdates(p.id).subscribe((u) => this.updates.set(u));
    }

    publish(): void {
        if (this.publishNature === 'PRAYER') {
            this.prayerService
                .createPrayerRequest({
                    title: this.publishForm.title,
                    description: this.publishForm.description,
                    category: 'ASSEMBLY_LIFE',
                    confidentiality: this.publishForm.confidentiality
                })
                .subscribe((created) => {
                    this.publishForm = { title: '', description: '', confidentiality: 'COLLECTIVE' };
                    this.selectPrayer(created);
                    this.load();
                });
        } else {
            this.prayerService
                .createTestimony({
                    title: this.publishForm.title,
                    description: this.publishForm.description,
                    confidentiality: this.publishForm.confidentiality
                })
                .subscribe(() => {
                    this.publishForm = { title: '', description: '', confidentiality: 'COLLECTIVE' };
                    this.load();
                });
        }
    }

    addUpdate(id: string): void {
        this.prayerService.addUpdate(id, this.updateNote).subscribe(() => {
            this.updateNote = '';
            if (this.selected()) this.selectPrayer(this.selected()!);
        });
    }
}
