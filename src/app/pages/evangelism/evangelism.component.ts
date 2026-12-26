import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';

export interface EvangelismContact {
    id: string;
    firstName: string;
    lastName: string;
    phone?: string;
    consentRecorded: boolean;
    status: string;
    notes?: string;
}

@Component({
    selector: 'app-evangelism',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, TextareaModule, CheckboxModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Évangélisation</h1>
                    <p class="text-muted-color mt-1 mb-0">Sorties de terrain, suivi des contacts rencontrés et accompagnement vers l'assemblée de maison</p>
                </div>
                <p-button label="Campagnes & CR" icon="pi pi-file-edit" severity="secondary" routerLink="/evangelism/campaigns" />
            </div>

            <!-- 4 KPI -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Contacts enregistrés</div>
                    <div class="text-2xl font-bold mt-1">{{ contacts().length }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">À recontacter</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('TO_CONTACT') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Invités / Affermissement</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('INVITED') + countByStatus('DISCIPLESHIP') }}</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Intégrés en assemblée</div>
                    <div class="text-2xl font-bold mt-1">{{ countByStatus('INTEGRATED') }}</div>
                </div>
            </div>

            <!-- Recherche & Filtres -->
            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input pInputText [(ngModel)]="searchQuery" (ngModelChange)="search.set($event)" placeholder="Rechercher un contact..." class="w-full md:w-72" />
                <div class="flex flex-wrap gap-2">
                    <p-button [label]="'Tous (' + contacts().length + ')'" size="small" [severity]="statusFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('ALL')" />
                    <p-button [label]="'À recontacter (' + countByStatus('TO_CONTACT') + ')'" size="small" [severity]="statusFilter() === 'TO_CONTACT' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('TO_CONTACT')" />
                    <p-button [label]="'Invités (' + countByStatus('INVITED') + ')'" size="small" [severity]="statusFilter() === 'INVITED' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('INVITED')" />
                    <p-button [label]="'Affermissement (' + countByStatus('DISCIPLESHIP') + ')'" size="small" [severity]="statusFilter() === 'DISCIPLESHIP' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('DISCIPLESHIP')" />
                    <p-button [label]="'Intégrés (' + countByStatus('INTEGRATED') + ')'" size="small" [severity]="statusFilter() === 'INTEGRATED' ? 'primary' : 'secondary'" (onClick)="statusFilter.set('INTEGRATED')" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Liste des contacts -->
                <div class="lg:col-span-7 flex flex-col gap-3">
                    @for (c of filteredContacts(); track c.id) {
                        <div class="card !p-4 flex flex-col gap-2">
                            <div class="flex justify-between items-start gap-2">
                                <div>
                                    <span class="font-semibold text-base">{{ c.firstName }} {{ c.lastName }}</span>
                                    <span class="text-sm text-muted-color ml-2">{{ c.phone || '' }}</span>
                                </div>
                                <p-tag [value]="statusLabel(c.status)" [severity]="statusSeverity(c.status)" />
                            </div>
                            @if (c.notes) {
                                <p class="text-sm text-muted-color m-0">{{ c.notes }}</p>
                            }
                            <div class="flex justify-end gap-2 pt-1">
                                @if (c.status === 'TO_CONTACT') {
                                    <p-button label="Marquer invité" icon="pi pi-arrow-right" size="small" severity="secondary" (onClick)="setStatus(c.id, 'INVITED')" />
                                }
                                @if (c.status === 'INVITED') {
                                    <p-button label="Passer en affermissement" icon="pi pi-arrow-right" size="small" severity="secondary" (onClick)="setStatus(c.id, 'DISCIPLESHIP')" />
                                }
                                @if (c.status === 'DISCIPLESHIP') {
                                    <p-button label="Marquer intégré" icon="pi pi-check" size="small" (onClick)="setStatus(c.id, 'INTEGRATED')" />
                                }
                            </div>
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucun contact enregistré.</div>
                    }
                </div>

                <!-- Formulaire rapide -->
                <div class="lg:col-span-5 card flex flex-col gap-3">
                    <h2 class="text-lg font-semibold m-0">Enregistrer un contact</h2>
                    <p class="text-xs text-muted-color m-0">Saisissez une personne rencontrée sur le terrain pour lancer son suivi pastoral.</p>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-sm font-medium mb-1">Prénom *</label>
                            <input pInputText [(ngModel)]="form.firstName" class="w-full" placeholder="Ex : Lucas" />
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1">Nom *</label>
                            <input pInputText [(ngModel)]="form.lastName" class="w-full" placeholder="Ex : Moreau" />
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium mb-1">Téléphone</label>
                        <input pInputText [(ngModel)]="form.phone" class="w-full" placeholder="06 00 00 00 00" />
                    </div>

                    <div>
                        <label class="block text-sm font-medium mb-1">Notes de rencontre</label>
                        <textarea pTextarea [(ngModel)]="form.notes" rows="3" class="w-full" placeholder="Sujet de prière partagé, disponibilités..."></textarea>
                    </div>

                    <div class="flex items-center gap-2">
                        <p-checkbox [(ngModel)]="form.consentRecorded" [binary]="true" inputId="consent" />
                        <label for="consent" class="text-xs">Accord enregistré pour être recontacté (RGPD)</label>
                    </div>

                    <div class="flex justify-end">
                        <p-button label="Enregistrer le contact" icon="pi pi-user-plus" (onClick)="save()" [disabled]="!form.firstName || !form.lastName" />
                    </div>
                </div>
            </div>
        </div>
    `
})
export class EvangelismComponent implements OnInit {
    private readonly http = inject(HttpClient);

    contacts = signal<EvangelismContact[]>([]);
    searchQuery = '';
    search = signal('');
    statusFilter = signal('ALL');

    form = {
        firstName: '',
        lastName: '',
        phone: '',
        notes: '',
        consentRecorded: true
    };

    filteredContacts = computed(() => {
        const q = this.search().toLowerCase().trim();
        const status = this.statusFilter();
        return this.contacts().filter((c) => {
            const matchesStatus = status === 'ALL' || c.status === status;
            const full = `${c.firstName} ${c.lastName} ${c.notes ?? ''}`.toLowerCase();
            return matchesStatus && (!q || full.includes(q));
        });
    });

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.http.get<EvangelismContact[]>('/api/v1/evangelism/contacts').subscribe((d) => this.contacts.set(d));
    }

    countByStatus(status: string): number {
        return this.contacts().filter((c) => c.status === status).length;
    }

    statusLabel(status: string): string {
        switch (status) {
            case 'TO_CONTACT': return 'À recontacter';
            case 'INVITED': return 'Invité au culte';
            case 'DISCIPLESHIP': return 'En affermissement';
            case 'INTEGRATED': return 'Intégré en assemblée';
            default: return status;
        }
    }

    statusSeverity(status: string): 'warn' | 'info' | 'success' | 'secondary' {
        switch (status) {
            case 'TO_CONTACT': return 'warn';
            case 'INVITED': return 'info';
            case 'INTEGRATED': return 'success';
            default: return 'secondary';
        }
    }

    save(): void {
        this.http.post<EvangelismContact>('/api/v1/evangelism/contacts', this.form).subscribe(() => {
            this.form = { firstName: '', lastName: '', phone: '', notes: '', consentRecorded: true };
            this.load();
        });
    }

    setStatus(id: string, status: string): void {
        this.http.post<EvangelismContact>(`/api/v1/evangelism/contacts/${id}/status`, { status }).subscribe(() => this.load());
    }
}
