import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AssemblyService, CreateHouseAssemblyRequest, HouseAssembly } from '../../core/services/assembly.service';
import { City, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-assemblies',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="card">
            <div class="flex justify-between items-center mb-4">
                <h2 class="text-xl font-semibold m-0">Assemblées de maison</h2>
                <p-button label="Nouvelle assemblée" icon="pi pi-plus" (onClick)="openNew()" />
            </div>

            <p-table [value]="assemblies()" [loading]="loading()" [tableStyle]="{ 'min-width': '50rem' }">
                <ng-template #header>
                    <tr>
                        <th>Nom</th>
                        <th>Quartier</th>
                        <th>Lieu de réunion</th>
                        <th>Jour / Heure</th>
                        <th>Statut</th>
                    </tr>
                </ng-template>
                <ng-template #body let-assembly>
                    <tr>
                        <td class="font-medium">{{ assembly.name }}</td>
                        <td>{{ assembly.neighborhood || '-' }}</td>
                        <td>{{ assembly.meetingPlace || '-' }}</td>
                        <td>{{ assembly.usualDay || '-' }} {{ assembly.usualTime || '' }}</td>
                        <td>
                            <p-tag [value]="assembly.status" [severity]="assembly.status === 'ACTIVE' ? 'success' : 'warn'" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="5" class="text-center py-6 text-muted-color">Aucune assemblée enregistrée.</td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <p-dialog header="Nouvelle assemblée de maison" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Nom *</label>
                    <input pInputText [(ngModel)]="form.name" class="w-full" placeholder="Ex: Assemblée Centre" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Ville *</label>
                    <p-select [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" placeholder="Choisir une ville" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Quartier</label>
                    <input pInputText [(ngModel)]="form.neighborhood" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Lieu habituel</label>
                    <input pInputText [(ngModel)]="form.meetingPlace" class="w-full" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Jour habituel</label>
                        <input pInputText [(ngModel)]="form.usualDay" class="w-full" placeholder="SUNDAY" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Heure</label>
                        <input pInputText [(ngModel)]="form.usualTime" class="w-full" placeholder="10:00" />
                    </div>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.name || !form.cityId" />
            </ng-template>
        </p-dialog>
    `
})
export class AssembliesComponent implements OnInit {
    private readonly assemblyService = inject(AssemblyService);
    private readonly orgService = inject(OrganizationService);

    assemblies = signal<HouseAssembly[]>([]);
    cities = signal<City[]>([]);
    loading = signal(false);
    dialogVisible = false;

    form: CreateHouseAssemblyRequest = { cityId: '', name: '' };

    ngOnInit(): void {
        this.load();
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
    }

    load(): void {
        this.loading.set(true);
        this.assemblyService.listAssemblies().subscribe({
            next: (data) => {
                this.assemblies.set(data);
                this.loading.set(false);
            },
            error: () => this.loading.set(false)
        });
    }

    openNew(): void {
        this.form = { cityId: '', name: '', usualDay: 'SUNDAY', usualTime: '10:00' };
        this.dialogVisible = true;
    }

    save(): void {
        this.assemblyService.createAssembly(this.form).subscribe({
            next: () => {
                this.dialogVisible = false;
                this.load();
            }
        });
    }
}
