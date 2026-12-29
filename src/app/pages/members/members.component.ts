import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ROUTE_ROLES, Role } from '../../core/auth/roles';
import { City, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { CreateMemberRequest, Member, MemberService } from '../../core/services/member.service';
import { MemberAssignment, MinistryService } from '../../core/services/ministry.service';

@Component({
    selector: 'app-members',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, TableModule, ButtonModule, DialogModule, InputTextModule, TextareaModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Registre des membres</h1>
                    <p class="text-muted-color mt-1 mb-0">
                        {{ members().length }} personnes répertoriées dans {{ assemblies().length }} assemblées · Suivi individuel et discipulat
                    </p>
                </div>
                @if (canManageMembers) {
                    <div class="flex gap-2">
                        <p-button label="Import en masse" icon="pi pi-upload" severity="secondary" (onClick)="openBulkImport()" />
                        <p-button label="Ajouter un membre" icon="pi pi-user-plus" routerLink="/members/new" />
                    </div>
                }
            </div>

            <!-- Barre de recherche et filtres -->
            <div class="card !p-4 flex flex-col gap-3">
                <div class="flex flex-wrap items-center gap-3">
                    <input
                        pInputText
                        [(ngModel)]="searchQuery"
                        (ngModelChange)="onFilterChange()"
                        placeholder="Rechercher un nom ou un prénom..."
                        class="w-full md:w-80"
                    />
                    <p-select appendTo="body" [options]="assemblyFilterOptions()"
                        [(ngModel)]="selectedAssemblyFilter"
                        (ngModelChange)="onFilterChange()"
                        optionLabel="label"
                        optionValue="id"
                        class="w-full md:w-56"
                    />
                    @if (isMissionary) {
                        <p-select appendTo="body" [options]="cityFilterOptions()"
                            [(ngModel)]="selectedCityFilter"
                            (ngModelChange)="onFilterChange()"
                            optionLabel="label"
                            optionValue="id"
                            class="w-full md:w-48"
                        />
                        <p-select appendTo="body" [options]="leadershipFilterOptions()"
                            [(ngModel)]="selectedLeadershipFilter"
                            (ngModelChange)="onFilterChange()"
                            optionLabel="label"
                            optionValue="id"
                            class="w-full md:w-56"
                        />
                    }
                </div>
                <div class="flex flex-wrap gap-2">
                    <p-button [label]="'Tous (' + members().length + ')'" size="small" [severity]="statusFilter() === 'ALL' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('ALL')" />
                    <p-button [label]="'Responsables (' + countByStatus('LEADER') + ')'" size="small" [severity]="statusFilter() === 'LEADER' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('LEADER')" />
                    <p-button [label]="'Membres (' + countByStatus('MEMBER') + ')'" size="small" [severity]="statusFilter() === 'MEMBER' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('MEMBER')" />
                    <p-button [label]="'Intégrés (' + countByStatus('INTEGRATED') + ')'" size="small" [severity]="statusFilter() === 'INTEGRATED' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('INTEGRATED')" />
                    <p-button [label]="'Nouveaux contacts (' + countByStatus('NEW_CONTACT') + ')'" size="small" [severity]="statusFilter() === 'NEW_CONTACT' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('NEW_CONTACT')" />
                    <p-button [label]="'Rétrogrades (' + countByStatus('BACKSLIDDEN') + ')'" size="small" [severity]="statusFilter() === 'BACKSLIDDEN' ? 'primary' : 'secondary'" (onClick)="setStatusFilter('BACKSLIDDEN')" />
                </div>
            </div>

            <!-- Vue Master-Detail -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Liste gauche -->
                <div class="lg:col-span-6 card !p-0 overflow-hidden">
                    <p-table
                        [value]="pagedMembers()"
                        [lazy]="true"
                        [loading]="loading()"
                        [paginator]="true"
                        [rows]="pageSize"
                        [totalRecords]="totalRecords()"
                        (onLazyLoad)="onLazyLoad($event)"
                    >
                        <ng-template #header>
                            <tr>
                                <th>Membre</th>
                                <th>Statut</th>
                                <th>Faiseur de disciples</th>
                            </tr>
                        </ng-template>
                        <ng-template #body let-m>
                            <tr
                                (click)="selectMember(m)"
                                class="cursor-pointer transition-colors"
                                [class.bg-primary-50]="selectedMember()?.id === m.id"
                            >
                                <td>
                                    <div class="font-medium">{{ m.firstName }} {{ m.lastName }}</div>
                                    <div class="text-xs text-muted-color">{{ assemblyName(m.currentAssemblyId) }}</div>
                                </td>
                                <td>
                                    <p-tag [value]="m.ecclesiasticalStatus" [severity]="statusSeverity(m.ecclesiasticalStatus)" />
                                </td>
                                <td class="text-sm">{{ memberName(m.currentDisciplerId) }}</td>
                            </tr>
                        </ng-template>
                        <ng-template #emptymessage>
                            <tr>
                                <td colspan="3" class="text-center py-6 text-muted-color">Aucun membre trouvé.</td>
                            </tr>
                        </ng-template>
                    </p-table>
                </div>

                <!-- Fiche détaillée droite -->
                <div class="lg:col-span-6">
                    @if (selectedMember(); as current) {
                        <div class="card flex flex-col gap-5">
                            <!-- En-tête fiche -->
                            <div class="flex flex-wrap justify-between items-start gap-3">
                                <div class="flex items-center gap-3">
                                    <div class="w-12 h-12 rounded-full bg-primary text-primary-contrast flex items-center justify-center font-bold text-lg">
                                        {{ initials(current) }}
                                    </div>
                                    <div>
                                        <div class="flex items-center gap-2">
                                            <h2 class="text-xl font-semibold m-0">{{ current.firstName }} {{ current.lastName }}</h2>
                                            <p-tag [value]="current.ecclesiasticalStatus" [severity]="statusSeverity(current.ecclesiasticalStatus)" />
                                        </div>
                                        <div class="text-sm text-muted-color mt-1">
                                            {{ assemblyName(current.currentAssemblyId) }}
                                        </div>
                                    </div>
                                </div>
                                @if (canManageMembers) {
                                    <div class="flex gap-2">
                                        <p-button label="Modifier" icon="pi pi-pencil" size="small" severity="secondary" [routerLink]="['/members', current.id, 'edit']" />
                                        <p-button label="Passation" icon="pi pi-arrow-right-arrow-left" size="small" severity="secondary" (onClick)="openHandover(current)" />
                                        <p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="remove(current.id)" />
                                    </div>
                                }
                            </div>

                            <!-- Infos -->
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Faiseur de disciples</div>
                                    <div class="font-medium">{{ memberName(current.currentDisciplerId) }}</div>
                                </div>
                                <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Assemblée active</div>
                                    <div class="font-medium">{{ assemblyName(current.currentAssemblyId) }}</div>
                                </div>
                                <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Téléphone</div>
                                    <div class="font-medium">{{ current.phone || 'Non renseigné' }}</div>
                                </div>
                                <div class="p-3 rounded-lg bg-surface-100 dark:bg-surface-800">
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Lieu d'habitation</div>
                                    <div class="font-medium">{{ current.address || 'Non renseigné' }}</div>
                                </div>
                            </div>

                            <!-- Onglets -->
                            <div class="flex flex-wrap gap-2 border-b border-surface-200 dark:border-surface-700 pb-3">
                                <p-button label="Responsabilités" size="small" [severity]="activeTab() === 'responsibilities' ? 'primary' : 'secondary'" (onClick)="activeTab.set('responsibilities')" />
                                <p-button label="Participation" size="small" [severity]="activeTab() === 'participation' ? 'primary' : 'secondary'" (onClick)="activeTab.set('participation')" />
                                <p-button label="Historique & transferts" size="small" [severity]="activeTab() === 'history' ? 'primary' : 'secondary'" (onClick)="activeTab.set('history')" />
                            </div>

                            @if (activeTab() === 'responsibilities') {
                                <div class="flex flex-col gap-2">
                                    @for (a of selectedAssignments(); track a.id) {
                                        <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700 flex justify-between items-center">
                                            <div>
                                                <div class="font-medium">{{ a.functionName }} — {{ a.functionCategory }}</div>
                                                <div class="text-xs text-muted-color">Périmètre : {{ a.scopeType }} · Depuis le {{ a.startDate }}</div>
                                            </div>
                                            <p-tag [value]="a.status" [severity]="a.status === 'APPROVED' ? 'success' : 'warn'" />
                                        </div>
                                    } @empty {
                                        <div class="text-center py-4 text-muted-color">Aucune responsabilité enregistrée.</div>
                                    }
                                </div>
                            } @else {
                                <div class="text-center py-6 text-muted-color">
                                    Disponible prochainement dans le MVP 2.
                                </div>
                            }
                        </div>
                    } @else {
                        <div class="card text-center py-12 text-muted-color">
                            Sélectionne un membre à gauche pour afficher sa fiche détaillée.
                        </div>
                    }
                </div>
            </div>
        </div>

        <!-- Modale Nouveau / Modifier -->
        <p-dialog [header]="editingId ? 'Modifier le membre' : 'Nouveau membre'" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '32rem' }">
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
                    <p-select appendTo="body" [options]="assemblies()" [(ngModel)]="form.currentAssemblyId" optionLabel="name" optionValue="id" placeholder="Choisir une assemblée" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Faiseur de disciples (optionnel)</label>
                    <p-select appendTo="body" [options]="memberOptions()" [(ngModel)]="form.currentDisciplerId" optionLabel="label" optionValue="id" placeholder="Aucun" [showClear]="true" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Statut</label>
                    <p-select appendTo="body" [options]="statuses" [(ngModel)]="form.ecclesiasticalStatus" class="w-full" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.firstName || !form.lastName || !form.currentAssemblyId" />
            </ng-template>
        </p-dialog>

        <!-- Modale Passation -->
        <p-dialog header="Passation de disciple" [(visible)]="handoverVisible" [modal]="true" [style]="{ width: '28rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Nouveau faiseur de disciples *</label>
                    <p-select appendTo="body" [options]="handoverOptions()" [(ngModel)]="handoverForm.newDisciplerId" optionLabel="label" optionValue="id" placeholder="Choisir un membre" class="w-full" />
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

        <!-- Modale Import en masse -->
        <p-dialog header="Import en masse (un nom par ligne)" [(visible)]="bulkVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Assemblée de maison *</label>
                    <p-select appendTo="body" [options]="assemblies()" [(ngModel)]="bulkForm.assemblyId" optionLabel="name" optionValue="id" placeholder="Choisir une assemblée" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Statut *</label>
                    <p-select appendTo="body" [options]="statuses" [(ngModel)]="bulkForm.status" class="w-full" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Liste des noms (Prénom NOM, un par ligne) *</label>
                    <textarea pTextarea [(ngModel)]="bulkForm.rawLines" rows="8" class="w-full" placeholder="Pricilla NLEND&#10;Aldrick ATOME"></textarea>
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
    private readonly ministryService = inject(MinistryService);
    private readonly orgService = inject(OrganizationService);
    private readonly authService = inject(AuthService);
    private readonly route = inject(ActivatedRoute);

    readonly canManageMembers = this.authService.hasAnyRole(ROUTE_ROLES['members/new']);
    readonly isMissionary = this.authService.hasAnyRole([Role.MISSIONARY]);

    cities = signal<City[]>([]);
    leaderships = signal<PastoralLeadership[]>([]);
    selectedCityFilter = 'ALL';
    selectedLeadershipFilter = 'ALL';

    cityFilterOptions = computed(() => [
        { id: 'ALL', label: `Toutes les villes (${this.cities().length})` },
        ...this.cities().map((c) => ({ id: c.id, label: c.name }))
    ]);

    leadershipFilterOptions = computed(() => [
        { id: 'ALL', label: `Tous les dirigeants (${this.leaderships().length})` },
        ...this.leaderships().map((l) => ({ id: l.id, label: l.roleLabel }))
    ]);

    members = signal<Member[]>([]);
    pagedMembers = signal<Member[]>([]);
    totalRecords = signal(0);
    pageSize = 10;
    currentPage = 0;
    assemblies = signal<HouseAssembly[]>([]);
    assignments = signal<MemberAssignment[]>([]);
    selectedMember = signal<Member | null>(null);
    loading = signal(false);

    searchQuery = '';
    search = signal('');
    selectedAssemblyFilter = 'ALL';
    assemblyFilter = signal('ALL');
    statusFilter = signal('ALL');
    activeTab = signal<'responsibilities' | 'participation' | 'history'>('responsibilities');

    dialogVisible = false;
    handoverVisible = false;
    bulkVisible = false;
    editingId: string | null = null;
    statuses = ['NEW_CONTACT', 'INTEGRATED', 'MEMBER', 'LEADER', 'BACKSLIDDEN', 'FORMER_MEMBER'];

    form: CreateMemberRequest = { firstName: '', lastName: '', currentAssemblyId: '', ecclesiasticalStatus: 'NEW_CONTACT' };
    handoverForm = { memberId: '', newDisciplerId: '', reason: '' };
    bulkForm = { assemblyId: '', status: 'MEMBER', rawLines: '' };

    assemblyFilterOptions = computed(() => [
        { id: 'ALL', label: `Toutes les assemblées (${this.assemblies().length})` },
        ...this.assemblies().map((a) => ({ id: a.id, label: a.name }))
    ]);

    filteredMembers = computed(() => {
        const q = this.search().toLowerCase().trim();
        const status = this.statusFilter();
        const asm = this.assemblyFilter();
        return this.members().filter((m) => {
            const matchesStatus = status === 'ALL' || m.ecclesiasticalStatus === status;
            const matchesAsm = asm === 'ALL' || m.currentAssemblyId === asm;
            const fullName = `${m.firstName} ${m.lastName}`.toLowerCase();
            const asmName = this.assemblyName(m.currentAssemblyId).toLowerCase();
            const matchesQuery = !q || fullName.includes(q) || asmName.includes(q);
            return matchesStatus && matchesAsm && matchesQuery;
        });
    });

    selectedAssignments = computed(() => {
        const current = this.selectedMember();
        if (!current) return [];
        return this.assignments().filter((a) => a.memberId === current.id);
    });

    ngOnInit(): void {
        const asmParam = this.route.snapshot.queryParamMap.get('assemblyId');
        if (asmParam) {
            this.selectedAssemblyFilter = asmParam;
        }
        this.load();
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.assemblyService.listAssemblies(leadershipId).subscribe((data) => this.assemblies.set(data));
        this.ministryService.listAssignments().subscribe((data) => this.assignments.set(data));
        if (this.isMissionary) {
            this.orgService.listCities().subscribe((d) => this.cities.set(d));
            this.orgService.listPastoralLeaderships().subscribe((d) => this.leaderships.set(d));
        }
    }

    load(): void {
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.memberService.listMembers(leadershipId).subscribe({
            next: (data) => this.members.set(data)
        });
        this.loadPage();
    }

    loadPage(): void {
        this.loading.set(true);
        const leadershipId = this.isMissionary
            ? this.selectedLeadershipFilter
            : (this.authService.pastoralLeadershipId() ?? undefined);
        this.memberService
            .searchMembers({
                pastoralLeadershipId: leadershipId,
                assemblyId: this.selectedAssemblyFilter,
                cityId: this.selectedCityFilter,
                q: this.searchQuery,
                status: this.statusFilter(),
                page: this.currentPage,
                size: this.pageSize
            })
            .subscribe({
                next: (res) => {
                    this.pagedMembers.set(res.items);
                    this.totalRecords.set(res.total);
                    if (res.items.length > 0 && (!this.selectedMember() || !res.items.some((m) => m.id === this.selectedMember()?.id))) {
                        this.selectedMember.set(res.items[0]);
                    } else if (res.items.length === 0) {
                        this.selectedMember.set(null);
                    }
                    this.loading.set(false);
                },
                error: () => this.loading.set(false)
            });
    }

    onLazyLoad(event: TableLazyLoadEvent): void {
        const rows = event.rows || this.pageSize;
        const first = event.first || 0;
        this.pageSize = rows;
        this.currentPage = Math.floor(first / rows);
        this.loadPage();
    }

    onFilterChange(): void {
        this.currentPage = 0;
        this.loadPage();
    }

    setStatusFilter(status: string): void {
        this.statusFilter.set(status);
        this.currentPage = 0;
        this.loadPage();
    }

    selectMember(member: Member): void {
        this.selectedMember.set(member);
    }

    countByStatus(status: string): number {
        return this.members().filter((m) => m.ecclesiasticalStatus === status).length;
    }

    statusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        switch (status) {
            case 'LEADER': return 'success';
            case 'MEMBER': return 'info';
            case 'NEW_CONTACT': return 'warn';
            case 'BACKSLIDDEN': return 'danger';
            default: return 'secondary';
        }
    }

    initials(m: Member): string {
        return `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`.toUpperCase();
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
        req$.subscribe((saved) => {
            this.dialogVisible = false;
            this.selectedMember.set(saved);
            this.load();
        });
    }

    remove(id: string): void {
        this.memberService.deleteMember(id).subscribe(() => {
            this.selectedMember.set(null);
            this.load();
        });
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
