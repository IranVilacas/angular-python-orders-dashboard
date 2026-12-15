import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from '../../models/order.model';

export type StatusFilter = OrderStatus | 'all';

/** Search box + status select. Emits changes; filtering itself is pure logic. */
@Component({
  selector: 'app-order-filters',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="filters">
      <label>
        Buscar cliente ou produto
        <input
          type="search"
          placeholder="Ex.: teclado"
          [ngModel]="query"
          (ngModelChange)="queryChange.emit($event)"
        />
      </label>
      <label>
        Status
        <select [ngModel]="status" (ngModelChange)="statusChange.emit($event)">
          <option value="all">Todos</option>
          @for (option of statuses; track option) {
            <option [value]="option">{{ labels[option] }}</option>
          }
        </select>
      </label>
    </div>
  `,
  styles: `
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.9rem;
      color: #334155;
    }
    input,
    select {
      padding: 0.55rem 0.7rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font: inherit;
      min-width: 220px;
    }
  `,
})
export class OrderFiltersComponent {
  @Input() query = '';
  @Input() status: StatusFilter = 'all';

  @Output() queryChange = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<StatusFilter>();

  protected readonly statuses = ORDER_STATUSES;
  protected readonly labels = ORDER_STATUS_LABELS;
}
