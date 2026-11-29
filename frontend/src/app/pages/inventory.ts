import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Store } from '../store';
import { Icon } from '../icon';
import { Ingredient } from '../models';
import { colorAt, num } from '../ui';

type Panel = 'buy' | 'waste' | 'new' | null;

@Component({
  selector: 'app-inventory',
  imports: [CurrencyPipe, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>Kitchen <em>stock</em></h1>
      <div class="head-actions">
        <button class="btn ghost" (click)="open('waste')">Log waste</button>
        <button class="btn ghost" (click)="open('new')">New ingredient</button>
        <button class="btn primary" (click)="open('buy')"><app-icon name="plus" [size]="16" /> Record purchase</button>
      </div>
    </header>
    @if (message(); as m) { <p class="notice" [class.bad]="!ok()">{{ m }}</p> }

    @if (panel(); as p) {
      <section class="card form">
        @if (p === 'buy') {
          <h2>Record a purchase</h2>
          <div class="fields">
            <label>Ingredient
              <select (change)="ingId.set(+$any($event.target).value)">
                @for (i of store.ingredients(); track i.id) {
                  <option [value]="i.id" [selected]="i.id === ingId()">{{ i.name }} ({{ i.unit }})</option>
                }
              </select></label>
            <label>Quantity bought {{ unitOf(ingId()) ? '(' + unitOf(ingId()) + ')' : '' }}
              <input type="number" min="0" step="any" [value]="qty()" (input)="qty.set(+$any($event.target).value)" /></label>
            <label>Total paid (UGX)
              <input type="number" min="0" [value]="paid()" (input)="paid.set(+$any($event.target).value)" /></label>
            <label class="wide">Supplier
              <input [value]="supplier()" placeholder="Optional" (input)="supplier.set($any($event.target).value)" /></label>
          </div>
        } @else if (p === 'waste') {
          <h2>Log waste or spoilage</h2>
          <div class="fields">
            <label>Ingredient
              <select (change)="ingId.set(+$any($event.target).value)">
                @for (i of store.ingredients(); track i.id) {
                  <option [value]="i.id" [selected]="i.id === ingId()">{{ i.name }} ({{ i.unit }})</option>
                }
              </select></label>
            <label>Quantity lost {{ unitOf(ingId()) ? '(' + unitOf(ingId()) + ')' : '' }}
              <input type="number" min="0" step="any" [value]="qty()" (input)="qty.set(+$any($event.target).value)" /></label>
            <label>Reason
              <input [value]="reason()" placeholder="Expired, dropped, burnt…" (input)="reason.set($any($event.target).value)" /></label>
          </div>
        } @else {
          <h2>New ingredient</h2>
          <div class="fields">
            <label>Name <input [value]="nName()" (input)="nName.set($any($event.target).value)" /></label>
            <label>Unit <input [value]="nUnit()" placeholder="g, ml, pcs…" (input)="nUnit.set($any($event.target).value)" /></label>
            <label>Starting stock <input type="number" min="0" step="any" [value]="nStock()" (input)="nStock.set(+$any($event.target).value)" /></label>
            <label>Reorder when below <input type="number" min="0" step="any" [value]="nReorder()" (input)="nReorder.set(+$any($event.target).value)" /></label>
            <label>Cost per unit (UGX) <input type="number" min="0" step="any" [value]="nCost()" (input)="nCost.set(+$any($event.target).value)" /></label>
          </div>
        }
        <div class="actions">
          <button class="btn ghost" (click)="panel.set(null)">Cancel</button>
          <button class="btn primary" [disabled]="busy()" (click)="submit()">Save</button>
        </div>
      </section>
    }

    <div class="inv-top">
      <section class="card">
        <h2>Shopping list</h2>
        @for (s of shopping(); track s.item.id) {
          <div class="line">
            <span><b>{{ s.item.name }}</b><small>Have {{ n(s.item.stock) }} {{ s.item.unit }}</small></span>
            <span class="right"><b>Buy {{ n(s.buy) }} {{ s.item.unit }}</b>
              <small>about {{ s.cost | currency: 'UGX' : 'code' : '1.0-0' }}</small></span>
          </div>
        } @empty {
          <p class="empty">Everything is above its reorder level.</p>
        }
        @if (shopping().length) {
          <div class="total"><span>Estimated total</span><b>{{ shoppingTotal() | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
        }
      </section>
      <section class="card spend">
        <h2>Spent on ingredients</h2>
        <strong class="big-n">{{ weekSpend() | currency: 'UGX' : 'code' : '1.0-0' }}</strong>
        <small>in the last 7 days</small>
      </section>
    </div>

    <div class="stock">
      @for (i of store.ingredients(); track i.id) {
        <article class="stock-card" [attr.data-level]="level(i)" [style.--c]="color(i.id)">
          <header><b>{{ i.name }}</b><span class="badge" [class.low]="level(i) === 'low'">{{ label(i) }}</span></header>
          <p class="amount">{{ n(i.stock) }} <span>{{ i.unit }}</span></p>
          <div class="meter"><i [style.width.%]="pct(i)"></i></div>
          <small>Reorder below {{ n(i.reorderLevel) }} · {{ i.costPerUnit | currency: 'UGX' : 'code' : '1.0-2' }} per {{ i.unit }}</small>
          <button class="btn ghost sm" (click)="restock(i)">Restock</button>
        </article>
      }
    </div>

    <section class="card history">
      <div class="seg tabs">
        <button [class.on]="tab() === 'buys'" (click)="tab.set('buys')">Purchases</button>
        <button [class.on]="tab() === 'waste'" (click)="tab.set('waste')">Waste log</button>
      </div>
      @if (tab() === 'buys') {
        @for (p of store.purchases(); track p.id) {
          <div class="line">
            <span><b>{{ p.ingredientName }}</b><small>{{ p.supplier || 'No supplier noted' }} · {{ p.createdAt | date: 'd MMM, HH:mm' }}</small></span>
            <span class="right"><b>+{{ n(p.quantity) }} {{ p.unit }}</b><small>{{ p.totalCost | currency: 'UGX' : 'code' : '1.0-0' }}</small></span>
          </div>
        } @empty { <p class="empty">No purchases yet. Record one when a delivery arrives.</p> }
      } @else {
        @for (w of store.waste(); track w.id) {
          <div class="line">
            <span><b>{{ w.ingredientName }}</b><small>{{ w.reason || 'No reason noted' }} · {{ w.createdAt | date: 'd MMM, HH:mm' }}</small></span>
            <b class="bad-text">−{{ n(w.quantity) }} {{ w.unit }}</b>
          </div>
        } @empty { <p class="empty">Nothing wasted. Log spoiled or dropped stock here to keep counts honest.</p> }
      }
    </section>
  `,
})
export class Inventory {
  protected store = inject(Store);
  protected color = colorAt;
  protected n = num;
  protected panel = signal<Panel>(null);
  protected tab = signal<'buys' | 'waste'>('buys');
  protected message = signal<string | null>(null);
  protected ok = signal(true);
  protected busy = signal(false);

  protected ingId = signal(0);
  protected qty = signal(0);
  protected paid = signal(0);
  protected supplier = signal('');
  protected reason = signal('');
  protected nName = signal('');
  protected nUnit = signal('g');
  protected nStock = signal(0);
  protected nReorder = signal(0);
  protected nCost = signal(0);

  protected shopping = computed(() =>
    this.store.lowStock().map((item) => {
      const buy = Math.max(item.reorderLevel * 3 - item.stock, 0);
      return { item, buy, cost: buy * item.costPerUnit };
    }),
  );
  protected shoppingTotal = computed(() => this.shopping().reduce((s, x) => s + x.cost, 0));
  protected weekSpend = computed(() => {
    const since = Date.now() - 7 * 24 * 3600 * 1000;
    return this.store.purchases()
      .filter((p) => new Date(p.createdAt).getTime() >= since)
      .reduce((s, p) => s + p.totalCost, 0);
  });

  protected unitOf(id: number) { return this.store.ingredients().find((i) => i.id === id)?.unit ?? ''; }
  protected level(i: Ingredient) { return i.stock <= i.reorderLevel ? 'low' : i.stock <= i.reorderLevel * 1.5 ? 'mid' : 'ok'; }
  protected label(i: Ingredient) { const l = this.level(i); return l === 'low' ? 'Reorder now' : l === 'mid' ? 'Getting low' : 'Good'; }
  protected pct(i: Ingredient) { return Math.min(100, Math.max(3, (i.stock / Math.max(i.reorderLevel * 3, 1)) * 100)); }

  protected open(p: Panel) {
    this.message.set(null);
    this.qty.set(0); this.paid.set(0); this.supplier.set(''); this.reason.set('');
    if (!this.ingId() && this.store.ingredients().length) this.ingId.set(this.store.ingredients()[0].id);
    this.panel.set(p);
  }

  protected restock(i: Ingredient) {
    this.open('buy');
    this.ingId.set(i.id);
    this.qty.set(Math.max(Math.round(i.reorderLevel * 3 - i.stock), 1));
  }

  protected async submit() {
    this.busy.set(true);
    try {
      const p = this.panel();
      if (p === 'buy') {
        await this.store.buy({ ingredientId: this.ingId(), quantity: this.qty(), totalCost: this.paid(), supplier: this.supplier() });
        this.done('Purchase recorded. Stock and average cost are updated.');
      } else if (p === 'waste') {
        await this.store.logWaste({ ingredientId: this.ingId(), quantity: this.qty(), reason: this.reason() });
        this.done('Waste logged and taken off the shelf.');
      } else if (p === 'new') {
        await this.store.saveIngredient(null, {
          name: this.nName(), unit: this.nUnit(), stock: this.nStock(),
          reorderLevel: this.nReorder(), costPerUnit: this.nCost(),
        });
        this.nName.set(''); this.nStock.set(0); this.nReorder.set(0); this.nCost.set(0);
        this.done('Ingredient added.');
      }
    } catch (e) {
      this.ok.set(false);
      this.message.set(this.store.message(e));
    } finally {
      this.busy.set(false);
    }
  }

  private done(text: string) { this.ok.set(true); this.message.set(text); this.panel.set(null); }
}
