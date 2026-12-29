import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';

export interface ChurchEvent {
    id: string;
    title: string;
    level: string;
    startDate: string;
    endDate: string;
    location?: string;
    status: string;
}

export interface EventTeam {
    id: string;
    eventId: string;
    name: string;
}

@Component({
    selector: 'app-events',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Événements et rassemblements</h1>
                    <p class="text-muted-color mt-1 mb-0">Rassemblements locaux inter-assemblées et événements généraux</p>
                </div>
                <p-button label="Créer un événement" icon="pi pi-calendar-plus" routerLink="/events/new" />
            </div>

            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input pInputText [(ngModel)]="searchQuery" (ngModelChange)="search.set($event)" placeholder="Rechercher un événement ou un lieu..." class="w-full md:w-80" />
                <div class="flex gap-2">
                    <p-button [label]="'Tous (' + events().length + ')'" size="small" [severity]="levelFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="levelFilter.set('ALL')" />
                    <p-button label="Local · Ville" size="small" [severity]="levelFilter() === 'LOCAL' ? 'primary' : 'secondary'" (onClick)="levelFilter.set('LOCAL')" />
                    <p-button label="Général · Multi-villes" size="small" [severity]="levelFilter() === 'GENERAL' ? 'primary' : 'secondary'" (onClick)="levelFilter.set('GENERAL')" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-5 flex flex-col gap-3">
                    @for (e of filteredEvents(); track e.id) {
                        <div
                            (click)="selectEvent(e)"
                            class="card !p-4 cursor-pointer transition-all border-2"
                            [class.border-primary]="selected()?.id === e.id"
                            [class.border-transparent]="selected()?.id !== e.id"
                        >
                            <div class="flex justify-between items-start gap-2 mb-1">
                                <span class="text-xs text-muted-color">{{ e.level === 'LOCAL' ? 'Local · Ville' : 'Général · Multi-villes' }}</span>
                                <p-tag [value]="e.status" severity="info" />
                            </div>
                            <div class="font-semibold text-base">{{ e.title }}</div>
                            <div class="text-sm text-muted-color mt-1">{{ e.startDate }} → {{ e.endDate }} · {{ e.location || 'Lieu à définir' }}</div>
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucun événement enregistré.</div>
                    }
                </div>

                <div class="lg:col-span-7">
                    @if (selected(); as current) {
                        <div class="card flex flex-col gap-4">
                            <div class="flex justify-between items-start">
                                <div>
                                    <div class="flex items-center gap-2 mb-1">
                                        <p-tag [value]="current.level" severity="secondary" />
                                        <p-tag [value]="current.status" severity="info" />
                                    </div>
                                    <h2 class="text-2xl font-semibold m-0">{{ current.title }}</h2>
                                    <div class="text-sm text-muted-color mt-1">{{ current.startDate }} → {{ current.endDate }} · {{ current.location || '-' }}</div>
                                </div>
                            </div>

                            <div class="border-t border-surface-200 dark:border-surface-700 pt-3">
                                <div class="font-semibold mb-2">Équipes mobilisées ({{ teams().length }})</div>
                                <div class="flex flex-col gap-2 mb-3">
                                    @for (t of teams(); track t.id) {
                                        <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800 font-medium">{{ t.name }}</div>
                                    } @empty {
                                        <div class="text-sm text-muted-color">Aucune équipe créée pour cet événement.</div>
                                    }
                                </div>
                                <div class="flex gap-2">
                                    <input pInputText [(ngModel)]="newTeamName" class="flex-1" placeholder="Nouvelle équipe (ex: Louange, Protocole)..." />
                                    <p-button label="Ajouter une équipe" icon="pi pi-plus" (onClick)="addTeam(current.id)" [disabled]="!newTeamName" />
                                </div>
                            </div>
                        </div>
                    } @else {
                        <div class="card text-center py-12 text-muted-color">Sélectionne un événement à gauche.</div>
                    }
                </div>
            </div>
        </div>

        <p-dialog header="Créer un événement" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-3 mt-2">
                <input pInputText [(ngModel)]="form.title" placeholder="Titre de l'événement *" class="w-full" />
                <p-select appendTo="body" [options]="levels" [(ngModel)]="form.level" optionLabel="label" optionValue="value" class="w-full" />
                <div class="grid grid-cols-2 gap-3">
                    <input pInputText type="date" [(ngModel)]="form.startDate" class="w-full" />
                    <input pInputText type="date" [(ngModel)]="form.endDate" class="w-full" />
                </div>
                <input pInputText [(ngModel)]="form.location" placeholder="Lieu" class="w-full" />
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" (onClick)="save()" [disabled]="!form.title || !form.startDate" />
            </ng-template>
        </p-dialog>
    `
})
export class EventsComponent implements OnInit {
    private readonly http = inject(HttpClient);

    events = signal<ChurchEvent[]>([]);
    selected = signal<ChurchEvent | null>(null);
    teams = signal<EventTeam[]>([]);

    searchQuery = '';
    search = signal('');
    levelFilter = signal<'ALL' | 'LOCAL' | 'GENERAL'>('ALL');
    dialogVisible = false;
    newTeamName = '';

    levels = [
        { value: 'LOCAL', label: 'Local · Ville' },
        { value: 'GENERAL', label: 'Général · Multi-villes' }
    ];

    form = {
        title: '',
        level: 'LOCAL',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        location: ''
    };

    filteredEvents = computed(() => {
        const q = this.search().toLowerCase().trim();
        const lvl = this.levelFilter();
        return this.events().filter((e) => {
            const matchesLevel = lvl === 'ALL' || e.level === lvl;
            const matchesQuery = !q || e.title.toLowerCase().includes(q) || (e.location ?? '').toLowerCase().includes(q);
            return matchesLevel && matchesQuery;
        });
    });

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.http.get<ChurchEvent[]>('/api/v1/events').subscribe((d) => {
            this.events.set(d);
            if (!this.selected() && d.length > 0) this.selectEvent(d[0]);
        });
    }

    selectEvent(e: ChurchEvent): void {
        this.selected.set(e);
        this.http.get<EventTeam[]>(`/api/v1/events/${e.id}/teams`).subscribe((t) => this.teams.set(t));
    }

    save(): void {
        this.http.post<ChurchEvent>('/api/v1/events', this.form).subscribe((created) => {
            this.dialogVisible = false;
            this.form.title = '';
            this.selectEvent(created);
            this.load();
        });
    }

    addTeam(eventId: string): void {
        this.http.post<EventTeam>(`/api/v1/events/${eventId}/teams`, { name: this.newTeamName }).subscribe(() => {
            this.newTeamName = '';
            if (this.selected()) this.selectEvent(this.selected()!);
        });
    }
}
