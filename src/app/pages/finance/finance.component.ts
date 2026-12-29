import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

export interface FinancialCategory {
    id: string;
    name: string;
    type: 'INCOME' | 'EXPENSE';
}

export interface FinancialTransaction {
    id: string;
    categoryId: string;
    transactionType: 'INCOME' | 'EXPENSE';
    amount: number;
    currency: string;
    transactionDate: string;
    description?: string;
}

@Component({
    selector: 'app-finance',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, TableModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TagModule],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 class="text-2xl font-bold m-0">Finances & Bilans</h1>
                    <p class="text-muted-color mt-1 mb-0">Suivi des recettes, dépenses et solde par périmètre</p>
                </div>
                <p-button label="Saisir une opération" icon="pi pi-plus" routerLink="/finance/new" />
            </div>

            <!-- 3 KPI -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Total Recettes</div>
                    <div class="text-2xl font-bold text-green-600 mt-1">{{ totalIncome() | number: '1.2-2' }} €</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Total Dépenses</div>
                    <div class="text-2xl font-bold text-red-500 mt-1">{{ totalExpense() | number: '1.2-2' }} €</div>
                </div>
                <div class="card !p-4">
                    <div class="text-xs text-muted-color">Solde</div>
                    <div class="text-2xl font-bold mt-1">{{ balance() | number: '1.2-2' }} €</div>
                </div>
            </div>

            <!-- Tableau des opérations -->
            <div class="card">
                <p-table [value]="transactions()" [paginator]="true" [rows]="10">
                    <ng-template #header>
                        <tr>
                            <th>Date</th>
                            <th>Type</th>
                            <th>Catégorie</th>
                            <th>Description</th>
                            <th>Montant</th>
                            <th style="width: 6rem">Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template #body let-t>
                        <tr>
                            <td>{{ t.transactionDate }}</td>
                            <td>
                                <p-tag [value]="t.transactionType === 'INCOME' ? 'Recette' : 'Dépense'" [severity]="t.transactionType === 'INCOME' ? 'success' : 'danger'" />
                            </td>
                            <td>{{ categoryName(t.categoryId) }}</td>
                            <td>{{ t.description || '-' }}</td>
                            <td class="font-semibold">{{ t.amount | number: '1.2-2' }} {{ t.currency }}</td>
                            <td><p-button icon="pi pi-trash" size="small" severity="danger" (onClick)="remove(t.id)" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage>
                        <tr><td colspan="6" class="text-center py-6 text-muted-color">Aucune opération financière enregistrée.</td></tr>
                    </ng-template>
                </p-table>
            </div>
        </div>

        <p-dialog header="Nouvelle opération financière" [(visible)]="dialogVisible" [modal]="true" [style]="{ width: '30rem' }">
            <div class="flex flex-col gap-3 mt-2">
                <p-select appendTo="body" [options]="types" [(ngModel)]="form.transactionType" optionLabel="label" optionValue="value" class="w-full" />
                <p-select appendTo="body" [options]="filteredCategories()" [(ngModel)]="form.categoryId" optionLabel="name" optionValue="id" placeholder="Catégorie *" class="w-full" />
                <input pInputText type="number" [(ngModel)]="form.amount" placeholder="Montant (€) *" class="w-full" />
                <input pInputText type="date" [(ngModel)]="form.transactionDate" class="w-full" />
                <input pInputText [(ngModel)]="form.description" placeholder="Description / libellé" class="w-full" />
            </div>
            <ng-template #footer>
                <p-button label="Annuler" severity="secondary" (onClick)="dialogVisible = false" />
                <p-button label="Enregistrer" icon="pi pi-check" (onClick)="save()" [disabled]="!form.categoryId || !form.amount" />
            </ng-template>
        </p-dialog>
    `
})
export class FinanceComponent implements OnInit {
    private readonly http = inject(HttpClient);

    categories = signal<FinancialCategory[]>([]);
    transactions = signal<FinancialTransaction[]>([]);
    dialogVisible = false;

    types = [
        { value: 'INCOME', label: 'Recette (Offrande, Dîme, Don)' },
        { value: 'EXPENSE', label: 'Dépense' }
    ];

    form = {
        transactionType: 'INCOME' as 'INCOME' | 'EXPENSE',
        categoryId: '',
        amount: 0,
        currency: 'EUR',
        transactionDate: new Date().toISOString().slice(0, 10),
        description: ''
    };

    totalIncome = computed(() =>
        this.transactions().filter((t) => t.transactionType === 'INCOME').reduce((acc, t) => acc + Number(t.amount), 0)
    );
    totalExpense = computed(() =>
        this.transactions().filter((t) => t.transactionType === 'EXPENSE').reduce((acc, t) => acc + Number(t.amount), 0)
    );
    balance = computed(() => this.totalIncome() - this.totalExpense());

    ngOnInit(): void {
        this.load();
        this.http.get<FinancialCategory[]>('/api/v1/finance/categories').subscribe((d) => this.categories.set(d));
    }

    load(): void {
        this.http.get<FinancialTransaction[]>('/api/v1/finance/transactions').subscribe((d) => this.transactions.set(d));
    }

    filteredCategories() {
        return this.categories().filter((c) => c.type === this.form.transactionType);
    }

    categoryName(id: string): string {
        return this.categories().find((c) => c.id === id)?.name ?? '-';
    }

    openNew(): void {
        this.form = {
            transactionType: 'INCOME',
            categoryId: this.categories().find((c) => c.type === 'INCOME')?.id ?? '',
            amount: 0,
            currency: 'EUR',
            transactionDate: new Date().toISOString().slice(0, 10),
            description: ''
        };
        this.dialogVisible = true;
    }

    save(): void {
        this.http.post('/api/v1/finance/transactions', this.form).subscribe(() => {
            this.dialogVisible = false;
            this.load();
        });
    }

    remove(id: string): void {
        this.http.delete(`/api/v1/finance/transactions/${id}`).subscribe(() => this.load());
    }
}
