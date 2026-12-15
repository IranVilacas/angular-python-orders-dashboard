import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { Order } from '../../models/order.model';
import { OrderTableComponent } from './order-table.component';

const PENDING_ORDER: Order = {
  id: 7,
  customer: 'Ana Souza',
  product: 'Teclado mecânico',
  quantity: 1,
  unit_price_cents: 34990,
  total_cents: 34990,
  status: 'pending',
  created_at: '2026-12-01',
};

describe('OrderTableComponent', () => {
  let fixture: ComponentFixture<OrderTableComponent>;
  let component: OrderTableComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderTableComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(OrderTableComponent);
    component = fixture.componentInstance;
  });

  it('shows an empty message when there are no orders', () => {
    component.orders = [];
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhum pedido encontrado');
  });

  it('renders the order and only the allowed next-status buttons', () => {
    component.orders = [PENDING_ORDER];
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ana Souza');
    expect(text).toContain('Pendente');

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).map((button) => button.textContent?.trim());
    // pending -> paid/cancelled (+ delete); never straight to delivered.
    expect(buttons).toEqual(['Pago', 'Cancelado', 'Excluir']);
  });

  it('emits the chosen status change', () => {
    component.orders = [PENDING_ORDER];
    fixture.detectChanges();
    spyOn(component.statusChange, 'emit');

    const firstButton = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    firstButton.click();

    expect(component.statusChange.emit).toHaveBeenCalledWith({
      order: PENDING_ORDER,
      status: 'paid',
    });
  });
});
