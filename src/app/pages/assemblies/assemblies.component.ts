import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';
import { AssemblyService, CreateHouseAssemblyRequest, HouseAssembly } from '../../core/services/assembly.service';
import { Member, MemberService } from '../../core/services/member.service';
import { City, OrganizationService } from '../../core/services/organization.service';

@Component({
    selector: 'app-assemblies',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <!-- En-tête -->
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Assemblées de maison</h1>
                    <p class="text-muted-color mt-1 mb-0">
                        {{ assemblies().length }} assemblées répertoriées · {{ countByStatus('ACTIVE') }} actives, {{ countByStatus('DEVELOPING') }} en développement
                    </p>
                </div>
            </div>

            <!-- Barre supérieure : Recherche + Filtres + Création -->
            <div class="card !p-4 flex flex-wrap items-center justify-between gap-3">
                <input
                    pInputText
                    [(ngModel)]="searchQuery"
                    (ngModelChange)="onSearchChange()"
                    placeholder="Rechercher une assemblée, un quartier..."
                    class="w-full md:w-72"
                />
                <div class="flex flex-wrap items-center gap-2">
                    <p-button
                        [label]="'Toutes (' + assemblies().length + ')'"
                        [severity]="statusFilter() === 'ALL' ? 'primary' : 'secondary'"
                        size="small"
                        (onClick)="statusFilter.set('ALL')"
                    />
                    <p-button
                        [label]="'Actives (' + countByStatus('ACTIVE') + ')'"
                        [severity]="statusFilter() === 'ACTIVE' ? 'primary' : 'secondary'"
                        size="small"
                        (onClick)="statusFilter.set('ACTIVE')"
                    />
                    <p-button
                        [label]="'En développement (' + countByStatus('DEVELOPING') + ')'"
                        [severity]="statusFilter() === 'DEVELOPING' ? 'primary' : 'secondary'"
                        size="small"
                        (onClick)="statusFilter.set('DEVELOPING')"
                    />
                    <p-button
                        [label]="'Suspendues (' + countByStatus('SUSPENDED') + ')'"
                        [severity]="statusFilter() === 'SUSPENDED' ? 'primary' : 'secondary'"
                        size="small"
                        (onClick)="statusFilter.set('SUSPENDED')"
                    />
                    <p-button label="Créer une assemblée" icon="pi pi-plus" size="small" routerLink="/assemblies/new" />
                </div>
            </div>

            <!-- Vue Master-Detail -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Colonne gauche : Liste des assemblées -->
                <div class="lg:col-span-4 flex flex-col gap-3">
                    @for (a of pagedAssemblies(); track a.id) {
                        <div
                            (click)="selectAssembly(a)"
                            class="card !p-4 cursor-pointer transition-all border-2"
                            [class.border-primary]="selectedAssembly()?.id === a.id"
                            [class.border-transparent]="selectedAssembly()?.id !== a.id"
                        >
                            <div class="flex justify-between items-start gap-2 mb-1">
                                <span class="font-semibold text-base">{{ a.name }}</span>
                                <p-tag [value]="a.status" [severity]="a.status === 'ACTIVE' ? 'success' : 'warn'" />
                            </div>
                            <div class="text-sm text-muted-color mb-2">
                                {{ a.neighborhood || 'Quartier non renseigné' }} · {{ a.usualDay || 'SUNDAY' }} {{ a.usualTime || '10:00' }}
                            </div>
                            <div class="flex justify-between items-center text-sm">
                                <span class="text-muted-color">{{ cityName(a.cityId) }}</span>
                                <span class="font-medium">{{ assemblyMembersCount(a.id) }} membres</span>
                            </div>
                        </div>
                    } @empty {
                        <div class="card text-center py-6 text-muted-color">Aucune assemblée trouvée.</div>
                    }
                    @if (totalRecords() > pageSize) {
                        <div class="flex items-center justify-between px-1 text-sm text-muted-color">
                            <span>Page {{ currentPage + 1 }} / {{ totalPages() }} ({{ totalRecords() }})</span>
                            <div class="flex gap-1">
                                <p-button icon="pi pi-chevron-left" size="small" severity="secondary" [disabled]="currentPage === 0" (onClick)="changePage(currentPage - 1)" />
                                <p-button icon="pi pi-chevron-right" size="small" severity="secondary" [disabled]="currentPage + 1 >= totalPages()" (onClick)="changePage(currentPage + 1)" />
                            </div>
                        </div>
                    }
                </div>

                <!-- Colonne droite : Fiche détaillée -->
                <div class="lg:col-span-8">
                    @if (selectedAssembly(); as current) {
                        <div class="card flex flex-col gap-5">
                            <!-- En-tête fiche -->
                            <div class="flex flex-wrap justify-between items-start gap-3">
                                <div>
                                    <div class="flex items-center gap-3">
                                        <h2 class="text-2xl font-semibold m-0">{{ current.name }}</h2>
                                        <p-tag [value]="current.status" [severity]="current.status === 'ACTIVE' ? 'success' : 'warn'" />
                                    </div>
                                    <p class="text-muted-color mt-1 mb-0">
                                        {{ cityName(current.cityId) }} · Quartier {{ current.neighborhood || '-' }}
                                    </p>
                                </div>
                            </div>

                            <!-- Lieu & Horaires -->
                            <div class="p-4 rounded-lg bg-surface-100 dark:bg-surface-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Lieu habituel & horaires</div>
                                    <div class="font-medium">{{ current.meetingPlace || 'Lieu non renseigné' }}</div>
                                    <div class="text-sm text-muted-color">{{ current.usualDay || 'SUNDAY' }} · {{ current.usualTime || '10:00' }}</div>
                                </div>
                                <div>
                                    <div class="text-xs uppercase text-muted-color font-semibold mb-1">Ville de rattachement</div>
                                    <div class="font-medium">{{ cityName(current.cityId) }}</div>
                                </div>
                            </div>

                            <!-- 4 KPI -->
                            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Membres</div>
                                    <div class="text-2xl font-semibold mt-1">{{ selectedMembers().length }}</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Participation</div>
                                    <div class="text-2xl font-semibold mt-1">—</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Ministères</div>
                                    <div class="text-2xl font-semibold mt-1">—</div>
                                </div>
                                <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700">
                                    <div class="text-xs text-muted-color">Dernier rapport</div>
                                    <div class="text-sm font-medium mt-2">À venir (MVP 2)</div>
                                </div>
                            </div>

                            <!-- Onglets -->
                            <div class="flex flex-wrap gap-2 border-b border-surface-200 dark:border-surface-700 pb-3">
                                <p-button label="Membres rattachés" size="small" [severity]="activeTab() === 'members' ? 'primary' : 'secondary'" (onClick)="activeTab.set('members')" />
                                <p-button label="Réunions & rapports" size="small" [severity]="activeTab() === 'reports' ? 'primary' : 'secondary'" (onClick)="activeTab.set('reports')" />
                                <p-button label="Prières & évangélisation" size="small" [severity]="activeTab() === 'prayer' ? 'primary' : 'secondary'" (onClick)="activeTab.set('prayer')" />
                            </div>

                            <!-- Contenu onglet -->
                            @if (activeTab() === 'members') {
                                <div class="flex justify-between items-center">
                                    <span class="text-sm text-muted-color">Membres rattachés à cette assemblée</span>
                                    <a routerLink="/members" class="text-primary text-sm font-medium no-underline">Ouvrir le registre complet →</a>
                                </div>
                                <p-table [value]="selectedMembers()">
                                    <ng-template #header>
                                        <tr>
                                            <th>Membre</th>
                                            <th>Statut</th>
                                        </tr>
                                    </ng-template>
                                    <ng-template #body let-m>
                                        <tr>
                                            <td class="font-medium">{{ m.firstName }} {{ m.lastName }}</td>
                                            <td><p-tag [value]="m.ecclesiasticalStatus" severity="info" /></td>
                                        </tr>
                                    </ng-template>
                                    <ng-template #emptymessage>
                                        <tr><td colspan="2" class="text-center py-4 text-muted-color">Aucun membre rattaché.</td></tr>
                                    </ng-template>
                                </p-table>
                            } @else {
                                <div class="text-center py-6 text-muted-color">
                                    Disponible prochainement dans les MVP 2 et 3.
                                </div>
                            }
                        </div>
                    } @else {
                        <div class="card text-center py-12 text-muted-color">
                            Sélectionne une assemblée à gauche pour afficher sa fiche détaillée.
                        </div>
                    }
                </div>
            </div>
        </div>

        <p-dialog header="Nouvelle assemblée de maison" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '32rem' }">
            <div class="flex flex-col gap-4 mt-2">
                <div>
                    <label class="block font-medium mb-1">Nom *</label>
                    <input pInputText [(ngModel)]="form.name" class="w-full" placeholder="Ex: Assemblée Centre" />
                </div>
                <div>
                    <label class="block font-medium mb-1">Ville *</label>
                    <p-select appendTo="body" [options]="cities()" [(ngModel)]="form.cityId" optionLabel="name" optionValue="id" placeholder="Choisir une ville" class="w-full" />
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
    private readonly memberService = inject(MemberService);
    private readonly authService = inject(AuthService);

    assemblies = signal<HouseAssembly[]>([]);
    pagedAssemblies = signal<HouseAssembly[]>([]);
    totalRecords = signal(0);
    pageSize = 10;
    currentPage = 0;
    totalPages = computed(() => Math.max(1, Math.ceil(this.totalRecords() / this.pageSize)));
    cities = signal<City[]>([]);
    members = signal<Member[]>([]);
    selectedAssembly = signal<HouseAssembly | null>(null);

    searchQuery = '';
    search = signal('');
    statusFilter = signal('ALL');
    activeTab = signal<'members' | 'reports' | 'prayer'>('members');

    dialogVisible = false;
    form: CreateHouseAssemblyRequest = { cityId: '', name: '' };

    filteredAssemblies = computed(() => {
        const q = this.search().toLowerCase().trim();
        const status = this.statusFilter();
        return this.assemblies().filter((a) => {
            const matchesStatus = status === 'ALL' || a.status === status;
            const matchesQuery =
                !q ||
                a.name.toLowerCase().includes(q) ||
                (a.neighborhood ?? '').toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    });

    selectedMembers = computed(() => {
        const current = this.selectedAssembly();
        if (!current) return [];
        return this.members().filter((m) => m.currentAssemblyId === current.id);
    });

    ngOnInit(): void {
        this.load();
        this.orgService.listCities().subscribe((data) => this.cities.set(data));
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.memberService.listMembers(leadershipId).subscribe((data) => this.members.set(data));
    }

    load(): void {
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.assemblyService.listAssemblies(leadershipId).subscribe((data) => {
            this.assemblies.set(data);
        });
        this.loadPage();
    }

    loadPage(): void {
        const leadershipId = this.authService.pastoralLeadershipId() ?? undefined;
        this.assemblyService
            .searchAssemblies({
                pastoralLeadershipId: leadershipId,
                q: this.searchQuery,
                page: this.currentPage,
                size: this.pageSize
            })
            .subscribe((res) => {
                this.pagedAssemblies.set(res.items);
                this.totalRecords.set(res.total);
                if (!this.selectedAssembly() && res.items.length > 0) {
                    this.selectedAssembly.set(res.items[0]);
                }
            });
    }

    onSearchChange(): void {
        this.currentPage = 0;
        this.loadPage();
    }

    changePage(page: number): void {
        this.currentPage = page;
        this.loadPage();
    }

    selectAssembly(assembly: HouseAssembly): void {
        this.selectedAssembly.set(assembly);
    }

    countByStatus(status: string): number {
        return this.assemblies().filter((a) => a.status === status).length;
    }

    assemblyMembersCount(assemblyId: string): number {
        return this.members().filter((m) => m.currentAssemblyId === assemblyId).length;
    }

    cityName(cityId: string): string {
        return this.cities().find((c) => c.id === cityId)?.name ?? '-';
    }

    openNew(): void {
        this.form = { cityId: this.cities()[0]?.id ?? '', name: '', usualDay: 'SUNDAY', usualTime: '10:00' };
        this.dialogVisible = true;
    }

    save(): void {
        this.assemblyService.createAssembly(this.form).subscribe((created) => {
            this.dialogVisible = false;
            this.selectedAssembly.set(created);
            this.load();
        });
    }
}
