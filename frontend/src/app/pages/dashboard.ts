import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '../store';
import { Settings } from '../settings';
import { Icon } from '../icon';
import { SalesChart } from '../sales-chart';
import { BarChart } from '../bar-chart';
import { Order } from '../models';
import { STATUS_LABEL, num, timeAgo } from '../ui';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DecimalPipe, RouterLink, Icon, SalesChart, BarChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.stats(); as s) {
      <section class="greet">
        <div class="greet-text">
          <h1>{{ greeting }},<br />{{ settings.values().owner }}!</h1>
          <p>Here’s what’s happening at your restaurant today.</p>
          <i class="rule"></i>
        </div>
        @if (settings.values().banner) { <img class="greet-photo" [src]="settings.values().banner" alt="" /> }
      </section>

      <section class="kpis">
        <a class="kpi" routerLink="/orders">
          <span class="kpi-ic"><app-icon name="cart" [size]="26" /></span>
          <span><small>Total orders</small><b>{{ s.ordersToday }}</b><em>{{ s.openOrders }} still open</em></span>
        </a>
        <a class="kpi" routerLink="/reports">
          <span class="kpi-ic"><app-icon name="reports" [size]="26" /></span>
          <span><small>Revenue</small><b>{{ s.revenueToday | currency: 'UGX' : 'code' : '1.0-0' }}</b>
            <em>Profit {{ s.profitToday | currency: 'UGX' : 'code' : '1.0-0' }}</em></span>
        </a>
        <a class="kpi" routerLink="/kitchen">
          <span class="kpi-ic"><app-icon name="kitchen" [size]="26" /></span>
          <span><small>In the kitchen</small><b>{{ cooking() }}</b><em>{{ ready().length }} ready to serve</em></span>
        </a>
        <a class="kpi" routerLink="/tables">
          <span class="kpi-ic"><app-icon name="floor" [size]="26" /></span>
          <span><small>Tables occupied</small><b>{{ s.occupiedTables }}/{{ s.totalTables }}</b>
            <em>{{ fill() | number: '1.0-0' }}% full</em></span>
        </a>
      </section>

      <div class="row-one">
        <section class="card">
          <div class="card-head"><h2><app-icon name="reports" [size]="18" /> Sales overview</h2><span class="muted">Today, by hour</span></div>
          <app-sales-chart [data]="hours()" />
        </section>

        <section class="card">
          <div class="card-head"><h2><app-icon name="clock" [size]="18" /> Recent orders</h2><a routerLink="/orders">View all</a></div>
          @for (o of recent(); track o.id) {
            <div class="orow">
              @if (photo(o); as src) { <img class="thumb" [src]="src" alt="" /> }
              @else { <span class="thumb ph"><app-icon [name]="o.tableId ? 'floor' : 'bag'" [size]="18" /></span> }
              <span class="grow"><b>#{{ o.id }}</b><small>{{ o.tableName ?? 'Takeaway' }} · {{ ago(o.createdAt) }}</small></span>
              <span class="badge {{ o.status }}">{{ label[o.status] }}</span>
            </div>
          } @empty {
            <p class="empty">No orders yet. They will show up here as you take them.</p>
          }
        </section>

        <section class="notice-card">
          <h2>{{ settings.values().noticeTitle }}</h2>
          <p>{{ settings.values().noticeText }}</p>
          <a class="btn orange" routerLink="/menu">Open menu <app-icon name="arrow" [size]="16" /></a>
        </section>
      </div>

      <div class="row-two">
        <section class="card">
          <div class="card-head"><h2><app-icon name="menu" [size]="18" /> Top dishes</h2><a routerLink="/reports">View all</a></div>
          @for (t of s.topItems; track t.name; let i = $index) {
            <div class="dish-row">
              <span class="rank">{{ i + 1 }}</span>
              @if (photoByName(t.name); as src) { <img class="thumb" [src]="src" alt="" /> }
              @else { <span class="thumb ph">{{ t.name[0] }}</span> }
              <span class="grow">
                <span class="dish-top"><b>{{ t.name }}</b><small>{{ t.quantity }} {{ t.quantity === 1 ? 'order' : 'orders' }}</small></span>
                <span class="bar"><i [style.width.%]="(t.quantity / s.topItems[0].quantity) * 100"></i></span>
              </span>
            </div>
          } @empty {
            <p class="empty">No sales yet today.</p>
          }
        </section>

        <section class="card">
          <div class="card-head"><h2><app-icon name="reports" [size]="18" /> Earnings by item</h2><span class="muted">Today</span></div>
          @if (earnings().length) { <app-bar-chart [data]="earnings()" /> }
          @else { <p class="empty">Earnings by dish will show here once orders come in.</p> }
        </section>

        <section class="card">
          <div class="card-head"><h2><app-icon name="bolt" [size]="18" /> Quick actions</h2></div>
          <div class="quick">
            <a routerLink="/pos"><span><app-icon name="pos" [size]="24" /></span>New order</a>
            <a routerLink="/tables"><span><app-icon name="calendar" [size]="24" /></span>Reserve table</a>
            <a routerLink="/menu"><span><app-icon name="menu" [size]="24" /></span>Add menu item</a>
            <a routerLink="/reports"><span><app-icon name="reports" [size]="24" /></span>View reports</a>
          </div>
        </section>
      </div>
    }
  `,
})
export class Dashboard {
  protected store = inject(Store);
  protected settings = inject(Settings);
  protected label = STATUS_LABEL;
  protected n = num;
  protected ago = timeAgo;

  protected greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();

  protected recent = computed(() => this.store.orders().slice(0, 4));
  protected ready = computed(() => this.store.orders().filter((o) => o.status === 'READY'));
  protected cooking = computed(() =>
    this.store.orders().filter((o) => o.status === 'NEW' || o.status === 'PREPARING').length);
  protected fill = computed(() => {
    const s = this.store.stats();
    return s && s.totalTables ? (s.occupiedTables / s.totalTables) * 100 : 0;
  });

  protected hours = computed(() => (this.store.stats()?.salesByHour ?? []).filter((h) => h.hour >= 6 && h.hour <= 22));

  private images = computed(() => new Map(this.store.menu().map((m) => [m.name, m.imageUrl])));
  protected photoByName(name: string): string | null { return this.images().get(name) ?? null; }
  protected photo(o: Order): string | null { return o.items.length ? this.photoByName(o.items[0].name) : null; }

  // what each dish earned from today's orders, biggest first
  protected earnings = computed(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0);
    const totals = new Map<string, number>();
    for (const o of this.store.orders()) {
      if (o.status === 'CANCELLED' || new Date(o.createdAt).getTime() < startOfDay) continue;
      for (const i of o.items) totals.set(i.name, (totals.get(i.name) ?? 0) + i.unitPrice * i.quantity);
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7)
      .map(([label, value]) => ({ label, value }));
  });
}
