import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS, Role } from '../../core/auth/roles';
import { AssemblyService, HouseAssembly } from '../../core/services/assembly.service';
import { Ministry, MinistryService } from '../../core/services/ministry.service';
import { City, Organization, OrganizationService, PastoralLeadership } from '../../core/services/organization.service';
import { CreateUserAccessRequest, UserAccess, UserAccessService } from '../../core/services/user-access.service';

@Component({
    selector: 'app-user-access',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        CheckboxModule,
        DialogModule,
        InputTextModule,
        MultiSelectModule,
        SelectModule,
        TableModule,
        TagModule
    ],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Gestion des accès</h1>
                    <p class="text-muted-color mt-1 mb-0">Créer des comptes pour les responsables et serviteurs avec leur rôle et leur périmètre</p>
                </div>
                <p-button label="Nouveau compte" icon="pi pi-user-plus" (onClick)="openDialog()" />
            </div>

            <div class="card flex flex-col gap-3">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <input
                        pInputText
                        [(ngModel)]="searchQuery"
                        (ngModelChange)="onSearchChange()"
                        placeholder="Rechercher par nom, prénom ou email..."
                        class="w-full md:w-80"
                    />
                    <span class="text-sm text-muted-color">{{ totalRecords() }} compte(s)</span>
                </div>
                <p-table
                    [value]="users()"
                    [lazy]="true"
                    [paginator]="true"
                    [rows]="pageSize"
                    [totalRecords]="totalRecords()"
                    [loading]="loading()"
                    (onLazyLoad)="onLazyLoad($event)"
                    [tableStyle]="{ 'min-width': '50rem' }"
                >
                    <ng-template #header>
                        <tr>
                            <th>Nom</th>
                            <th>Email / Identifiant</th>
                            <th>Rôles</th>
                            <th>Périmètre</th>
                            <th style="width: 9rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-u>
                        <tr>
                            <td class="font-medium">{{ u.firstName }} {{ u.lastName }}</td>
                            <td>{{ u.email || u.username }}</td>
                            <td>
                                <div class="flex flex-wrap gap-1">
                                    @for (r of u.roles; track r) {
                                        <p-tag [value]="roleLabel(r)" severity="info" />
                                    }
                                </div>
                            </td>
                            <td class="text-sm text-muted-color">{{ scopeSummary(u) }}</td>
                            <td>
                                <div class="flex gap-1">
                                    @if (canEdit(u)) {
                                        <p-button icon="pi pi-pencil" severity="secondary" [text]="true" (onClick)="openEditDialog(u)" />
                                        <p-button icon="pi pi-key" severity="warn" [text]="true" (onClick)="openPasswordDialog(u)" />
                                    }
                                    @if (canDelete(u)) {
                                        <p-button icon="pi pi-trash" severity="danger" [text]="true" (onClick)="remove(u.id)" />
                                    }
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="5" class="text-center text-muted-color py-6">Aucun compte trouvé dans ce périmètre.</td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog [header]="editingUserId ? 'Modifier le compte' : 'Nouveau compte utilisateur'" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '34rem' }">
            <div class="flex flex-col gap-3 pt-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                        <label class="block font-medium mb-1">Prénom *</label>
                        <input pInputText [(ngModel)]="form.firstName" class="w-full" placeholder="Ex: Marc" />
                    </div>
                    <div>
                        <label class="block font-medium mb-1">Nom *</label>
                        <input pInputText [(ngModel)]="form.lastName" class="w-full" placeholder="Ex: Dubois" />
                    </div>
                </div>

                <div>
                    <label class="block font-medium mb-1">Email (identifiant de connexion) *</label>
                    <input pInputText type="email" [(ngModel)]="form.email" [disabled]="!!editingUserId" class="w-full" placeholder="Ex: marc.dubois@church.local" />
                </div>

                @if (!editingUserId) {
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                        <div>
                            <label class="block font-medium mb-1">Mot de passe initial *</label>
                            <input pInputText type="password" [(ngModel)]="form.password" class="w-full" />
                        </div>
                        <div class="flex items-center gap-2 pb-2">
                            <p-checkbox [(ngModel)]="form.temporaryPassword" [binary]="true" inputId="tempPwd" />
                            <label for="tempPwd" class="text-sm cursor-pointer">À changer à la 1re connexion</label>
                        </div>
                    </div>
                }

                @if (!isEditingSelfMissionary()) {
                    <div>
                        <label class="block font-medium mb-1">Rôle(s) *</label>
                        <p-multiselect
                            [options]="availableRoles()"
                            [(ngModel)]="form.roles"
                            optionLabel="label"
                            optionValue="value"
                            appendTo="body"
                            placeholder="Choisir un ou plusieurs rôles"
                            class="w-full"
                        />
                    </div>
                }

                @if (isAdminOrMissionary && isMissionarySelected() && !isEditingSelfMissionary()) {
                    <div>
                        <label class="block font-medium mb-1">Organisation supervisée *</label>
                        <p-select
                            [options]="organizations()"
                            [(ngModel)]="form.organizationId"
                            (ngModelChange)="onOrganizationSelect($event)"
                            optionLabel="name"
                            optionValue="id"
                            appendTo="body"
                            placeholder="Choisir une organisation (ex: CMCI FRANCE)"
                            class="w-full"
                        />
                    </div>
                    @if (!form.countryId) {
                        <div>
                            <label class="block font-medium mb-1">Pays supervisé *</label>
                            <p-select
                                [options]="countryOptions()"
                                [(ngModel)]="form.countryId"
                                optionLabel="label"
                                optionValue="value"
                                [editable]="true"
                                appendTo="body"
                                placeholder="Choisir ou saisir un pays (ex: FRANCE)"
                                class="w-full"
                            />
                        </div>
                    }
                }

                @if (isAdminOrMissionary && isPastorSelected()) {
                    <div>
                        <label class="block font-medium mb-1">Ville de la localité *</label>
                        <p-select
                            [options]="cities()"
                            [(ngModel)]="form.cityId"
                            optionLabel="name"
                            optionValue="id"
                            appendTo="body"
                            placeholder="Choisir une ville"
                            class="w-full"
                        />
                    </div>
                }

                @if (!isAdminOrMissionary) {
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium mb-1">Assemblée (si resp. / rapporteur)</label>
                            <p-select
                                [options]="assemblies()"
                                [(ngModel)]="form.assemblyId"
                                optionLabel="name"
                                optionValue="id"
                                appendTo="body"
                                [showClear]="true"
                                placeholder="Optionnel"
                                class="w-full"
                            />
                        </div>
                        <div>
                            <label class="block font-medium mb-1">Ministère (si resp. de ministère)</label>
                            <p-select
                                [options]="ministries()"
                                [(ngModel)]="form.ministryId"
                                optionLabel="name"
                                optionValue="id"
                                appendTo="body"
                                [showClear]="true"
                                placeholder="Optionnel"
                                class="w-full"
                            />
                        </div>
                    </div>
                }

                @if (errorMsg()) {
                    <div class="text-sm text-red-500">{{ errorMsg() }}</div>
                }
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button
                    [label]="editingUserId ? 'Enregistrer' : 'Créer le compte'"
                    icon="pi pi-check"
                    (onClick)="save()"
                    [disabled]="!isFormValid()"
                />
            </ng-template>
        </p-dialog>

        <p-dialog header="Réinitialiser le mot de passe" [(visible)]="passwordDialogVisible" [modal]="true" [style]="{ width: '26rem' }">
            <div class="flex flex-col gap-3 pt-2">
                <div class="text-sm text-muted-color">Compte : <strong>{{ passwordTargetLabel }}</strong></div>
                <div>
                    <label class="block font-medium mb-1">Nouveau mot de passe *</label>
                    <input pInputText type="password" [(ngModel)]="passwordForm.password" class="w-full" />
                </div>
                <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="passwordForm.temporaryPassword" [binary]="true" inputId="resetTempPwd" />
                    <label for="resetTempPwd" class="text-sm cursor-pointer">À changer à la 1re connexion</label>
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="passwordDialogVisible = false" />
                <p-button label="Réinitialiser" icon="pi pi-key" (onClick)="submitPasswordReset()" [disabled]="!passwordForm.password" />
            </ng-template>
        </p-dialog>
    `
})
export class UserAccessComponent implements OnInit {
    private readonly userAccessService = inject(UserAccessService);
    private readonly orgService = inject(OrganizationService);
    private readonly assemblyService = inject(AssemblyService);
    private readonly ministryService = inject(MinistryService);
    private readonly auth = inject(AuthService);

    readonly isAdminOrMissionary = this.auth.hasAnyRole([Role.ADMIN, Role.MISSIONARY]);

    users = signal<UserAccess[]>([]);
    totalRecords = signal(0);
    loading = signal(false);
    pageSize = 10;
    currentPage = 0;
    searchQuery = '';
    cities = signal<City[]>([]);
    organizations = signal<Organization[]>([]);
    leaderships = signal<PastoralLeadership[]>([]);
    assemblies = signal<HouseAssembly[]>([]);
    ministries = signal<Ministry[]>([]);
    errorMsg = signal<string | null>(null);

    dialogVisible = false;
    editingUserId: string | null = null;
    form: CreateUserAccessRequest = this.emptyForm();

    passwordDialogVisible = false;
    passwordTargetId: string | null = null;
    passwordTargetLabel = '';
    passwordForm = { password: '', temporaryPassword: true };

    private readonly allRoles = [
        { value: Role.PASTOR, label: 'Dirigeant de localité (PASTORAL_COUPLE)' },
        { value: Role.SECRETARY, label: 'Secrétaire de localité (CITY_SECRETARY)' },
        { value: Role.ASSEMBLY, label: 'Responsable d\'assemblée (ASSEMBLY_LEADER)' },
        { value: Role.REPORTER, label: 'Rapporteur d\'assemblée (ASSEMBLY_REPORTER)' },
        { value: Role.TREASURER, label: 'Trésorier (TREASURER)' },
        { value: Role.MINISTRY, label: 'Responsable de ministère (MINISTRY_LEADER)' },
        { value: Role.EVENTS, label: 'Coordinateur d\'événements (EVENT_COORDINATOR)' }
    ];

    availableRoles = computed(() => {
        if (this.auth.hasAnyRole([Role.ADMIN])) {
            return [
                { value: Role.MISSIONARY, label: 'Missionnaire pays (COUNTRY_MISSIONARY)' },
                { value: Role.PASTOR, label: 'Dirigeant de localité (PASTORAL_COUPLE)' }
            ];
        }
        if (this.auth.hasAnyRole([Role.MISSIONARY])) {
            return [{ value: Role.PASTOR, label: 'Dirigeant de localité (PASTORAL_COUPLE)' }];
        }
        // PASTORAL_COUPLE can only assign team roles
        return this.allRoles.filter((r) => r.value !== Role.PASTOR);
    });

    ngOnInit(): void {
        this.load();
        const leadershipId = this.auth.pastoralLeadershipId() ?? undefined;
        this.orgService.listOrganizations().subscribe((d) => this.organizations.set(d));
        this.orgService.listCities().subscribe((d) => this.cities.set(d));
        this.orgService.listPastoralLeaderships().subscribe((d) => this.leaderships.set(d));
        this.assemblyService.listAssemblies(leadershipId).subscribe((d) => this.assemblies.set(d));
        this.ministryService.listMinistries().subscribe((d) => this.ministries.set(d));
    }

    onOrganizationSelect(orgId: string): void {
        const org = this.organizations().find((o) => o.id === orgId);
        if (org?.country) {
            this.form.countryId = org.country;
        }
    }

    canEdit(u: UserAccess): boolean {
        if (this.auth.hasAnyRole([Role.ADMIN])) return true;
        if (this.auth.hasAnyRole([Role.MISSIONARY])) {
            if (u.roles?.includes(Role.MISSIONARY)) {
                return u.id === this.auth.userId();
            }
            return true;
        }
        return true;
    }

    canDelete(u: UserAccess): boolean {
        if (this.auth.hasAnyRole([Role.ADMIN])) return true;
        if (this.auth.hasAnyRole([Role.MISSIONARY])) {
            return !u.roles?.includes(Role.MISSIONARY) && !u.roles?.includes(Role.ADMIN);
        }
        return true;
    }

    isEditingSelfMissionary(): boolean {
        return !!this.editingUserId && this.editingUserId === this.auth.userId() && this.auth.hasAnyRole([Role.MISSIONARY]);
    }

    isPastorSelected(): boolean {
        return this.form.roles.includes(Role.PASTOR);
    }

    isMissionarySelected(): boolean {
        return this.form.roles.includes(Role.MISSIONARY);
    }

    countryOptions = computed(() => {
        const unique = Array.from(new Set(this.cities().map((c) => c.country).filter(Boolean)));
        return unique.map((c) => ({ label: c, value: c }));
    });

    isFormValid(): boolean {
        if (!this.form.email || !this.form.firstName || !this.form.lastName || this.form.roles.length === 0) {
            return false;
        }
        if (!this.editingUserId && !this.form.password) {
            return false;
        }
        if (this.isAdminOrMissionary && this.isMissionarySelected() && !this.form.countryId) {
            return false;
        }
        if (this.isAdminOrMissionary && this.isPastorSelected() && !this.form.cityId) {
            return false;
        }
        return true;
    }

    load(): void {
        this.loading.set(true);
        this.userAccessService.searchUsers(this.searchQuery, this.currentPage, this.pageSize).subscribe({
            next: (res) => {
                this.users.set(res.items);
                this.totalRecords.set(res.total);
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
        this.load();
    }

    onSearchChange(): void {
        this.currentPage = 0;
        this.load();
    }

    openDialog(): void {
        this.errorMsg.set(null);
        this.editingUserId = null;
        this.form = this.emptyForm();
        this.dialogVisible = true;
    }

    openEditDialog(u: UserAccess): void {
        this.errorMsg.set(null);
        this.editingUserId = u.id;
        const existingLeadership = this.leaderships().find((l) => l.id === u.pastoralLeadershipId);
        const allowed = new Set(this.availableRoles().map((r) => r.value));
        const isSelfMissionary = u.id === this.auth.userId() && this.auth.hasAnyRole([Role.MISSIONARY]);
        this.form = {
            email: u.email || u.username,
            firstName: u.firstName || '',
            lastName: u.lastName || '',
            password: '',
            temporaryPassword: false,
            roles: isSelfMissionary ? [...(u.roles || [])] : (u.roles || []).filter((r) => allowed.has(r as any)),
            pastoralLeadershipId: u.pastoralLeadershipId,
            assemblyId: u.assemblyId,
            ministryId: u.ministryId,
            countryId: u.countryId,
            cityId: existingLeadership?.cityId,
            organizationId: this.organizations().find((o) => o.country?.toUpperCase() === u.countryId?.toUpperCase())?.id
        };
        this.dialogVisible = true;
    }

    openPasswordDialog(u: UserAccess): void {
        this.passwordTargetId = u.id;
        this.passwordTargetLabel = `${u.firstName || ''} ${u.lastName || ''} (${u.email || u.username})`.trim();
        this.passwordForm = { password: '', temporaryPassword: true };
        this.passwordDialogVisible = true;
    }

    submitPasswordReset(): void {
        if (!this.passwordTargetId) return;
        this.userAccessService
            .resetPassword(this.passwordTargetId, this.passwordForm.password, this.passwordForm.temporaryPassword)
            .subscribe(() => {
                this.passwordDialogVisible = false;
            });
    }

    save(): void {
        this.errorMsg.set(null);
        const obs$ = this.editingUserId
            ? this.userAccessService.updateUser(this.editingUserId, {
                  firstName: this.form.firstName,
                  lastName: this.form.lastName,
                  roles: this.form.roles,
                  pastoralLeadershipId: this.form.pastoralLeadershipId,
                  assemblyId: this.form.assemblyId,
                  ministryId: this.form.ministryId,
                  countryId: this.form.countryId,
                  cityId: this.form.cityId,
                  organizationId: this.form.organizationId
              })
            : this.userAccessService.createUser(this.form);

        obs$.subscribe({
            next: () => {
                this.dialogVisible = false;
                this.load();
                this.orgService.listPastoralLeaderships().subscribe((d) => this.leaderships.set(d));
            },
            error: (err) => {
                this.errorMsg.set(err?.error?.message || 'Opération impossible.');
            }
        });
    }

    remove(id: string): void {
        this.userAccessService.deleteUser(id).subscribe(() => this.load());
    }

    roleLabel(role: string): string {
        return ROLE_LABELS[role] ?? role;
    }

    scopeSummary(u: UserAccess): string {
        const parts: string[] = [];
        if (u.pastoralLeadershipId) {
            const l = this.leaderships().find((x) => x.id === u.pastoralLeadershipId);
            const city = l ? this.cities().find((c) => c.id === l.cityId) : null;
            parts.push(city ? `${city.name} · ${city.country}` : l ? l.roleLabel : 'Localité liée');
        }
        if (u.assemblyId) {
            const a = this.assemblies().find((x) => x.id === u.assemblyId);
            parts.push(a ? `Ass. ${a.name}` : 'Assemblée');
        }
        if (u.ministryId) {
            const m = this.ministries().find((x) => x.id === u.ministryId);
            parts.push(m ? `Min. ${m.name}` : 'Ministère');
        }
        if (parts.length > 0) return parts.join(' · ');
        if (u.roles?.includes(Role.ADMIN)) return 'Global (plateforme)';
        if (u.roles?.includes(Role.MISSIONARY)) return u.countryId ? `Pays : ${u.countryId}` : 'Pays non défini';
        return 'Non rattaché';
    }

    private emptyForm(): CreateUserAccessRequest {
        return {
            email: '',
            firstName: '',
            lastName: '',
            password: '',
            temporaryPassword: true,
            roles: [],
            pastoralLeadershipId: this.auth.pastoralLeadershipId() ?? undefined
        };
    }
}
