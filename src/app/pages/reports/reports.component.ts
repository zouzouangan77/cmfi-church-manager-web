import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

export interface GeneratedReport {
    id: string;
    reportType: string;
    scopeType: string;
    periodStart: string;
    periodEnd: string;
    exportFormat: string;
    generatedAt: string;
}

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Bilans & Rapports</h1>
                    <p class="text-muted-color mt-1 mb-0">Génération de bilans périodiques (hebdomadaires, mensuels, annuels) et exports</p>
                </div>
                <p-button label="Générer un bilan" icon="pi pi-file-export" (onClick)="dialogVisible = true" />
            </div>

            <div class="card">
                <p-table [value]="reports()" [paginator]="true" [rows]="10">
                    <ng-template #header>
                        <tr>
                            <th>Type</th>
                            <th>Périmètre</th>
                            <th>Période</th>
                            <th>Format</th>
                            <th>Généré le</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-r>
                        <tr>
                            <td class="font-medium">{{ r.reportType }}</td>
                            <td>{{ r.scopeType }}</td>
                            <td>{{ r.periodStart }} → {{ r.periodEnd }}</td>
                            <td><p-tag [value]="r.exportFormat" severity="info" /></td>
                            <td>{{ r.generatedAt | date: 'short' }}</td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="5" class="text-center py-6 text-muted-color">Aucun bilan généré pour le moment.</td></tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Générer un bilan" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '30rem' }">
            <div class="flex flex-col gap-3 mt-2">
                <p-select appendTo="body" [options]="reportTypes" [(ngModel)]="form.reportType" class="w-full" />
                <p-select appendTo="body" [options]="scopeTypes" [(ngModel)]="form.scopeType" class="w-full" />
                <div class="grid grid-cols-2 gap-3">
                    <input pInputText type="date" [(ngModel)]="form.periodStart" class="w-full" />
                    <input pInputText type="date" [(ngModel)]="form.periodEnd" class="w-full" />
                </div>
                <p-select appendTo="body" [options]="formats" [(ngModel)]="form.exportFormat" class="w-full" />
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Générer" icon="pi pi-check" (onClick)="save()" />
            </ng-template>
        </p-dialog>
    `
})
export class ReportsComponent implements OnInit {
    private readonly http = inject(HttpClient);

    reports = signal<GeneratedReport[]>([]);
    dialogVisible = false;

    reportTypes = ['WEEKLY', 'MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'CUSTOM'];
    scopeTypes = ['ASSEMBLY', 'CITY', 'ORGANIZATION'];
    formats = ['PDF', 'EXCEL'];

    form = {
        reportType: 'MONTHLY',
        scopeType: 'CITY',
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
        periodEnd: new Date().toISOString().slice(0, 10),
        exportFormat: 'PDF'
    };

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.http.get<GeneratedReport[]>('/api/v1/reports').subscribe((d) => this.reports.set(d));
    }

    save(): void {
        this.http.post<GeneratedReport>('/api/v1/reports', this.form).subscribe(() => {
            this.dialogVisible = false;
            this.load();
        });
    }
}
