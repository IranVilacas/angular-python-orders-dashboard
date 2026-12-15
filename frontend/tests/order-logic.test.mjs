/**
 * Dependency-free tests for the pure order logic.
 *
 * Run with Node 22.6+ (type stripping) — no `npm install` needed:
 *   npm run test:logic
 * The same cases also exist as a Jasmine spec for `ng test`:
 *   src/app/core/order-logic.spec.ts
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  filterOrders,
  formatBRL,
  formatDateBR,
  nextStatuses,
  orderTotalCents,
  reaisToCents,
  sortOrders,
  summarizeOrders,
  validateDraft,
} from '../src/app/core/order-logic.ts';

const orders = [
  { id: 1, customer: 'Ana Souza', product: 'Teclado mecânico', quantity: 2, unit_price_cents: 1000, total_cents: 2000, status: 'paid', created_at: '2026-12-01' },
  { id: 2, customer: 'Bruno Lima', product: 'Mouse sem fio', quantity: 1, unit_price_cents: 3000, total_cents: 3000, status: 'delivered', created_at: '2026-12-03' },
  { id: 3, customer: 'Carla Mendes', product: 'Monitor 24"', quantity: 5, unit_price_cents: 9999, total_cents: 49995, status: 'pending', created_at: '2026-12-05' },
  { id: 4, customer: 'Diego Rocha', product: 'Webcam Full HD', quantity: 1, unit_price_cents: 5000, total_cents: 5000, status: 'cancelled', created_at: '2026-12-08' },
];

test('orderTotalCents multiplies quantity by unit price', () => {
  assert.equal(orderTotalCents(orders[0]), 2000);
});

test('nextStatuses follows the order flow and stops at final statuses', () => {
  assert.deepEqual(nextStatuses('pending'), ['paid', 'cancelled']);
  assert.deepEqual(nextStatuses('shipped'), ['delivered']);
  assert.deepEqual(nextStatuses('delivered'), []);
  assert.deepEqual(nextStatuses('cancelled'), []);
});

test('filterOrders matches status and free text (customer or product)', () => {
  assert.equal(filterOrders(orders, { query: '', status: 'all' }).length, 4);
  assert.deepEqual(
    filterOrders(orders, { query: '', status: 'paid' }).map((o) => o.id),
    [1],
  );
  assert.deepEqual(
    filterOrders(orders, { query: 'mouse', status: 'all' }).map((o) => o.id),
    [2],
  );
  assert.deepEqual(
    filterOrders(orders, { query: 'ANA', status: 'all' }).map((o) => o.id),
    [1],
  );
  assert.equal(filterOrders(orders, { query: 'nada', status: 'all' }).length, 0);
});

test('sortOrders sorts by total without mutating the input', () => {
  const sorted = sortOrders(orders, 'total_cents', 'desc');
  assert.deepEqual(sorted.map((o) => o.id), [3, 4, 2, 1]);
  assert.deepEqual(orders.map((o) => o.id), [1, 2, 3, 4]);
});

test('summarizeOrders excludes pending/cancelled from revenue', () => {
  const stats = summarizeOrders(orders);
  assert.equal(stats.total_orders, 4);
  assert.equal(stats.revenue_cents, 5000);
  assert.equal(stats.pending_orders, 1);
  assert.equal(stats.average_ticket_cents, 2500);
  assert.equal(stats.by_status.cancelled, 1);
  assert.equal(summarizeOrders([]).average_ticket_cents, 0);
});

test('formatBRL and formatDateBR render pt-BR values', () => {
  assert.match(formatBRL(34990), /349,90/);
  assert.equal(formatDateBR('2026-12-10'), '10/12/2026');
});

test('reaisToCents accepts pt-BR and en-US decimal formats', () => {
  assert.equal(reaisToCents('349,90'), 34990);
  assert.equal(reaisToCents('349.90'), 34990);
  assert.equal(reaisToCents('1.234,56'), 123456);
  assert.equal(reaisToCents('100'), 10000);
  assert.equal(reaisToCents('0'), null);
  assert.equal(reaisToCents('abc'), null);
});

test('validateDraft reports every problem in pt-BR', () => {
  assert.deepEqual(
    validateDraft({ customer: 'Ana', product: 'Mouse', quantity: 1, unit_price_cents: 100 }),
    [],
  );
  const errors = validateDraft({ customer: ' ', product: '', quantity: 0, unit_price_cents: 0 });
  assert.equal(errors.length, 4);
});
