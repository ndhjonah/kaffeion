import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Store } from '../store';
import { Icon } from '../icon';
import { MenuItem, OrderType } from '../models';
import { colorAt } from '../ui';

interface Line { item: MenuItem; qty: number; }
const CART_KEY = 'kaffeion.cart';

@Component({
  selector: 'app-pos',
  imports: [CurrencyPipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>New Order</h1>
      <label class="searchbox"><app-icon name="search" [size]="16" />
        <input placeholder="Search for menu items…" [value]="search()" (input)="search.set($any($event.target).value)" />
      </label>
    </header>

    <div class="pos">
      <section>
        <div class="chips">
          <button class="chip" [class.on]="category() === null" (click)="category.set(null)">All</button>
          @for (c of store.categories(); track c.id) {
            <button class="chip" [class.on]="category() === c.id" (click)="category.set(c.id)">{{ c.name }}</button>
          }
        </div>
        <div class="pcards">
          @for (m of items(); track m.id) {
            <button class="pcard" [style.--c]="color(m.category.id)" [disabled]="m.soldOut" (click)="add(m)">
              @if (m.imageUrl) { <img class="pic" [src]="m.imageUrl" [alt]="m.name" loading="lazy" /> }
              @else { <span class="pic ph">{{ m.name[0] }}</span> }
              <span class="meta">
                <b>{{ m.name }}</b>
                <small>{{ m.needsCooking ? 'Cooked to order' : 'Ready-made' }}</small>
                <span class="row">
                  <span class="price">{{ m.price | currency: 'UGX' : 'code' : '1.0-0' }}</span>
                  <span class="plus"><app-icon name="plus" [size]="14" /></span>
                </span>
                @if (m.soldOut) { <em class="warn">Sold out</em> }
                @else if (m.canMake !== null && m.canMake <= 5) { <em class="warn">Only {{ m.canMake }} left</em> }
              </span>
            </button>
          }
        </div>
      </section>

      <aside class="order-card">
        <div class="card-head">
          <h2>Current Order</h2>
          @if (cart().length) { <button class="clear" (click)="cart.set([])">Clear All</button> }
        </div>

        <div class="seg">
          <button [class.on]="type() === 'DINE_IN'" (click)="type.set('DINE_IN')">Dine in</button>
          <button [class.on]="type() === 'TAKEAWAY'" (click)="type.set('TAKEAWAY')">Takeaway</button>
        </div>

        @if (type() === 'DINE_IN') {
          <div class="chips small">
            @for (t of store.tables(); track t.id) {
              <button class="chip {{ t.status }}" [class.on]="tableId() === t.id" (click)="tableId.set(t.id)">{{ t.name }}</button>
            }
          </div>
        }

        <label class="field">Served by
          <select (change)="waiterId.set(+$any($event.target).value || null)">
            <option value="0">Nobody picked</option>
            @for (w of waiters(); track w.id) {
              <option [value]="w.id" [selected]="waiterId() === w.id">{{ w.name }}{{ w.onShift ? '' : ' (off shift)' }}</option>
            }
          </select>
        </label>

        <div class="cart">
          @for (l of cart(); track l.item.id) {
            <div class="cart-line">
              @if (l.item.imageUrl) { <img class="mini-pic" [src]="l.item.imageUrl" [alt]="l.item.name" /> }
              @else { <span class="mini-pic ph">{{ l.item.name[0] }}</span> }
              <span class="grow"><b>{{ l.item.name }}</b><small>{{ l.item.price | currency: 'UGX' : 'code' : '1.0-0' }}</small></span>
              <span class="qty">
                <button (click)="change(l, -1)" aria-label="One less">−</button>
                <b>{{ l.qty }}</b>
                <button (click)="change(l, 1)" aria-label="One more">+</button>
              </span>
            </div>
          } @empty {
            <p class="empty">Tap a dish to add it to this order.</p>
          }
        </div>

        @if (allReady()) {
          <p class="hint">Everything here is ready-made, so it skips the kitchen and goes straight to serving.</p>
        }
        <div class="sum"><span>Items</span><b>{{ count() }}</b></div>
        <div class="sum big"><span>Total</span><b>{{ total() | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
        @if (notice(); as n) { <p class="notice" [class.bad]="!n.ok">{{ n.text }}</p> }
        <button class="btn orange wide" [disabled]="busy() || !cart().length" (click)="place()">
          {{ busy() ? 'Sending…' : allReady() ? 'Send to serving' : 'Place Order' }}
          <app-icon name="arrow" [size]="16" />
        </button>
      </aside>
    </div>
  `,
})
export class Pos {
  protected store = inject(Store);
  protected color = colorAt;
  protected category = signal<number | null>(null);
  protected search = signal('');
  protected type = signal<OrderType>('DINE_IN');
  protected tableId = signal<number | null>(null);
  protected waiterId = signal<number | null>(null);
  protected busy = signal(false);
  protected notice = signal<{ ok: boolean; text: string } | null>(null);
  protected cart = signal<Line[]>(this.restore());

  protected waiters = computed(() =>
    this.store.employees().filter((e) => e.active && ['WAITER', 'MANAGER', 'CASHIER'].includes(e.role)),
  );
  protected items = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.store.menu().filter((m) =>
      (this.category() === null || m.category.id === this.category()) &&
      (!q || m.name.toLowerCase().includes(q)),
    );
  });
  protected total = computed(() => this.cart().reduce((s, l) => s + l.item.price * l.qty, 0));
  protected count = computed(() => this.cart().reduce((s, l) => s + l.qty, 0));
  protected allReady = computed(() => this.cart().length > 0 && this.cart().every((l) => !l.item.needsCooking));

  constructor() {
    effect(() => {
      try { localStorage.setItem(CART_KEY, JSON.stringify(this.cart())); } catch { /* ignore */ }
    });
  }

  protected add(item: MenuItem) {
    this.notice.set(null);
    this.cart.update((c) => {
      const found = c.find((l) => l.item.id === item.id);
      return found
        ? c.map((l) => (l === found ? { ...l, qty: l.qty + 1 } : l))
        : [...c, { item, qty: 1 }];
    });
  }

  protected change(line: Line, delta: number) {
    this.cart.update((c) =>
      c.map((l) => (l === line ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0),
    );
  }

  protected async place() {
    if (this.type() === 'DINE_IN' && this.tableId() === null) {
      this.notice.set({ ok: false, text: 'Pick a table first, or switch to takeaway.' });
      return;
    }
    this.busy.set(true);
    try {
      const o = await this.store.placeOrder({
        type: this.type(),
        tableId: this.type() === 'DINE_IN' ? this.tableId() : null,
        waiterId: this.waiterId(),
        items: this.cart().map((l) => ({ menuItemId: l.item.id, quantity: l.qty })),
      });
      this.cart.set([]);
      this.tableId.set(null);
      this.notice.set({
        ok: true,
        text: o.status === 'READY' ? `Order #${o.id} is ready to serve.` : `Order #${o.id} sent to the kitchen.`,
      });
    } catch (e) {
      this.notice.set({ ok: false, text: this.store.message(e) });
    } finally {
      this.busy.set(false);
    }
  }

  private restore(): Line[] {
    try { return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]'); } catch { return []; }
  }
}
