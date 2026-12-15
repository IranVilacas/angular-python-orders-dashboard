import { Component, computed, inject, OnInit, signal } from '@angular/core';

import { filterOrders, sortOrders, summarizeOrders } from '../../core/order-logic';
import type { Order, OrderDraft } from '../../models/order.model';
import { OrdersService } from '../../services/orders.service';
import { OrderFiltersComponent, type StatusFilter } from '../../components/order-filters/order-filters.component';
import { OrderFormComponent } from '../../components/order-form/order-form.component';
import { OrderTableComponent, type StatusChange } from '../../components/order-table/order-table.component';
import { StatsCardsComponent } from '../../components/stats-cards/stats-cards.component';

/**
 * Dashboard page: loads orders from the Python API once, then filters,
 * sorts and summarizes locally with the pure logic in `core/order-logic`.
 * State is held in signals; `computed` derives what the template shows.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    StatsCardsComponent,
    OrderFiltersComponent,
    OrderTableComponent,
    OrderFormComponent,
  ],
  template: `
    <main class="page">
      <header>
        <div>
          <h1>Dashboard de pedidos</h1>
          <p>Frontend Angular (standalone + signals) consumindo a API Python/SQLite.</p>
        </div>
        <button type="button" (click)="load()" [disabled]="loading()">
          {{ loading() ? 'Atualizando…' : 'Atualizar' }}
        </button>
      </header>

      @if (error()) {
        <p class="error" role="alert">
          {{ error() }} Verifique se a API está rodando em http://127.0.0.1:8000
          (<code>python3 -m app</code> na pasta <code>backend/</code>).
        </p>
      }

      <app-stats-cards [stats]="stats()" />

      <app-order-filters
        [query]="query()"
        [status]="statusFilter()"
        (queryChange)="query.set($event)"
        (statusChange)="statusFilter.set($event)"
      />

      @if (loading()) {
        <p class="muted">Carregando pedidos…</p>
      } @else {
        <app-order-table
          [orders]="visibleOrders()"
          (statusChange)="changeStatus($event)"
          (deleteOrder)="removeOrder($event)"
        />
      }

      <app-order-form (createOrder)="createOrder($event)" />
    </main>
  `,
  styles: `
    .page {
      max-width: 1080px;
      margin: 0 auto;
      padding: 2rem 1rem 3rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }
    h1 {
      margin: 0;
      font-size: 1.8rem;
    }
    header p {
      margin: 0.35rem 0 0;
      color: #64748b;
    }
    header button {
      border: 1px solid #cbd5e1;
      background: #fff;
      border-radius: 8px;
      padding: 0.55rem 1rem;
      cursor: pointer;
      font: inherit;
    }
    .error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      border-radius: 12px;
      padding: 0.9rem 1rem;
      margin: 0;
    }
    .muted {
      color: #64748b;
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly ordersService = inject(OrdersService);

  protected readonly orders = signal<Order[]>([]);
  protected readonly query = signal('');
  protected readonly statusFilter = signal<StatusFilter>('all');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly visibleOrders = computed(() =>
    sortOrders(
      filterOrders(this.orders(), { query: this.query(), status: this.statusFilter() }),
      'created_at',
      'desc',
    ),
  );

  protected readonly stats = computed(() => summarizeOrders(this.orders()));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.ordersService.listOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar os pedidos.');
        this.loading.set(false);
      },
    });
  }

  protected createOrder(draft: OrderDraft): void {
    this.ordersService.createOrder(draft).subscribe({
      next: (created) => this.orders.update((orders) => [...orders, created]),
      error: () => this.error.set('Não foi possível criar o pedido.'),
    });
  }

  protected changeStatus({ order, status }: StatusChange): void {
    this.ordersService.updateStatus(order.id, status).subscribe({
      next: (updated) =>
        this.orders.update((orders) =>
          orders.map((item) => (item.id === updated.id ? updated : item)),
        ),
      error: () => this.error.set('Não foi possível atualizar o status do pedido.'),
    });
  }

  protected removeOrder(order: Order): void {
    this.ordersService.deleteOrder(order.id).subscribe({
      next: () =>
        this.orders.update((orders) => orders.filter((item) => item.id !== order.id)),
      error: () => this.error.set('Não foi possível excluir o pedido.'),
    });
  }
}
