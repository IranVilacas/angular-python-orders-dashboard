import { Component, EventEmitter, Input, Output } from '@angular/core';

import { formatBRL, formatDateBR, nextStatuses } from '../../core/order-logic';
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from '../../models/order.model';

export interface StatusChange {
  order: Order;
  status: OrderStatus;
}

/**
 * Orders table. The action buttons come from `nextStatuses`, so the UI only
 * offers transitions the API will accept (pending -> paid -> shipped ->
 * delivered, or cancelled before shipping).
 */
@Component({
  selector: 'app-order-table',
  standalone: true,
  template: `
    @if (orders.length === 0) {
      <p class="empty">Nenhum pedido encontrado para os filtros atuais.</p>
    } @else {
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Cliente</th>
              <th>Produto</th>
              <th>Qtd.</th>
              <th>Total</th>
              <th>Data</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (order of orders; track order.id) {
              <tr>
                <td>{{ order.id }}</td>
                <td>{{ order.customer }}</td>
                <td>{{ order.product }}</td>
                <td>{{ order.quantity }}</td>
                <td>{{ formatBRL(order.total_cents) }}</td>
                <td>{{ formatDateBR(order.created_at) }}</td>
                <td>
                  <span class="badge" [class]="'badge badge-' + order.status">
                    {{ labels[order.status] }}
                  </span>
                </td>
                <td class="actions">
                  @for (next of nextStatuses(order.status); track next) {
                    <button type="button" (click)="statusChange.emit({ order, status: next })">
                      {{ labels[next] }}
                    </button>
                  }
                  <button type="button" class="danger" (click)="deleteOrder.emit(order)">
                    Excluir
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .table-wrap {
      overflow-x: auto;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      text-align: left;
      padding: 0.7rem 0.9rem;
      border-bottom: 1px solid #f1f5f9;
      white-space: nowrap;
    }
    th {
      color: #64748b;
      font-size: 0.85rem;
    }
    .badge {
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      font-size: 0.8rem;
      background: #e2e8f0;
    }
    .badge-pending { background: #fef3c7; }
    .badge-paid { background: #dbeafe; }
    .badge-shipped { background: #e0e7ff; }
    .badge-delivered { background: #dcfce7; }
    .badge-cancelled { background: #fee2e2; }
    .actions {
      display: flex;
      gap: 0.4rem;
    }
    button {
      border: 1px solid #cbd5e1;
      background: #fff;
      border-radius: 8px;
      padding: 0.35rem 0.7rem;
      cursor: pointer;
      font: inherit;
      font-size: 0.85rem;
    }
    button:hover {
      background: #f8fafc;
    }
    .danger {
      color: #b91c1c;
      border-color: #fecaca;
    }
    .empty {
      color: #64748b;
    }
  `,
})
export class OrderTableComponent {
  @Input() orders: Order[] = [];

  @Output() statusChange = new EventEmitter<StatusChange>();
  @Output() deleteOrder = new EventEmitter<Order>();

  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly formatBRL = formatBRL;
  protected readonly formatDateBR = formatDateBR;
  protected readonly nextStatuses = nextStatuses;
}
