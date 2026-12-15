/** Order types shared by the service, components and pure logic. */

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
];

/** Portuguese labels shown in the UI; the API always uses the English codes. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

export interface Order {
  id: number;
  customer: string;
  product: string;
  quantity: number;
  /** Unit price in integer cents, exactly as the API stores it. */
  unit_price_cents: number;
  total_cents: number;
  status: OrderStatus;
  created_at: string; // ISO date, YYYY-MM-DD
}

/** Payload accepted by POST /api/orders. */
export interface OrderDraft {
  customer: string;
  product: string;
  quantity: number;
  unit_price_cents: number;
}

/** Response of GET /api/stats. */
export interface OrderStats {
  total_orders: number;
  revenue_cents: number;
  pending_orders: number;
  average_ticket_cents: number;
  by_status: Record<OrderStatus, number>;
}
