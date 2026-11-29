import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '../store';
import { Icon } from '../icon';
import { MenuItem } from '../models';
import { colorAt } from '../ui';

interface Form {
  id: number | null; name: string; description: string; imageUrl: string; price: number;
  categoryId: number; available: boolean; needsCooking: boolean;
}

@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, DecimalPipe, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>Menu Management</h1>
      <button class="btn orange" (click)="startNew()"><app-icon name="plus" [size]="16" /> Add Item</button>
    </header>
    @if (message(); as m) { <p class="notice" [class.bad]="!ok()">{{ m }}</p> }

    <div class="menu-admin">
      <section>
        <div class="chips">
          <button class="chip" [class.on]="category() === null" (click)="category.set(null)">All Items</button>
          @for (c of store.categories(); track c.id) {
            <button class="chip" [class.on]="category() === c.id" (click)="category.set(c.id)">{{ c.name }}</button>
          }
        </div>

        <div class="mcards">
          @for (m of items(); track m.id) {
            <button class="mcard" [style.--c]="color(m.category.id)" [class.sel]="draft()?.id === m.id" (click)="select(m)">
              @if (m.imageUrl) { <img class="pic" [src]="m.imageUrl" [alt]="m.name" loading="lazy" /> }
              @else { <span class="pic ph">{{ m.name[0] }}</span> }
              <span class="cap">
                <b>{{ m.name }}</b>
                <span class="row">
                  <span class="price">{{ m.price | currency: 'UGX' : 'code' : '1.0-0' }}</span>
                  <span class="avail-pill" [class.off]="m.soldOut">{{ m.available ? (m.soldOut ? 'Sold out' : 'Active') : 'Hidden' }}</span>
                </span>
              </span>
            </button>
          } @empty {
            <p class="empty">No dishes here yet. Add the first one.</p>
          }
        </div>
      </section>

      <aside class="details">
        @if (draft(); as f) {
          <h2>{{ f.id ? 'Item Details' : 'New Item' }}</h2>
          @if (f.imageUrl) { <img class="detail-pic" [src]="f.imageUrl" [alt]="f.name" /> }
          @else { <div class="detail-pic ph">{{ f.name ? f.name[0] : '+' }}</div> }

          <label>Name <input [value]="f.name" (input)="patch({ name: $any($event.target).value })" /></label>
          <div class="two">
            <label>Price (UGX) <input type="number" min="0" [value]="f.price" (input)="patch({ price: +$any($event.target).value })" /></label>
            <label>Category
              <select (change)="patch({ categoryId: +$any($event.target).value })">
                @for (c of store.categories(); track c.id) {
                  <option [value]="c.id" [selected]="c.id === f.categoryId">{{ c.name }}</option>
                }
              </select>
            </label>
          </div>
          <label>Preparation
            <select (change)="patch({ needsCooking: $any($event.target).value === 'cook' })">
              <option value="cook" [selected]="f.needsCooking">Cooked to order (goes to the kitchen)</option>
              <option value="ready" [selected]="!f.needsCooking">Ready-made (goes straight to serving)</option>
            </select>
          </label>
          <label>Description <input [value]="f.description" (input)="patch({ description: $any($event.target).value })" /></label>
          <label>Photo link (optional) <input [value]="f.imageUrl" placeholder="https://…" (input)="patch({ imageUrl: $any($event.target).value })" /></label>

          <div class="avail">
            <span>Availability</span>
            <button class="switch" [class.on]="f.available" (click)="patch({ available: !f.available })"
                    [attr.aria-label]="f.available ? 'Mark sold out' : 'Put back on sale'"></button>
          </div>

          @if (current(); as c) {
            @if (c.recipe.length) {
              <p class="facts">Cost {{ c.cost | currency: 'UGX' : 'code' : '1.0-0' }} ·
                margin {{ ((c.price - c.cost) / c.price) * 100 | number: '1.0-0' }}% ·
                {{ c.canMake === null ? 'no stock limit' : c.canMake + ' portions left' }}</p>
            } @else {
              <p class="facts">No recipe yet. <a routerLink="/recipes">Add one</a> to see cost and margin.</p>
            }
          }

          <div class="detail-actions">
            <button class="btn orange" [disabled]="!f.name.trim() || f.price <= 0" (click)="save()">{{ f.id ? 'Update' : 'Create' }}</button>
            @if (f.id) { <button class="btn red" (click)="remove()">Delete</button> }
            @else { <button class="btn line" (click)="draft.set(null)">Cancel</button> }
          </div>
        } @else {
          <h2>Item Details</h2>
          <p class="soft">Pick a dish on the left to edit it, or press Add Item to create a new one.</p>
        }
      </aside>
    </div>
  `,
})
export class Menu {
  protected store = inject(Store);
  protected color = colorAt;
  protected category = signal<number | null>(null);
  protected draft = signal<Form | null>(null);
  protected message = signal<string | null>(null);
  protected ok = signal(true);

  protected items = computed(() =>
    this.store.menu().filter((m) => this.category() === null || m.category.id === this.category()));

  protected current = computed(() => {
    const id = this.draft()?.id;
    return id ? this.store.menu().find((m) => m.id === id) ?? null : null;
  });

  protected startNew() {
    this.draft.set({ id: null, name: '', description: '', imageUrl: '', price: 0,
      categoryId: this.category() ?? this.store.categories()[0]?.id ?? 0, available: true, needsCooking: true });
  }

  protected select(m: MenuItem) {
    this.message.set(null);
    this.draft.set({ id: m.id, name: m.name, description: m.description ?? '', imageUrl: m.imageUrl ?? '',
      price: m.price, categoryId: m.category.id, available: m.available, needsCooking: m.needsCooking });
  }

  protected patch(p: Partial<Form>) { this.draft.update((f) => (f ? { ...f, ...p } : f)); }

  protected async save() {
    const f = this.draft();
    if (!f) return;
    await this.run(async () => {
      await this.store.saveMenuItem(f.id, f);
      if (!f.id) this.draft.set(null);
    }, f.id ? `${f.name} updated.` : `${f.name} added to the menu.`);
  }

  protected async remove() {
    const c = this.current();
    if (!c || !confirm(`Delete “${c.name}”? Past orders keep their records.`)) return;
    await this.run(async () => {
      await this.store.deleteMenuItem(c);
      this.draft.set(null);
    }, `${c.name} deleted.`);
  }

  private async run(fn: () => Promise<void>, done: string) {
    try { await fn(); this.ok.set(true); this.message.set(done); }
    catch (e) { this.ok.set(false); this.message.set(this.store.message(e)); }
  }
}
