import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { reaisToCents, validateDraft } from '../../core/order-logic';
import type { OrderDraft } from '../../models/order.model';

/**
 * New-order form. The price is typed in reais ("349,90") and converted to
 * integer cents before emitting, matching the API contract.
 */
@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="submit()" novalidate>
      <h2>Novo pedido</h2>
      <div class="grid">
        <label>
          Cliente
          <input name="customer" [(ngModel)]="customer" placeholder="Nome do cliente" />
        </label>
        <label>
          Produto
          <input name="product" [(ngModel)]="product" placeholder="Nome do produto" />
        </label>
        <label>
          Quantidade
          <input name="quantity" type="number" min="1" max="999" [(ngModel)]="quantity" />
        </label>
        <label>
          Preço unitário (R$)
          <input name="price" [(ngModel)]="priceText" placeholder="Ex.: 349,90" />
        </label>
      </div>

      @if (errors.length > 0) {
        <ul class="errors">
          @for (error of errors; track error) {
            <li>{{ error }}</li>
          }
        </ul>
      }

      <button type="submit">Adicionar pedido</button>
    </form>
  `,
  styles: `
    form {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem;
    }
    h2 {
      margin: 0 0 1rem;
      font-size: 1.1rem;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.9rem;
      color: #334155;
    }
    input {
      padding: 0.55rem 0.7rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font: inherit;
    }
    .errors {
      color: #b91c1c;
      margin: 0 0 1rem;
      padding-left: 1.2rem;
    }
    button {
      background: #2563eb;
      color: #fff;
      border: 0;
      border-radius: 8px;
      padding: 0.6rem 1.1rem;
      cursor: pointer;
      font: inherit;
    }
    button:hover {
      background: #1d4ed8;
    }
  `,
})
export class OrderFormComponent {
  @Output() createOrder = new EventEmitter<OrderDraft>();

  protected customer = '';
  protected product = '';
  protected quantity = 1;
  protected priceText = '';
  protected errors: string[] = [];

  protected submit(): void {
    const draft: OrderDraft = {
      customer: this.customer.trim(),
      product: this.product.trim(),
      quantity: Number(this.quantity),
      unit_price_cents: reaisToCents(this.priceText) ?? 0,
    };
    this.errors = validateDraft(draft);
    if (this.errors.length > 0) {
      return;
    }
    this.createOrder.emit(draft);
    this.customer = '';
    this.product = '';
    this.quantity = 1;
    this.priceText = '';
  }
}
