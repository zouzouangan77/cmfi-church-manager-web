import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { City, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';

@Component({
    selector: 'app-pastoral-leaderships',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TableModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Dirigeants de localité</h1>
                    <p class="text-muted-color mt-1 mb-0">Gestion des dirigeants principaux de localité et de leur périmètre</p>
                </div>
                <p-button label="Nouveau dirigeant" icon="pi pi-plus" (onClick)="openDialog()" />
            </div>

            <div class="card">
                <p-table [value]="leaderships()" [tableStyle]="{ 'min-width': '40rem' }">
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th>Ville</th>
                            <th>Statut</th>
                            <th>ID</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-item>
                        <tr>
                            <td class="font-medium">{{ item.name }}</td>
                            <td>{{ cityName(item.cityId) }}</td>
                            <td><p-tag [value]="item.status || 'ACTIVE'" severity="success" /></td>
                            <td class="text-xs text-muted-color">{{ item.id }}</td>
                            <td>
                                <p-button icon="pi pi-trash" severity="danger" [text]="true" (onClick)="remove(item.id)" />
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="5" class="text-center text-muted-color py-6">Aucun dirigeant de localité enregistré.</td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Nouveau dirigeant de localité" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 pt-2">
                <div>
                    <label class="block font-medium mb-1">Nom du dirigeant / couple pastoral *</label>
                    <input pInputText [(ngModel)]="form.name" class="w-full" placeholder="Ex: Couple Jean & Marie Dupont" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Ville *</label>
                    <p-select [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" placeholder="Choisir une ville" class="w-full" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.name || !form.cityId" />
            </ng-template>
        </p-dialog>
    `
})
export class PastoralLeadershipsComponent implements OnInit {
    private readonly orgService = inject(OrganizationService);

    leaderships = signal<PastoralLeadership[]>([]);
    cities = signal<City[]>([]);
    dialogVisible = false;
    form = { name: '', cityId: '' };

    ngOnInit(): void {
        this.load();
        this.orgService.listCities().subscribe((data) => {
            this.cities.set(data);
            if (data.length > 0) {
                this.form.cityId = data[0].id;
            }
        });
    }

    load(): void {
        this.orgService.listPastoralLeaderships().subscribe((data) => this.leaderships.set(data));
    }

    cityName(id: string): string {
        return this.cities().find((c) => c.id === id)?.name ?? '-';
    }

    openDialog(): void {
        this.form = { name: '', cityId: this.cities()[0]?.id ?? '' };
        this.dialogVisible = true;
    }

    save(): void {
        this.orgService.createPastoralLeadership(this.form).subscribe(() => {
            this.dialogVisible = false;
            this.load();
        });
    }

    remove(id: string): void {
        this.orgService.deletePastoralLeadership(id).subscribe(() => this.load());
    }
}
