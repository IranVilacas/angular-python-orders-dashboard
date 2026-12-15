import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import type { Order, OrderDraft, OrderStats, OrderStatus } from '../models/order.model';

/**
 * Talks to the Python API. In development `ng serve` proxies `/api` to
 * http://127.0.0.1:8000 (see src/proxy.conf.json), so no CORS setup or
 * hard-coded host is needed in the frontend code.
 */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/orders';

  listOrders(status?: OrderStatus, query?: string): Observable<Order[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    if (query?.trim()) {
      params = params.set('q', query.trim());
    }
    return this.http.get<Order[]>(this.baseUrl, { params });
  }

  getStats(): Observable<OrderStats> {
    return this.http.get<OrderStats>('/api/stats');
  }

  createOrder(draft: OrderDraft): Observable<Order> {
    return this.http.post<Order>(this.baseUrl, draft);
  }

  updateStatus(orderId: number, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.baseUrl}/${orderId}`, { status });
  }

  deleteOrder(orderId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${orderId}`);
  }
}
