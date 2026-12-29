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
import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/auth/roles';
import { City, Organization, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-organizations',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, CheckboxModule, TagModule],
    template: `
        <div class="grid grid-cols-1 gap-6">
            @if (isAdmin) {
                <div class="card">
                    <div class="flex justify-between items-center mb-4">
                        <h2 class="text-xl font-semibold m-0">Organisations</h2>
                        <p-button label="Nouvelle organisation" icon="pi pi-plus" (onClick)="openNewOrg()" />
                    </div>
                <p-table [value]="organizations()">
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th>Pays</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-org>
                        <tr>
                            <td class="font-medium">{{ org.name }}</td>
                            <td>{{ org.country || '-' }}</td>
                            <td>
                                <div class="flex gap-2">
                                    <p-button icon="pi pi-pencil" size="small" severity="secondary" (onClick)="openEditOrg(org)" />
                                    <p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeOrg(org.id)" />
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td class="text-center py-4 text-muted-color">Aucune organisation.</td></tr>
                    </ng-template>
                </p-table>
            </div>
            }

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
                            <td>
                                <div class="flex gap-2">
                                    <p-button icon="pi pi-pencil" size="small" severity="secondary" (onClick)="openEditCity(city)" />
                                    <p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeCity(city.id)" />
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="3" class="text-center py-4 text-muted-color">Aucune ville enregistrée.</td></tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Organisation" [(visible)]="orgDialogVisible" [modal]="true" [style]="{ width: '26rem' }">
            <div class="flex flex-col gap-3 mt-2">
                <div>
                    <label class="block font-medium mb-1">Nom *</label>
                    <input pInputText [(ngModel)]="orgName" class="w-full" placeholder="Ex: CMCI FRANCE" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Pays *</label>
                    <input pInputText [(ngModel)]="orgCountry" class="w-full" placeholder="Ex: FRANCE" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="orgDialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="saveOrg()" [disabled]="!orgName || !orgCountry" />
            </ng-template>
        </p-dialog>

        <p-dialog header="Ville" [(visible)]="cityDialogVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 mt-2">
                @if (isAdmin) {
                    <div>
                        <label class="block font-medium mb-1">Organisation *</label>
                        <p-select appendTo="body" [options]="organizations()" [(ngModel)]="cityForm.organizationId" optionLabel="name" optionValue="id" placeholder="Choisir une organisation" class="w-full" />
                    </div>
                }
                <div>
                    <label class="block font-medium mb-1">Nom de la ville *</label>
                    <input pInputText [(ngModel)]="cityForm.name" class="w-full" placeholder="Ex: Paris" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Pays *</label>
                    <input pInputText [(ngModel)]="cityForm.country" [disabled]="!isAdmin" class="w-full" placeholder="Ex: France" />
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
    private readonly auth = inject(AuthService);

    readonly isAdmin = this.auth.hasAnyRole([Role.ADMIN]);

    organizations = signal<Organization[]>([]);
    cities = signal<City[]>([]);

    orgDialogVisible = false;
    cityDialogVisible = false;
    editingOrgId: string | null = null;
    editingCityId: string | null = null;
    orgName = '';
    orgCountry = '';
    cityForm = { organizationId: '', name: '', country: '', isPilot: true };

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.orgService.listOrganizations().subscribe((data) => this.organizations.set(data));
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
    }

    openNewOrg(): void {
        this.editingOrgId = null;
        this.orgName = '';
        this.orgCountry = '';
        this.orgDialogVisible = true;
    }

    openEditOrg(org: Organization): void {
        this.editingOrgId = org.id;
        this.orgName = org.name;
        this.orgCountry = org.country ?? '';
        this.orgDialogVisible = true;
    }

    saveOrg(): void {
        const req$ = this.editingOrgId
            ? this.orgService.updateOrganization(this.editingOrgId, this.orgName, this.orgCountry)
            : this.orgService.createOrganization(this.orgName, this.orgCountry);
        req$.subscribe(() => {
            this.orgName = '';
            this.orgCountry = '';
            this.orgDialogVisible = false;
            this.load();
        });
    }

    openNewCity(): void {
        this.editingCityId = null;
        this.cityForm = {
            organizationId: this.organizations()[0]?.id ?? '',
            name: '',
            country: this.isAdmin ? '' : (this.auth.countryId() ?? ''),
            isPilot: true
        };
        this.cityDialogVisible = true;
    }

    openEditCity(city: City): void {
        this.editingCityId = city.id;
        this.cityForm = {
            organizationId: city.organizationId,
            name: city.name,
            country: city.country,
            isPilot: city.isPilot
        };
        this.cityDialogVisible = true;
    }

    saveCity(): void {
        const req$ = this.editingCityId
            ? this.orgService.updateCity(this.editingCityId, this.cityForm)
            : this.orgService.createCity(this.cityForm);
        req$.subscribe(() => {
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
