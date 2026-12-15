import type { Order } from '../models/order.model';
import {
  filterOrders,
  formatBRL,
  formatDateBR,
  nextStatuses,
  reaisToCents,
  sortOrders,
  summarizeOrders,
  validateDraft,
} from './order-logic';

const ORDERS: Order[] = [
  { id: 1, customer: 'Ana Souza', product: 'Teclado mecânico', quantity: 2, unit_price_cents: 1000, total_cents: 2000, status: 'paid', created_at: '2026-12-01' },
  { id: 2, customer: 'Bruno Lima', product: 'Mouse sem fio', quantity: 1, unit_price_cents: 3000, total_cents: 3000, status: 'delivered', created_at: '2026-12-03' },
  { id: 3, customer: 'Carla Mendes', product: 'Monitor 24"', quantity: 5, unit_price_cents: 9999, total_cents: 49995, status: 'pending', created_at: '2026-12-05' },
  { id: 4, customer: 'Diego Rocha', product: 'Webcam Full HD', quantity: 1, unit_price_cents: 5000, total_cents: 5000, status: 'cancelled', created_at: '2026-12-08' },
];

describe('order-logic', () => {
  it('nextStatuses follows the order flow and stops at final statuses', () => {
    expect(nextStatuses('pending')).toEqual(['paid', 'cancelled']);
    expect(nextStatuses('shipped')).toEqual(['delivered']);
    expect(nextStatuses('delivered')).toEqual([]);
    expect(nextStatuses('cancelled')).toEqual([]);
  });

  it('filterOrders matches status and free text', () => {
    expect(filterOrders(ORDERS, { query: '', status: 'all' }).length).toBe(4);
    expect(filterOrders(ORDERS, { query: 'mouse', status: 'all' }).map((o) => o.id)).toEqual([2]);
    expect(filterOrders(ORDERS, { query: '', status: 'paid' }).map((o) => o.id)).toEqual([1]);
  });

  it('sortOrders sorts by total without mutating the input', () => {
    expect(sortOrders(ORDERS, 'total_cents', 'desc').map((o) => o.id)).toEqual([3, 4, 2, 1]);
    expect(ORDERS.map((o) => o.id)).toEqual([1, 2, 3, 4]);
  });

  it('summarizeOrders excludes pending/cancelled from revenue', () => {
    const stats = summarizeOrders(ORDERS);
    expect(stats.total_orders).toBe(4);
    expect(stats.revenue_cents).toBe(5000);
    expect(stats.pending_orders).toBe(1);
    expect(stats.average_ticket_cents).toBe(2500);
  });

  it('formats money and dates for pt-BR', () => {
    expect(formatBRL(34990)).toContain('349,90');
    expect(formatDateBR('2026-12-10')).toBe('10/12/2026');
  });

  it('reaisToCents accepts pt-BR and en-US formats', () => {
    expect(reaisToCents('349,90')).toBe(34990);
    expect(reaisToCents('349.90')).toBe(34990);
    expect(reaisToCents('1.234,56')).toBe(123456);
    expect(reaisToCents('abc')).toBeNull();
  });

  it('validateDraft reports every problem', () => {
    expect(
      validateDraft({ customer: 'Ana', product: 'Mouse', quantity: 1, unit_price_cents: 100 }),
    ).toEqual([]);
    expect(
      validateDraft({ customer: ' ', product: '', quantity: 0, unit_price_cents: 0 }).length,
    ).toBe(4);
  });
});
