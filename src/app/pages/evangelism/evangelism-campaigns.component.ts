import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';

export interface EvangelismAction {
    id: string;
    actionDate: string;
    location?: string;
    actionType: string;
    peopleMetCount: number;
    newContactsCount: number;
    summary?: string;
}

@Component({
    selector: 'app-evangelism-campaigns',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/evangelism" class="text-sm text-primary no-underline font-medium">← Retour à l'évangélisation</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Campagnes d'évangélisation & comptes-rendus</h1>
                    <p class="text-muted-color mt-1 mb-0">Saisie des actions (EBL, campagnes, free food) et export prêt à partager sur WhatsApp</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Liste des CR -->
                <div class="lg:col-span-5 flex flex-col gap-3">
                    @for (a of actions(); track a.id) {
                        <div class="card !p-4">
                            <div class="flex justify-between items-start gap-2 mb-1">
                                <span class="font-semibold">{{ a.location || 'Action évangélique' }}</span>
                                <p-tag [value]="a.actionType" severity="info" />
                            </div>
                            <div class="text-xs text-muted-color mb-2">{{ a.actionDate }} · {{ a.peopleMetCount }} frères · {{ a.newContactsCount }} invités</div>
                            @if (a.summary) {
                                <div class="text-sm text-muted-color whitespace-pre-line">{{ a.summary }}</div>
                            }
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucun compte-rendu d'action enregistré.</div>
                    }
                </div>

                <!-- Formulaire + Aperçu WhatsApp -->
                <div class="lg:col-span-7 card flex flex-col gap-4">
                    <h2 class="text-lg font-semibold m-0">Nouveau compte-rendu d'action évangélique</h2>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-sm font-medium mb-1">Campagne / secteur *</label>
                            <input pInputText [(ngModel)]="form.location" class="w-full" placeholder="Ex : Campagne Maryse Bastié" />
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1">Date *</label>
                            <input pInputText type="date" [(ngModel)]="form.actionDate" class="w-full" />
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1">Format *</label>
                            <p-select [options]="formats" [(ngModel)]="form.actionType" class="w-full" />
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-sm font-medium mb-1">Frères venus (1 par ligne)</label>
                            <textarea pTextarea [(ngModel)]="brothersRaw" rows="3" class="w-full" placeholder="Joël ANGO"></textarea>
                        </div>
                        <div>
                            <label class="block text-sm font-medium mb-1">Invités venus (1 par ligne)</label>
                            <textarea pTextarea [(ngModel)]="guestsRaw" rows="3" class="w-full" placeholder="Kerry"></textarea>
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium mb-1">Thème étudié & déroulé</label>
                        <textarea pTextarea [(ngModel)]="themeNotes" rows="3" class="w-full" placeholder="Ex : On a étudié l'eunuque éthiopien..."></textarea>
                    </div>

                    <!-- Aperçu prêt à copier -->
                    <div class="p-4 rounded-lg bg-surface-100 dark:bg-surface-800 flex flex-col gap-2">
                        <div class="flex justify-between items-center">
                            <span class="text-xs uppercase font-semibold text-muted-color">Aperçu du CR prêt à partager</span>
                            <p-button [label]="copied ? 'Copié !' : 'Copier le CR'" icon="pi pi-copy" size="small" severity="secondary" (onClick)="copyPreview()" />
                        </div>
                        <pre class="m-0 text-sm whitespace-pre-wrap font-sans">{{ previewText() }}</pre>
                    </div>

                    <div class="flex justify-end">
                        <p-button label="Enregistrer le CR" icon="pi pi-save" (onClick)="save()" [disabled]="!form.location || !form.actionDate" />
                    </div>
                </div>
            </div>
        </div>
    `
})
export class EvangelismCampaignsComponent implements OnInit {
    private readonly http = inject(HttpClient);

    actions = signal<EvangelismAction[]>([]);
    formats = ['EBL', 'CAMPAGNE_DE_RUE', 'FREE_FOOD', 'INVITATION'];

    form = {
        location: '',
        actionDate: new Date().toISOString().slice(0, 10),
        actionType: 'EBL'
    };
    brothersRaw = '';
    guestsRaw = '';
    themeNotes = '';
    copied = false;

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.http.get<EvangelismAction[]>('/api/v1/evangelism/actions').subscribe((d) => this.actions.set(d));
    }

    private lines(raw: string): string[] {
        return raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    }

    previewText = computed(() => {
        const brothers = this.lines(this.brothersRaw);
        const guests = this.lines(this.guestsRaw);
        const bText = brothers.length ? brothers.map((b, i) => `${i + 1}. ${b}`).join('\n') : '-';
        const gText = guests.length ? guests.map((g, i) => `${i + 1}. ${g}`).join('\n') : '-';
        return `CR ${this.form.location || 'Action évangélique'}\n${this.form.actionDate}\n\nFrères venus\n${bText}\n\nInvités venus\n${gText}\n\n${this.themeNotes || ''}`.trim();
    });

    copyPreview(): void {
        navigator.clipboard?.writeText(this.previewText());
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
    }

    save(): void {
        const brothers = this.lines(this.brothersRaw);
        const guests = this.lines(this.guestsRaw);
        this.http
            .post<EvangelismAction>('/api/v1/evangelism/actions', {
                ...this.form,
                peopleMetCount: brothers.length,
                newContactsCount: guests.length,
                summary: this.previewText()
            })
            .subscribe(() => {
                this.form.location = '';
                this.brothersRaw = '';
                this.guestsRaw = '';
                this.themeNotes = '';
                this.load();
            });
    }
}
