import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type { Order } from '../models/order.model';
import { OrdersService } from './orders.service';

const SAMPLE: Order = {
  id: 1,
  customer: 'Ana Souza',
  product: 'Teclado mecânico',
  quantity: 1,
  unit_price_cents: 34990,
  total_cents: 34990,
  status: 'pending',
  created_at: '2026-12-01',
};

describe('OrdersService', () => {
  let service: OrdersService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrdersService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists orders with status and search params', () => {
    service.listOrders('paid', ' teclado ').subscribe((orders) => {
      expect(orders).toEqual([SAMPLE]);
    });
    const req = httpMock.expectOne('/api/orders?status=paid&q=teclado');
    expect(req.request.method).toBe('GET');
    req.flush([SAMPLE]);
  });

  it('creates an order with POST', () => {
    const draft = {
      customer: 'Ana Souza',
      product: 'Teclado mecânico',
      quantity: 1,
      unit_price_cents: 34990,
    };
    service.createOrder(draft).subscribe((order) => expect(order.id).toBe(1));
    const req = httpMock.expectOne('/api/orders');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(draft);
    req.flush(SAMPLE);
  });

  it('updates status with PATCH', () => {
    service.updateStatus(1, 'paid').subscribe();
    const req = httpMock.expectOne('/api/orders/1');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'paid' });
    req.flush({ ...SAMPLE, status: 'paid' });
  });

  it('deletes an order with DELETE', () => {
    service.deleteOrder(1).subscribe();
    const req = httpMock.expectOne('/api/orders/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
