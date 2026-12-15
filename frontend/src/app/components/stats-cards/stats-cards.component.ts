import { Component, Input } from '@angular/core';

import { formatBRL } from '../../core/order-logic';
import type { OrderStats } from '../../models/order.model';

/** Summary cards at the top of the dashboard. */
@Component({
  selector: 'app-stats-cards',
  standalone: true,
  template: `
    <section class="cards" aria-label="Resumo dos pedidos">
      <article class="card">
        <span class="label">Pedidos</span>
        <strong>{{ stats?.total_orders ?? 0 }}</strong>
      </article>
      <article class="card">
        <span class="label">Receita (pagos em diante)</span>
        <strong>{{ formatBRL(stats?.revenue_cents ?? 0) }}</strong>
      </article>
      <article class="card">
        <span class="label">Pendentes</span>
        <strong>{{ stats?.pending_orders ?? 0 }}</strong>
      </article>
      <article class="card">
        <span class="label">Ticket médio</span>
        <strong>{{ formatBRL(stats?.average_ticket_cents ?? 0) }}</strong>
      </article>
    </section>
  `,
  styles: `
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
    }
    .card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .label {
      color: #64748b;
      font-size: 0.85rem;
    }
    strong {
      font-size: 1.5rem;
    }
  `,
})
export class StatsCardsComponent {
  @Input() stats: OrderStats | null = null;

  protected readonly formatBRL = formatBRL;
}
