import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { City, Organization, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-organizations',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, CheckboxModule, TagModule],
    template: `
        <div class="grid grid-cols-1 gap-6">
            <div class="card">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-semibold m-0">Organisations</h2>
                    <p-button label="Nouvelle organisation" icon="pi pi-plus" (onClick)="orgDialogVisible = true" />
                </div>
                <p-table [value]="organizations()">
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-org>
                        <tr>
                            <td class="font-medium">{{ org.name }}</td>
                            <td><p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeOrg(org.id)" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td class="text-center py-4 text-muted-color">Aucune organisation.</td></tr>
                    </ng-template>
                </p-table>
            </div>

            <div class="card">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-semibold m-0">Villes</h2>
                    <p-button label="Nouvelle ville" icon="pi pi-plus" (onClick)="openNewCity()" />
                </div>
                <p-table [value]="cities()">
                    <ng-template #header>
                        <tr>
                            <th>Ville</th>
                            <th>Pays</th>
                            <th>Pilote</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-city>
                        <tr>
                            <td class="font-medium">{{ city.name }}</td>
                            <td>{{ city.country }}</td>
                            <td>
                                <p-tag [value]="city.isPilot ? 'Pilote' : 'Standard'" [severity]="city.isPilot ? 'info' : 'secondary'" />
                            </td>
                            <td><p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeCity(city.id)" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="3" class="text-center py-4 text-muted-color">Aucune ville enregistrée.</td></tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Nouvelle organisation" [(visible)]="orgDialogVisible" [modal]="true" [style]="{ width: '26rem' }">
            <div class="mt-2">
                <label class="block font-medium mb-1">Nom *</label>
                <input pInputText [(ngModel)]="orgName" class="w-full" placeholder="Ex: CMFI" />
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="orgDialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="saveOrg()" [disabled]="!orgName" />
            </ng-template>
        </p-dialog>

        <p-dialog header="Nouvelle ville" [(visible)]="cityDialogVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Organisation *</label>
                    <p-select [options]="organizations()" [(ngModel)]="cityForm.organizationId" optionLabel="name" optionValue="id" placeholder="Choisir une organisation" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Nom de la ville *</label>
                    <input pInputText [(ngModel)]="cityForm.name" class="w-full" placeholder="Ex: Paris" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Pays *</label>
                    <input pInputText [(ngModel)]="cityForm.country" class="w-full" placeholder="Ex: France" />
                </div>
                <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="cityForm.isPilot" [binary]="true" inputId="isPilot" />
                    <label for="isPilot">Ville pilote</label>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="cityDialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="saveCity()" [disabled]="!cityForm.organizationId || !cityForm.name || !cityForm.country" />
            </ng-template>
        </p-dialog>
    `
})
export class OrganizationsComponent implements OnInit {
    private readonly orgService = inject(OrganizationService);

    organizations = signal<Organization[]>([]);
    cities = signal<City[]>([]);

    orgDialogVisible = false;
    cityDialogVisible = false;
    orgName = '';
    cityForm = { organizationId: '', name: '', country: '', isPilot: true };

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.orgService.listOrganizations().subscribe((data) => this.organizations.set(data));
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
    }

    saveOrg(): void {
        this.orgService.createOrganization(this.orgName).subscribe(() => {
            this.orgName = '';
            this.orgDialogVisible = false;
            this.load();
        });
    }

    openNewCity(): void {
        this.cityForm = {
            organizationId: this.organizations()[0]?.id ?? '',
            name: '',
            country: '',
            isPilot: true
        };
        this.cityDialogVisible = true;
    }

    saveCity(): void {
        this.orgService.createCity(this.cityForm).subscribe(() => {
            this.cityDialogVisible = false;
            this.load();
        });
    }

    removeOrg(id: string): void {
        this.orgService.deleteOrganization(id).subscribe(() => this.load());
    }

    removeCity(id: string): void {
        this.orgService.deleteCity(id).subscribe(() => this.load());
    }
}
