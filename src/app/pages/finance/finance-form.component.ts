import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { AuthService } from '../../core/auth/auth.service';
import { ROUTE_ROLES } from '../../core/auth/roles';
import { FinancialCategory } from './finance.component';

@Component({
    selector: 'app-finance-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule, SelectModule, TextareaModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <a routerLink="/finance" class="text-sm text-primary no-underline font-medium">← Retour aux finances & bilans</a>
                    <h1 class="text-2xl font-bold mt-1 mb-0">Saisir une opération financière</h1>
                    <p class="text-muted-color mt-1 mb-0">Enregistrez une recette ou une dépense avec sa pièce justificative pour la piste d'audit</p>
                </div>
                <div class="flex gap-2">
                    <p-button label="Annuler" severity="secondary" routerLink="/finance" />
                    <p-button label="Enregistrer l'opération" icon="pi pi-check" (onClick)="save()" [disabled]="!form.categoryId || !form.amount" />
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-8 flex flex-col gap-4">
                    <!-- 1. Type d'opération -->
                    <div class="card flex flex-col gap-3">
                        <h2 class="text-lg font-semibold m-0">1. Type d'opération</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div
                                (click)="setType('INCOME')"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="form.transactionType === 'INCOME'"
                                [class.border-surface-200]="form.transactionType !== 'INCOME'"
                            >
                                <div class="font-medium">Recette (Entrée)</div>
                                <div class="text-xs text-muted-color">Offrande, contribution mensuelle ou don affecté</div>
                            </div>
                            <div
                                (click)="setType('EXPENSE')"
                                class="p-3 rounded-lg border-2 cursor-pointer transition-all"
                                [class.border-primary]="form.transactionType === 'EXPENSE'"
                                [class.border-surface-200]="form.transactionType !== 'EXPENSE'"
                            >
                                <div class="font-medium">Dépense (Sortie)</div>
                                <div class="text-xs text-muted-color">Location, matériel, solidarité ou frais d'événement</div>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Nature, catégorie & montant -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">2. Nature, catégorie & montant</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block font-medium mb-1">Libellé de l'opération *</label>
                                <input pInputText [(ngModel)]="form.description" class="w-full" placeholder="Ex : Offrandes culte dominical" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Catégorie comptable *</label>
                                <p-select [options]="filteredCategories()" [(ngModel)]="form.categoryId" optionLabel="name" optionValue="id" placeholder="Choisir une catégorie" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Montant (€) *</label>
                                <input pInputText type="number" [(ngModel)]="form.amount" class="w-full" />
                            </div>
                            <div>
                                <label class="block font-medium mb-1">Date de l'opération *</label>
                                <input pInputText type="date" [(ngModel)]="form.transactionDate" class="w-full" />
                            </div>
                        </div>
                    </div>

                    <!-- 3. Piste d'audit -->
                    <div class="card flex flex-col gap-4">
                        <h2 class="text-lg font-semibold m-0">3. Piste d'audit & pièce justificative</h2>
                        <div>
                            <label class="block font-medium mb-1">Référence de la pièce / justificatif (URL ou n° bordereau)</label>
                            <input pInputText [(ngModel)]="form.receiptUrl" class="w-full" placeholder="Ex : Bordereau #89" />
                        </div>
                    </div>
                </div>

                <!-- Aperçu -->
                <div class="lg:col-span-4 flex flex-col gap-4">
                    <div class="card flex flex-col gap-3">
                        <span class="text-xs uppercase font-semibold text-muted-color">Aperçu journal d'audit</span>
                        <div class="flex justify-between items-center">
                            <p-tag [value]="form.transactionType === 'INCOME' ? 'Recette' : 'Dépense'" [severity]="form.transactionType === 'INCOME' ? 'success' : 'danger'" />
                            <span class="text-2xl font-bold">{{ form.transactionType === 'INCOME' ? '+' : '-' }}{{ form.amount || 0 | number: '1.2-2' }} €</span>
                        </div>
                        <div class="font-medium">{{ form.description || 'Libellé' }}</div>
                        <div class="text-xs text-muted-color">{{ form.transactionDate }} · {{ form.receiptUrl || 'Aucune pièce' }}</div>
                    </div>

                    <div class="card flex flex-col gap-2">
                        <div class="font-semibold text-sm">Traçabilité & piste d'audit</div>
                        <p class="text-xs text-muted-color m-0">
                            Chaque écriture est horodatée et liée à son justificatif et à son auteur.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class FinanceFormComponent implements OnInit {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly auth = inject(AuthService);

    categories = signal<FinancialCategory[]>([]);

    form = {
        transactionType: 'INCOME' as 'INCOME' | 'EXPENSE',
        categoryId: '',
        amount: 0,
        currency: 'EUR',
        transactionDate: new Date().toISOString().slice(0, 10),
        receiptUrl: '',
        description: ''
    };

    ngOnInit(): void {
        this.http.get<FinancialCategory[]>('/api/v1/finance/categories').subscribe((d) => {
            this.categories.set(d);
            this.setType('INCOME');
        });
    }

    setType(type: 'INCOME' | 'EXPENSE'): void {
        this.form.transactionType = type;
        this.form.categoryId = this.categories().find((c) => c.type === type)?.id ?? '';
    }

    filteredCategories() {
        return this.categories().filter((c) => c.type === this.form.transactionType);
    }

    save(): void {
        this.http.post('/api/v1/finance/transactions', this.form).subscribe(() => {
            const target = this.auth.hasAnyRole(ROUTE_ROLES['finance']) ? '/finance' : '/';
            this.router.navigate([target]);
        });
    }
}
