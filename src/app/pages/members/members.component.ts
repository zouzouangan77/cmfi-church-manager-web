import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { forkJoin } from 'rxjs';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { CreateMemberRequest, Member, MemberService } from '../../core/services/member.service';

@Component({
    selector: 'app-members',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, DialogModule, InputTextModule, TextareaModule, SelectModule, TagModule],
    template: `
        <div class="card">
            <div class="flex justify-between items-center mb-4">
                <h2 class="text-xl font-semibold m-0">Membres & Discipulat</h2>
                <div class="flex gap-2">
                    <p-button label="Import en masse" icon="pi pi-upload" severity="secondary" (onClick)="openBulkImport()" />
                    <p-button label="Nouveau membre" icon="pi pi-plus" (onClick)="openNew()" />
                </div>
            </div>

            <p-table [value]="members()" [loading]="loading()" [tableStyle]="{ 'min-width': '50rem' }">
                <ng-template #header>
                    <tr>
                        <th>Nom complet</th>
                        <th>Assemblée</th>
                        <th>Faiseur de disciples</th>
                        <th>Statut</th>
                        <th>Actions</th>
                    </tr>
                </ng-template>
                <ng-template #body let-member>
                    <tr>
                        <td class="font-medium">{{ member.firstName }} {{ member.lastName }}</td>
                        <td>{{ assemblyName(member.currentAssemblyId) }}</td>
                        <td>{{ memberName(member.currentDisciplerId) }}</td>
                        <td>
                            <p-tag [value]="member.ecclesiasticalStatus" severity="info" />
                        </td>
                        <td>
                            <div class="flex gap-2">
                                <p-button icon="pi pi-pencil" size="small" severity="secondary" (onClick)="openEdit(member)" />
                                <p-button label="Passation" icon="pi pi-arrow-right-arrow-left" size="small" severity="secondary" (onClick)="openHandover(member)" />
                                <p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="remove(member.id)" />
                            </div>
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="5" class="text-center py-6 text-muted-color">Aucun membre enregistré.</td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <p-dialog header="Nouveau membre" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Prénom *</label>
                        <input pInputText [(ngModel)]="form.firstName" class="w-full" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Nom *</label>
                        <input pInputText [(ngModel)]="form.lastName" class="w-full" />
                    </div>
                </div>
                <div>
                    <label class="block font-medium mb-1">Assemblée de maison *</label>
                    <p-select [options]="assemblies()" [(ngModel)]="form.currentAssemblyId" optionLabel="name" optionValue="id" placeholder="Choisir une assemblée" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Faiseur de disciples (optionnel)</label>
                    <p-select [options]="memberOptions()" [(ngModel)]="form.currentDisciplerId" optionLabel="label" optionValue="id" placeholder="Aucun" [showClear]="true" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Statut</label>
                    <p-select [options]="statuses" [(ngModel)]="form.ecclesiasticalStatus" class="w-full" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.firstName || !form.lastName || !form.currentAssemblyId" />
            </ng-template>
        </p-dialog>

        <p-dialog header="Passation de disciple" [(visible)]="handoverVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Nouveau faiseur de disciples *</label>
                    <p-select [options]="handoverOptions()" [(ngModel)]="handoverForm.newDisciplerId" optionLabel="label" optionValue="id" placeholder="Choisir un membre" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Motif (optionnel)</label>
                    <input pInputText [(ngModel)]="handoverForm.reason" class="w-full" placeholder="Ex: Transfert, disponibilité..." />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="handoverVisible = false" />
                <p-button label="Valider la passation" icon="pi pi-check" (onClick)="saveHandover()" [disabled]="!handoverForm.newDisciplerId" />
            </ng-template>
        </p-dialog>

        <p-dialog header="Import en masse (un nom par ligne)" [(visible)]="bulkVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Assemblée de maison *</label>
                    <p-select [options]="assemblies()" [(ngModel)]="bulkForm.assemblyId" optionLabel="name" optionValue="id" placeholder="Choisir une assemblée" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Statut *</label>
                    <p-select [options]="statuses" [(ngModel)]="bulkForm.status" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Liste des noms (Prénom NOM, un par ligne) *</label>
                    <textarea pTextarea [(ngModel)]="bulkForm.rawLines" rows="8" class="w-full" placeholder="Pricilla NLEND&#10;Aldrick ATOME&#10;..."></textarea>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="bulkVisible = false" />
                <p-button label="Importer" icon="pi pi-check" (onClick)="saveBulk()" [disabled]="!bulkForm.assemblyId || !bulkForm.rawLines.trim()" />
            </ng-template>
        </p-dialog>
    `
})
export class MembersComponent implements OnInit {
    private readonly memberService = inject(MemberService);
    private readonly assemblyService = inject(AssemblyService);

