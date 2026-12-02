import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Store } from '../store';
import { Order, OrderStatus } from '../models';

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  NEW: { to: 'PREPARING', label: 'Start cooking' },
  PREPARING: { to: 'READY', label: 'Mark ready' },
  READY: { to: 'SERVED', label: 'Mark served' },
  SERVED: { to: 'PAID', label: 'Take payment' },
};

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>The <em>kitchen</em></h1>
      <p class="muted">{{ cooking() }} to cook · {{ toServe() }} ready to serve</p>
    </header>
    @if (message(); as m) { <p class="notice bad">{{ m }}</p> }
    <div class="board">
      @for (col of columns; track col.status) {
        <section class="col" [style.--c]="col.color">
          <h2><span><i class="dot"></i>{{ col.title }}</span> <span class="count">{{ byStatus()[col.status].length }}</span></h2>
          @for (o of byStatus()[col.status]; track o.id) {
            <article class="ticket-card" [attr.data-heat]="heat(o)">
              <header>
                <b>#{{ o.id }} · {{ o.tableName ?? 'Takeaway' }}</b>
                <small>{{ ago(o) }}</small>
              </header>
              @if (o.waiterName) { <small>Served by {{ o.waiterName }}</small> }
              <ul>
                @for (i of o.items; track i.id) {
                  <li><b>{{ i.quantity }}×</b> {{ i.name }}
                    <span class="mini" [class.ready]="!i.needsCooking">{{ i.needsCooking ? 'cook' : 'ready-made' }}</span></li>
                }
              </ul>
              <footer>
                <span>{{ o.total | currency: 'UGX' : 'code' : '1.0-0' }}</span>
                <span class="actions">
                  @if (o.status === 'NEW' || o.status === 'PREPARING') {
                    <button class="btn ghost sm" (click)="move(o, 'CANCELLED')">Cancel</button>
                  }
                  <button class="btn primary sm" (click)="move(o, next(o)!.to)">{{ next(o)!.label }}</button>
                </span>
              </footer>
            </article>
          } @empty {
            <p class="empty">Nothing here.</p>
          }
        </section>
      }
    </div>
  `,
})
export class Orders {
  private store = inject(Store);
  protected message = signal<string | null>(null);

  protected columns: { status: OrderStatus; title: string; color: string }[] = [
    { status: 'NEW', title: 'Pending', color: '#FF8C0A' },
    { status: 'PREPARING', title: 'Cooking', color: '#2F6FD1' },
    { status: 'READY', title: 'Ready to serve', color: '#1E9E5A' },
    { status: 'SERVED', title: 'Waiting to pay', color: '#3D4F6B' },
  ];

  protected byStatus = computed(() => {
    const groups: Record<string, Order[]> = { NEW: [], PREPARING: [], READY: [], SERVED: [] };
    [...this.store.activeOrders()].reverse().forEach((o) => groups[o.status].push(o));
    return groups;
  });
  protected cooking = computed(() => this.byStatus()['NEW'].length + this.byStatus()['PREPARING'].length);
  protected toServe = computed(() => this.byStatus()['READY'].length);


  protected next(o: Order) { return NEXT[o.status]; }

  protected ago(o: Order): string {
    return o.waitMinutes < 1 ? 'just now' : `${o.waitMinutes} min`;
  }

  // the server decides how urgent a ticket is: ok, warn, hot, or calm once it is cooked
  protected heat(o: Order): string { return o.urgency.toLowerCase(); }

  protected async move(o: Order, to: OrderStatus) {
    this.message.set(null);
    try { await this.store.setOrderStatus(o, to); }
    catch (e) { this.message.set(this.store.message(e)); }
  }
}
