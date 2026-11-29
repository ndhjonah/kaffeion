import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Store } from '../store';
import { DiningTable, TableStatus } from '../models';

@Component({
  selector: 'app-tables',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>The <em>floor</em></h1>
      <form class="inline" (submit)="$event.preventDefault(); add(name.value, +seats.value); name.value = ''">
        <input #name placeholder="Table name" required />
        <input #seats type="number" min="1" value="2" aria-label="Seats" />
        <button class="btn primary">Add table</button>
      </form>
    </header>
    @if (message(); as m) { <p class="notice bad">{{ m }}</p> }
    <div class="floor">
      @for (t of store.tables(); track t.id) {
        <article class="table {{ t.status }}">
          <h2>{{ t.name }}</h2>
          <small>{{ t.seats }} seats</small>
          @if (tab(t); as due) {
            <p class="due">Open tab: {{ due | currency: 'UGX' : 'code' : '1.0-0' }}</p>
          }
          <div class="seg small">
            @for (s of statuses; track s.value) {
              <button [class.on]="t.status === s.value" (click)="set(t, s.value)">{{ s.label }}</button>
            }
          </div>
        </article>
      } @empty {
        <p class="empty">No tables yet. Add your first one above.</p>
      }
    </div>
  `,
})
export class Tables {
  protected store = inject(Store);
  protected message = signal<string | null>(null);
  protected statuses: { value: TableStatus; label: string }[] = [
    { value: 'AVAILABLE', label: 'Free' },
    { value: 'OCCUPIED', label: 'Taken' },
    { value: 'RESERVED', label: 'Reserved' },
  ];

  protected tab(t: DiningTable): number {
    return this.store.activeOrders().filter((o) => o.tableId === t.id).reduce((s, o) => s + o.total, 0);
  }

  protected async add(name: string, seats: number) {
    try { await this.store.addTable(name.trim(), seats || 2); this.message.set(null); }
    catch (e) { this.message.set(this.store.message(e)); }
  }

  protected async set(t: DiningTable, s: TableStatus) {
    try { await this.store.setTableStatus(t, s); this.message.set(null); }
    catch (e) { this.message.set(this.store.message(e)); }
  }
}
