import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Store } from '../store';
import { Icon } from '../icon';
import { MenuItem } from '../models';
import { colorAt } from '../ui';

interface Row { ingredientId: number; quantity: number; }

@Component({
  selector: 'app-recipes',
  imports: [CurrencyPipe, DecimalPipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head"><h1>Dish <em>recipes</em></h1>
      <p class="muted">What goes into each dish. Orders use these amounts to take stock off the shelf.</p></header>
    @if (message(); as m) { <p class="notice" [class.bad]="!ok()">{{ m }}</p> }

    <div class="recipes">
      <section class="card list">
        @for (m of store.menu(); track m.id) {
          <button class="pick" [class.on]="selectedId() === m.id" [style.--c]="color(m.category.id)" (click)="select(m)">
            <i class="dot"></i>
            <span><b>{{ m.name }}</b>
              <small>{{ m.recipe.length ? m.recipe.length + ' ingredients' : 'No recipe yet' }}</small></span>
          </button>
        }
      </section>

      <section class="card editor">
        @if (selected(); as m) {
          <h2>{{ m.name }}</h2>
          <div class="calc">
            <div><small>Cost per portion</small><b>{{ cost() | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
            <div><small>Selling price</small><b>{{ m.price | currency: 'UGX' : 'code' : '1.0-0' }}</b></div>
            <div><small>Margin</small>
              <b [class.bad-text]="margin() < 50">{{ margin() | number: '1.0-0' }}%</b></div>
            <div><small>Portions in stock</small><b>{{ canMake() === null ? '—' : canMake() }}</b></div>
          </div>

          @for (r of rows(); track $index) {
            <div class="recipe-row">
              <select (change)="setIngredient($index, +$any($event.target).value)">
                @for (i of store.ingredients(); track i.id) {
                  <option [value]="i.id" [selected]="i.id === r.ingredientId">{{ i.name }}</option>
                }
              </select>
              <input type="number" min="0" step="any" [value]="r.quantity"
                     (input)="setQuantity($index, +$any($event.target).value)" />
              <span class="unit">{{ unit(r.ingredientId) }}</span>
              <span class="cost">{{ lineCost(r) | currency: 'UGX' : 'code' : '1.0-0' }}</span>
              <button class="btn ghost sm danger" (click)="remove($index)" aria-label="Remove ingredient"><app-icon name="trash" [size]="16" /></button>
            </div>
          } @empty {
            <p class="empty">No ingredients yet. Add the first one to see this dish’s cost.</p>
          }

          <div class="actions">
            <button class="btn ghost" (click)="addRow()" [disabled]="!store.ingredients().length">
              <app-icon name="plus" [size]="16" /> Add ingredient</button>
            <button class="btn primary" [disabled]="saving()" (click)="save(m)">{{ saving() ? 'Saving…' : 'Save recipe' }}</button>
          </div>
          @if (!store.ingredients().length) {
            <p class="hint">Add ingredients in Inventory first, then build recipes from them.</p>
          }
        } @else {
          <p class="empty">Pick a dish on the left to see or edit its recipe.</p>
        }
      </section>
    </div>
  `,
})
export class Recipes {
  protected store = inject(Store);
  protected color = colorAt;
  protected selectedId = signal<number | null>(null);
  protected rows = signal<Row[]>([]);
  protected message = signal<string | null>(null);
  protected ok = signal(true);
  protected saving = signal(false);

  protected selected = computed(() => this.store.menu().find((m) => m.id === this.selectedId()) ?? null);
  private byId = computed(() => new Map(this.store.ingredients().map((i) => [i.id, i])));

  protected cost = computed(() => this.rows().reduce((s, r) => s + this.lineCost(r), 0));
  protected margin = computed(() => {
    const m = this.selected();
    return m && m.price > 0 ? ((m.price - this.cost()) / m.price) * 100 : 0;
  });
  protected canMake = computed<number | null>(() => {
    const rows = this.rows().filter((r) => r.quantity > 0);
    if (!rows.length) return null;
    return Math.max(0, Math.min(...rows.map((r) => Math.floor((this.byId().get(r.ingredientId)?.stock ?? 0) / r.quantity))));
  });

  protected select(m: MenuItem) {
    this.selectedId.set(m.id);
    this.message.set(null);
    this.rows.set(m.recipe.map((r) => ({ ingredientId: r.ingredientId, quantity: r.quantity })));
  }

  protected unit(id: number) { return this.byId().get(id)?.unit ?? ''; }
  protected lineCost(r: Row) { return r.quantity * (this.byId().get(r.ingredientId)?.costPerUnit ?? 0); }

  protected addRow() {
    const used = new Set(this.rows().map((r) => r.ingredientId));
    const next = this.store.ingredients().find((i) => !used.has(i.id)) ?? this.store.ingredients()[0];
    if (next) this.rows.update((l) => [...l, { ingredientId: next.id, quantity: 1 }]);
  }
  protected setIngredient(i: number, id: number) { this.rows.update((l) => l.map((r, k) => (k === i ? { ...r, ingredientId: id } : r))); }
  protected setQuantity(i: number, q: number) { this.rows.update((l) => l.map((r, k) => (k === i ? { ...r, quantity: q } : r))); }
  protected remove(i: number) { this.rows.update((l) => l.filter((_, k) => k !== i)); }

  protected async save(m: MenuItem) {
    const lines = this.rows().filter((r) => r.quantity > 0);
    this.saving.set(true);
    try {
      await this.store.saveRecipe(m.id, lines);
      this.rows.set(lines);
      this.ok.set(true);
      this.message.set(`Recipe for ${m.name} saved.`);
    } catch (e) {
      this.ok.set(false);
      this.message.set(this.store.message(e));
    } finally {
      this.saving.set(false);
    }
  }
}
