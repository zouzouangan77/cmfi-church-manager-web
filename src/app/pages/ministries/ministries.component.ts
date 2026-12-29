import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Member, MemberService } from '../../core/services/member.service';
import { MemberAssignment, Ministry, MinistryService } from '../../core/services/ministry.service';
import { Organization, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-ministries',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="grid grid-cols-1 gap-6">
            <div class="card">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-semibold m-0">Ministères & Commissions</h2>
                    <p-button label="Nouveau ministère" icon="pi pi-plus" (onClick)="openNewMinistry()" />
                </div>
                <p-table [value]="ministries()">
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th>Description</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-ministry>
                        <tr>
                            <td class="font-medium">{{ ministry.name }}</td>
                            <td>{{ ministry.description || '-' }}</td>
                            <td><p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeMinistry(ministry.id)" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="2" class="text-center py-4 text-muted-color">Aucun ministère enregistré.</td></tr>
                    </ng-template>
                </p-table>
            </div>

            <div class="card">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-semibold m-0">Affectations & Fonctions</h2>
                    <p-button label="Nouvelle affectation" icon="pi pi-plus" (onClick)="openNewAssignment()" />
                </div>
                <p-table [value]="assignments()">
                    <ng-template #header>
                        <tr>
                            <th>Membre</th>
                            <th>Fonction</th>
                            <th>Catégorie</th>
                            <th>Périmètre</th>
                            <th>Statut</th>
                            <th>Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-a>
                        <tr>
                            <td class="font-medium">{{ memberName(a.memberId) }}</td>
                            <td>{{ a.functionName }}</td>
                            <td>{{ a.functionCategory }}</td>
                            <td>{{ a.scopeType }}</td>
                            <td>
                                <p-tag [value]="a.status" [severity]="a.status === 'APPROVED' ? 'success' : 'warn'" />
                            </td>
                            <td>
                                <div class="flex gap-2">
                                    @if (a.status === 'PENDING') {
                                        <p-button label="Valider" icon="pi pi-check" size="small" (onClick)="approve(a.id)" />
                                    }
                                    <p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="removeAssignment(a.id)" />
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="6" class="text-center py-4 text-muted-color">Aucune affectation enregistrée.</td></tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Nouveau ministère" [(visible)]="ministryDialogVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Organisation *</label>
                    <p-select appendTo="body" [options]="organizations()" [(ngModel)]="ministryForm.organizationId" optionLabel="name" optionValue="id" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Nom *</label>
                    <input pInputText [(ngModel)]="ministryForm.name" class="w-full" placeholder="Ex: Louange, Protocole..." />
                </div>
                <div>
                    <label class="block font-medium mb-1">Description</label>
                    <input pInputText [(ngModel)]="ministryForm.description" class="w-full" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="ministryDialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="saveMinistry()" [disabled]="!ministryForm.organizationId || !ministryForm.name" />
            </ng-template>
        </p-dialog>

        <p-dialog header="Nouvelle affectation" [(visible)]="assignmentDialogVisible" [modal]="true" [style]="{ width: '30rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Membre *</label>
                    <p-select appendTo="body" [options]="memberOptions()" [(ngModel)]="assignmentForm.memberId" optionLabel="label" optionValue="id" placeholder="Choisir un membre" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Ministère (optionnel)</label>
                    <p-select appendTo="body" [options]="ministries()" [(ngModel)]="assignmentForm.ministryId" optionLabel="name" optionValue="id" placeholder="Aucun" [showClear]="true" class="w-full" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Catégorie *</label>
                        <p-select appendTo="body" [options]="categories" [(ngModel)]="assignmentForm.functionCategory" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Fonction *</label>
                        <input pInputText [(ngModel)]="assignmentForm.functionName" class="w-full" placeholder="Ex: Chantre" />
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Périmètre *</label>
                        <p-select appendTo="body" [options]="scopes" [(ngModel)]="assignmentForm.scopeType" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Date début *</label>
                        <input pInputText [(ngModel)]="assignmentForm.startDate" class="w-full" placeholder="2026-12-26" />
                    </div>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="assignmentDialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="saveAssignment()" [disabled]="!assignmentForm.memberId || !assignmentForm.functionName" />
            </ng-template>
        </p-dialog>
    `
})
export class MinistriesComponent implements OnInit {
    private readonly ministryService = inject(MinistryService);
    private readonly memberService = inject(MemberService);
    private readonly orgService = inject(OrganizationService);

    ministries = signal<Ministry[]>([]);
    assignments = signal<MemberAssignment[]>([]);
    members = signal<Member[]>([]);
    organizations = signal<Organization[]>([]);

    ministryDialogVisible = false;
    assignmentDialogVisible = false;

    categories = ['GOVERNANCE', 'MINISTRY', 'OPERATIONAL'];
    scopes = ['ORGANIZATION', 'CITY', 'ASSEMBLY', 'MINISTRY', 'EVENT'];

    ministryForm = { organizationId: '', name: '', description: '' };
    assignmentForm = {
        memberId: '',
        ministryId: '',
        functionCategory: 'MINISTRY',
        functionName: '',
        scopeType: 'MINISTRY',
        scopeId: '',
        startDate: new Date().toISOString().slice(0, 10)
    };

    ngOnInit(): void {
        this.load();
        this.memberService.listMembers().subscribe((d) => this.members.set(d));
        this.orgService.listOrganizations().subscribe((d) => this.organizations.set(d));
    }

    load(): void {
        this.ministryService.listMinistries().subscribe((d) => this.ministries.set(d));
        this.ministryService.listAssignments().subscribe((d) => this.assignments.set(d));
    }

    memberOptions() {
        return this.members().map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName}` }));
    }

    memberName(id: string): string {
        const m = this.members().find((x) => x.id === id);
        return m ? `${m.firstName} ${m.lastName}` : '-';
    }

    openNewMinistry(): void {
        this.ministryForm = { organizationId: this.organizations()[0]?.id ?? '', name: '', description: '' };
        this.ministryDialogVisible = true;
    }

    saveMinistry(): void {
        this.ministryService.createMinistry(this.ministryForm).subscribe(() => {
            this.ministryDialogVisible = false;
            this.load();
        });
    }

    openNewAssignment(): void {
        this.assignmentForm = {
            memberId: '',
            ministryId: '',
            functionCategory: 'MINISTRY',
            functionName: '',
            scopeType: 'MINISTRY',
            scopeId: this.organizations()[0]?.id ?? '00000000-0000-0000-0000-000000000000',
            startDate: new Date().toISOString().slice(0, 10)
        };
        this.assignmentDialogVisible = true;
    }

    saveAssignment(): void {
        const scopeId = this.assignmentForm.ministryId || this.organizations()[0]?.id || '00000000-0000-0000-0000-000000000000';
        this.ministryService.createAssignment({ ...this.assignmentForm, scopeId }).subscribe(() => {
            this.assignmentDialogVisible = false;
            this.load();
        });
    }

    approve(id: string): void {
        this.ministryService.approveAssignment(id).subscribe(() => this.load());
    }

    removeMinistry(id: string): void {
        this.ministryService.deleteMinistry(id).subscribe(() => this.load());
    }

    removeAssignment(id: string): void {
        this.ministryService.deleteAssignment(id).subscribe(() => this.load());
    }
}
