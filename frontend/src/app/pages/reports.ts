import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Store } from '../store';
import { SalesChart } from '../sales-chart';
import { PALETTE, num } from '../ui';

const RADIUS = 54;
const CIRCLE = 2 * Math.PI * RADIUS;

@Component({
  selector: 'app-reports',
  imports: [CurrencyPipe, SalesChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>Reports &amp; Analytics</h1>
      <p class="muted">Today so far</p>
    </header>

    @if (store.stats(); as s) {
      <section class="summary">
        <div class="sum-card"><small>Revenue</small><b>{{ s.revenueToday | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
        <div class="sum-card"><small>Profit after ingredients</small><b>{{ s.profitToday | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
        <div class="sum-card"><small>Margin</small><b>{{ s.marginPercent }}%</b></div>
        <div class="sum-card"><small>Orders</small><b>{{ s.ordersToday }}</b></div>
      </section>

      <div class="report-grid">
        <section class="card wide-card">
          <div class="card-head"><h2>Revenue overview</h2><span class="muted">By hour</span></div>
          <app-sales-chart [data]="hours()" />
        </section>

        <section class="card">
          <div class="card-head"><h2>Sales by category</h2></div>
          @if (segments().length) {
            <div class="donut-wrap">
              <svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Sales by category">
                <circle cx="70" cy="70" r="54" fill="none" stroke="#edf0f5" stroke-width="18" />
                @for (sg of segments(); track sg.name) {
                  <circle cx="70" cy="70" r="54" fill="none" stroke-width="18" transform="rotate(-90 70 70)"
                          [attr.stroke]="sg.color" [attr.stroke-dasharray]="sg.dash" [attr.stroke-dashoffset]="sg.offset" />
                }
                <text x="70" y="76" text-anchor="middle" class="donut-n">{{ topShare() }}%</text>
              </svg>
              <ul class="legend">
                @for (sg of segments(); track sg.name) {
                  <li><i [style.background]="sg.color"></i>{{ sg.name }}<b>{{ sg.share }}%</b></li>
                }
              </ul>
            </div>
          } @else {
            <p class="empty">No sales yet today.</p>
          }
        </section>

        <section class="card">
          <div class="card-head"><h2>Top selling items</h2></div>
          @for (t of s.topItems; track t.name) {
            <div class="bar-row">
              <span>{{ t.name }}</span>
              <div class="bar"><i [style.width.%]="(t.quantity / s.topItems[0].quantity) * 100"></i></div>
              <b>{{ t.quantity }}</b>
            </div>
          } @empty { <p class="empty">No sales yet today.</p> }
        </section>

        <section class="card">
          <div class="card-head"><h2>Waiter sales</h2></div>
          @for (w of s.topWaiters; track w.name) {
            <div class="line"><span>{{ w.name }}<small>{{ w.orders }} paid {{ w.orders === 1 ? 'order' : 'orders' }}</small></span>
              <b>{{ w.amount | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
          } @empty { <p class="empty">Pick a waiter on each order to see their sales here.</p> }
        </section>

        <section class="card">
          <div class="card-head"><h2>Stock to watch</h2></div>
          @for (i of store.lowStock(); track i.id) {
            <div class="line"><span>{{ i.name }}</span><span class="badge low">{{ n(i.stock) }} {{ i.unit }} left</span></div>
          } @empty { <p class="empty">Everything is above its reorder level.</p> }
        </section>
      </div>
    }
  `,
})
export class Reports {
  protected store = inject(Store);
  protected n = num;

  protected hours = computed(() => (this.store.stats()?.salesByHour ?? []).filter((h) => h.hour >= 6 && h.hour <= 22));

  // the server sends each category's share; this only turns it into arcs for the ring
  protected segments = computed(() => {
    let used = 0;
    return (this.store.stats()?.categorySales ?? []).map((c, i) => {
      const len = (c.share / 100) * CIRCLE;
      const seg = {
        name: c.name,
        share: c.share,
        color: PALETTE[i % PALETTE.length],
        dash: `${len} ${CIRCLE - len}`,
        offset: -used,
      };
      used += len;
      return seg;
    });
  });

  protected topShare = computed(() => this.segments()[0]?.share ?? 0);
}
