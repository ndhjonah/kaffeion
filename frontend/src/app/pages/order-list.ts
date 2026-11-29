import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Store } from '../store';
import { Order, OrderStatus } from '../models';
import { STATUS_LABEL } from '../ui';

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  NEW: { to: 'PREPARING', label: 'Start cooking' },
  PREPARING: { to: 'READY', label: 'Mark ready' },
  READY: { to: 'SERVED', label: 'Mark served' },
  SERVED: { to: 'PAID', label: 'Take payment' },
};

type Filter = 'ALL' | OrderStatus;

@Component({
  selector: 'app-order-list',
  imports: [CurrencyPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>Orders</h1>
      <p class="muted">The latest {{ store.orders().length }} orders, newest first.</p>
    </header>
    @if (message(); as m) { <p class="notice bad">{{ m }}</p> }

    <div class="chips">
      @for (f of filters; track f.key) {
        <button class="chip" [class.on]="active() === f.key" (click)="active.set(f.key)">
          {{ f.label }} ({{ counts()[f.key] }})
        </button>
      }
    </div>

    <section class="card scroll-x">
      <table class="grid-table">
        <thead>
          <tr><th>Order</th><th>Date &amp; time</th><th>Table</th><th>Items</th><th>Status</th><th class="r">Total</th><th class="r">Action</th></tr>
        </thead>
        <tbody>
          @for (o of rows(); track o.id) {
            <tr>
              <td><b>#{{ o.id }}</b></td>
              <td>{{ o.createdAt | date: 'd MMM, HH:mm' }}</td>
              <td>{{ o.tableName ?? 'Takeaway' }}</td>
              <td class="items-cell">{{ summary(o) }}</td>
              <td><span class="badge {{ o.status }}">{{ label[o.status] }}</span></td>
              <td class="r">{{ o.total | currency: 'UGX' : 'code' : '1.0-0' }}</td>
              <td class="r">
                @if (next(o); as n) {
                  @if (o.status === 'NEW' || o.status === 'PREPARING') {
                    <button class="btn ghost sm danger" (click)="move(o, 'CANCELLED')">Cancel</button>
                  }
                  <button class="btn orange sm" (click)="move(o, n.to)">{{ n.label }}</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="empty">No orders here yet.</td></tr>
          }
        </tbody>
      </table>
    </section>
  `,
})
export class OrderList {
  protected store = inject(Store);
  protected label = STATUS_LABEL;
  protected active = signal<Filter>('ALL');
  protected message = signal<string | null>(null);

  protected filters: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'NEW', label: 'Pending' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'READY', label: 'Ready' },
    { key: 'SERVED', label: 'Served' },
    { key: 'PAID', label: 'Paid' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  protected counts = computed(() => {
    const c: Record<string, number> = { ALL: 0, NEW: 0, PREPARING: 0, READY: 0, SERVED: 0, PAID: 0, CANCELLED: 0 };
    for (const o of this.store.orders()) { c['ALL']++; c[o.status]++; }
    return c;
  });

  protected rows = computed(() =>
    this.store.orders().filter((o) => this.active() === 'ALL' || o.status === this.active()));

  protected next(o: Order) { return NEXT[o.status]; }

  protected summary(o: Order): string {
    const names = o.items.map((i) => `${i.quantity}× ${i.name}`);
    return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2} more` : names.join(', ');
  }

  protected async move(o: Order, to: OrderStatus) {
    this.message.set(null);
    try { await this.store.setOrderStatus(o, to); }
    catch (e) { this.message.set(this.store.message(e)); }
  }
}
