import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Member, MemberService } from '../../core/services/member.service';

export interface PrayerSlotLog {
    id: string;
    memberId: string;
    prayerDate: string;
    slotName: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
}

@Component({
    selector: 'app-prayer-slots',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, SelectModule, TableModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div>
                <h1 class="text-2xl font-bold m-0">Compte rendu prière</h1>
                <p class="text-muted-color mt-1 mb-0">Suivi des créneaux de prière et calcul automatique des heures</p>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Formulaire rapide (remplace Google Forms) -->
                <div class="lg:col-span-4 card flex flex-col gap-4">
                    <h2 class="text-lg font-semibold m-0">Enregistrer un créneau</h2>

                    <div>
                        <label class="block font-medium mb-1">Date de prière *</label>
                        <input pInputText type="date" [(ngModel)]="form.prayerDate" class="w-full" />
                    </div>

                    <div>
                        <label class="block font-medium mb-1">Nom et Prénom *</label>
                        <p-select [options]="memberOptions()" [(ngModel)]="form.memberId" optionLabel="label" optionValue="id" [filter]="true" placeholder="Sélectionner un membre" class="w-full" />
                    </div>

                    <div>
                        <label class="block font-medium mb-1">Créneau de prière *</label>
                        <p-select [options]="slots" [(ngModel)]="form.slotName" placeholder="Sélectionner un créneau" class="w-full" />
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium mb-1">Heure de début *</label>
                            <input pInputText type="time" [(ngModel)]="form.startTime" class="w-full" />
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Heure de fin *</label>
                            <input pInputText type="time" [(ngModel)]="form.endTime" class="w-full" />
                        </div>
                    </div>

                    @if (isTimeInvalid()) {
                        <div class="text-sm text-red-500 font-medium">L'heure de fin doit être après l'heure de début !</div>
                    }

                    <p-button label="Envoyer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.memberId || !form.slotName || !form.prayerDate || isTimeInvalid()" />
                </div>

                <!-- Tableau récapitulatif -->
                <div class="lg:col-span-8 card flex flex-col gap-3">
                    <div class="flex justify-between items-center">
                        <h2 class="text-lg font-semibold m-0">Historique des créneaux ({{ logs().length }})</h2>
                        <p-tag [value]="'Total : ' + totalHours() + ' h'" severity="info" />
                    </div>
                    <p-table [value]="logs()" [paginator]="true" [rows]="10">
                        <ng-template #header>
                            <tr>
                                <th>Date</th>
                                <th>Membre</th>
                                <th>Créneau</th>
                                <th>Horaire</th>
                                <th>Durée</th>
                            </tr>
                        </ng-template>
                        <ng-template #body let-log>
                            <tr>
                                <td>{{ log.prayerDate }}</td>
                                <td class="font-medium">{{ memberName(log.memberId) }}</td>
                                <td>{{ log.slotName }}</td>
                                <td>{{ log.startTime }} → {{ log.endTime }}</td>
                                <td><p-tag [value]="formatDuration(log.durationMinutes)" severity="success" /></td>
                            </tr>
                        </ng-template>
                        <ng-template #emptymessage>
                            <tr><td colspan="5" class="text-center py-6 text-muted-color">Aucun créneau enregistré.</td></tr>
                        </ng-template>
                    </p-table>
                </div>
            </div>
        </div>
    `
})
export class PrayerSlotsComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly memberService = inject(MemberService);

    logs = signal<PrayerSlotLog[]>([]);
    members = signal<Member[]>([]);

    slots = ['Fr Theodore', 'Fr Patrice', 'Fr Tony', 'Prière du matin', 'Culte Commun', 'Prière pour nous-même'];

    form = {
        memberId: '',
        prayerDate: new Date().toISOString().slice(0, 10),
        slotName: 'Prière du matin',
        startTime: '09:00',
        endTime: '11:00'
    };

    totalHours = computed(() => {
        const mins = this.logs().reduce((acc, l) => acc + (l.durationMinutes || 0), 0);
        return (mins / 60).toFixed(1);
    });

    ngOnInit(): void {
        this.load();
        this.memberService.listMembers().subscribe((d) => this.members.set(d));
    }

    load(): void {
        this.http.get<PrayerSlotLog[]>('/api/v1/prayer-slots').subscribe((d) => this.logs.set(d));
    }

    memberOptions() {
        return this.members().map((m) => ({ id: m.id, label: `${m.lastName} ${m.firstName}` }));
    }

    memberName(id: string): string {
        const m = this.members().find((x) => x.id === id);
        return m ? `${m.firstName} ${m.lastName}` : id;
    }

    isTimeInvalid(): boolean {
        return !this.form.startTime || !this.form.endTime || this.form.endTime <= this.form.startTime;
    }

    formatDuration(mins: number): string {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${h}h${m.toString().padStart(2, '0')}`;
    }

    save(): void {
        this.http.post<PrayerSlotLog>('/api/v1/prayer-slots', this.form).subscribe(() => this.load());
    }
}
