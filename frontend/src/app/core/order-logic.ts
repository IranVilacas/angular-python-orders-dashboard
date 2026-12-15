/**
 * Pure order logic: no Angular, no HTTP, no DOM.
 *
 * Keeping this separate from the components means the rules can be unit
 * tested directly (Jasmine spec next to this file, plus a dependency-free
 * Node test in `frontend/tests/`), and the same rules the Python API
 * enforces are mirrored here for instant UI feedback.
 */
import type { Order, OrderDraft, OrderStats, OrderStatus } from '../models/order.model';

/** Statuses an order may move to next; mirrors the backend transitions. */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const REVENUE_STATUSES: readonly OrderStatus[] = ['paid', 'shipped', 'delivered'];

export function nextStatuses(status: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_TRANSITIONS[status];
}

export function orderTotalCents(order: Pick<Order, 'quantity' | 'unit_price_cents'>): number {
  return order.quantity * order.unit_price_cents;
}

export interface OrderFilter {
  query: string;
  status: OrderStatus | 'all';
}

export function filterOrders(orders: readonly Order[], filter: OrderFilter): Order[] {
  const query = filter.query.trim().toLowerCase();
  return orders.filter((order) => {
    if (filter.status !== 'all' && order.status !== filter.status) {
      return false;
    }
    if (!query) {
      return true;
    }
    return (
      order.customer.toLowerCase().includes(query) ||
      order.product.toLowerCase().includes(query)
    );
  });
}

export type OrderSortKey = 'created_at' | 'customer' | 'total_cents';

export function sortOrders(
  orders: readonly Order[],
  key: OrderSortKey,
  direction: 'asc' | 'desc' = 'asc',
): Order[] {
  const factor = direction === 'desc' ? -1 : 1;
  return [...orders].sort((a, b) => {
    if (key === 'total_cents') {
      return (a.total_cents - b.total_cents) * factor;
    }
    return a[key].localeCompare(b[key]) * factor;
  });
}

/** Same aggregates as GET /api/stats, computed from the loaded list. */
export function summarizeOrders(orders: readonly Order[]): OrderStats {
  const byStatus: Record<OrderStatus, number> = {
    pending: 0,
    paid: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  let revenueCents = 0;
  let revenueOrders = 0;
  for (const order of orders) {
    byStatus[order.status] += 1;
    if (REVENUE_STATUSES.includes(order.status)) {
      revenueCents += orderTotalCents(order);
      revenueOrders += 1;
    }
  }
  return {
    total_orders: orders.length,
    revenue_cents: revenueCents,
    pending_orders: byStatus.pending,
    average_ticket_cents: revenueOrders ? Math.floor(revenueCents / revenueOrders) : 0,
    by_status: byStatus,
  };
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/** 34990 -> "R$ 349,90" (non-breaking space may vary by runtime). */
export function formatBRL(cents: number): string {
  return brlFormatter.format(cents / 100);
}

/** "2026-12-10" -> "10/12/2026" without timezone surprises. */
export function formatDateBR(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}

/**
 * Convert a price typed in reais ("349,90" or "349.90") to integer cents.
 * Returns null when the text is not a positive amount.
 */
export function reaisToCents(text: string): number | null {
  const trimmed = text.trim();
  // With a comma, dots are thousand separators ("1.234,56"); without one,
  // a dot is the decimal separator ("349.90").
  const normalized = trimmed.includes(',')
    ? trimmed.replace(/\./g, '').replace(',', '.')
    : trimmed;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100);
}

/** Client-side mirror of the API validation; returns pt-BR error messages. */
export function validateDraft(draft: OrderDraft): string[] {
  const errors: string[] = [];
  if (!draft.customer.trim()) {
    errors.push('Informe o cliente.');
  }
  if (!draft.product.trim()) {
    errors.push('Informe o produto.');
  }
  if (!Number.isInteger(draft.quantity) || draft.quantity < 1 || draft.quantity > 999) {
    errors.push('A quantidade deve ser um número inteiro entre 1 e 999.');
  }
  if (!Number.isInteger(draft.unit_price_cents) || draft.unit_price_cents < 1) {
    errors.push('Informe um preço unitário maior que zero.');
  }
  return errors;
}