    members = signal<Member[]>([]);
    assemblies = signal<HouseAssembly[]>([]);
    loading = signal(false);

    dialogVisible = false;
    handoverVisible = false;
    bulkVisible = false;
    editingId: string | null = null;
    statuses = ['NEW_CONTACT', 'INTEGRATED', 'MEMBER', 'LEADER', 'FORMER_MEMBER'];

    form: CreateMemberRequest = { firstName: '', lastName: '', currentAssemblyId: '', ecclesiasticalStatus: 'NEW_CONTACT' };
    handoverForm = { memberId: '', newDisciplerId: '', reason: '' };
    bulkForm = { assemblyId: '', status: 'MEMBER', rawLines: '' };

    ngOnInit(): void {
        this.load();
        this.assemblyService.listAssemblies().subscribe((data) => this.assemblies.set(data));
    }

    load(): void {
        this.loading.set(true);
        this.memberService.listMembers().subscribe({
            next: (data) => {
                this.members.set(data);
                this.loading.set(false);
            },
            error: () => this.loading.set(false)
        });
    }

    memberOptions() {
        return this.members().map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName}` }));
    }

    handoverOptions() {
        return this.members()
            .filter((m) => m.id !== this.handoverForm.memberId)
            .map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName}` }));
    }

    assemblyName(id?: string): string {
        return this.assemblies().find((a) => a.id === id)?.name ?? '-';
    }

    memberName(id?: string): string {
        if (!id) return '-';
        const m = this.members().find((x) => x.id === id);
        return m ? `${m.firstName} ${m.lastName}` : '-';
    }

    openNew(): void {
        this.editingId = null;
        this.form = {
            firstName: '',
            lastName: '',
            currentAssemblyId: this.assemblies()[0]?.id ?? '',
            ecclesiasticalStatus: 'NEW_CONTACT'
        };
        this.dialogVisible = true;
    }

    openEdit(member: Member): void {
        this.editingId = member.id;
        this.form = {
            firstName: member.firstName,
            lastName: member.lastName,
            currentAssemblyId: member.currentAssemblyId,
            currentDisciplerId: member.currentDisciplerId,
            ecclesiasticalStatus: member.ecclesiasticalStatus
        };
        this.dialogVisible = true;
    }

    save(): void {
        const req$ = this.editingId
            ? this.memberService.updateMember(this.editingId, this.form)
            : this.memberService.createMember(this.form);
        req$.subscribe(() => {
            this.dialogVisible = false;
            this.load();
        });
    }

    remove(id: string): void {
        this.memberService.deleteMember(id).subscribe(() => this.load());
    }

    openHandover(member: Member): void {
        this.handoverForm = { memberId: member.id, newDisciplerId: '', reason: '' };
        this.handoverVisible = true;
    }

    saveHandover(): void {
        this.memberService
            .handoverDisciple(this.handoverForm.memberId, this.handoverForm.newDisciplerId, this.handoverForm.reason)
            .subscribe(() => {
                this.handoverVisible = false;
                this.load();
            });
    }

    openBulkImport(): void {
        this.bulkForm = { assemblyId: this.assemblies()[0]?.id ?? '', status: 'MEMBER', rawLines: '' };
        this.bulkVisible = true;
    }

    saveBulk(): void {
        const requests = this.bulkForm.rawLines
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => l.length > 0)
            .map((line) => {
                const parts = line.split(/\s+/);
                const lastName = parts.length > 1 ? parts.pop()! : '-';
                const firstName = parts.join(' ');
                return this.memberService.createMember({
                    firstName,
                    lastName,
                    currentAssemblyId: this.bulkForm.assemblyId,
                    ecclesiasticalStatus: this.bulkForm.status
                });
            });
        if (requests.length === 0) return;
        forkJoin(requests).subscribe(() => {
            this.bulkVisible = false;
            this.load();
        });
    }
}
