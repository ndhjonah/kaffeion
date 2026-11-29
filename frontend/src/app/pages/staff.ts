import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Store } from '../store';
import { Icon } from '../icon';
import { Employee, Role } from '../models';
import { ROLES, ROLE_COLOR, ROLE_LABEL, initials } from '../ui';

interface Form { id: number | null; name: string; role: Role; phone: string; hourlyRate: number; active: boolean; }

@Component({
  selector: 'app-staff',
  imports: [CurrencyPipe, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <h1>Our <em>team</em></h1>
      <button class="btn primary" (click)="startNew()"><app-icon name="plus" [size]="16" /> Add employee</button>
    </header>
    @if (message(); as m) { <p class="notice bad">{{ m }}</p> }

    <section class="chips-row">
      <div class="stat" style="--c:#FF8C0A"><strong>{{ store.onShift().length }}</strong><span>on shift now</span></div>
      <div class="stat" style="--c:#FF8C0A"><strong>{{ totalHours() }}</strong><span>hours this week</span></div>
      <div class="stat" style="--c:#FF8C0A"><strong>{{ labour() | currency: 'UGX' : 'code' : '1.0-0' }}</strong><span>labour cost this week</span></div>
    </section>

    @if (form(); as f) {
      <section class="card form">
        <h2>{{ f.id ? 'Edit employee' : 'New employee' }}</h2>
        <div class="fields">
          <label>Name <input [value]="f.name" (input)="patch({ name: $any($event.target).value })" /></label>
          <label>Role
            <select (change)="patch({ role: $any($event.target).value })">
              @for (r of roles; track r) { <option [value]="r" [selected]="r === f.role">{{ label[r] }}</option> }
            </select></label>
          <label>Phone <input [value]="f.phone" (input)="patch({ phone: $any($event.target).value })" /></label>
          <label>Hourly pay (UGX) <input type="number" min="0" [value]="f.hourlyRate" (input)="patch({ hourlyRate: +$any($event.target).value })" /></label>
          <label>Status
            <select (change)="patch({ active: $any($event.target).value === 'yes' })">
              <option value="yes" [selected]="f.active">Active</option>
              <option value="no" [selected]="!f.active">No longer working here</option>
            </select></label>
        </div>
        <div class="actions">
          <button class="btn ghost" (click)="form.set(null)">Cancel</button>
          <button class="btn primary" [disabled]="!f.name.trim()" (click)="save()">Save employee</button>
        </div>
      </section>
    }

    <div class="crew-grid">
      @for (e of store.employees(); track e.id) {
        <article class="person" [class.inactive]="!e.active" [style.--c]="roleColor[e.role]">
          <span class="avatar" [style.--c]="roleColor[e.role]">{{ initials(e.name) }}</span>
          <div class="info">
            <b>{{ e.name }}</b>
            <span class="role">{{ label[e.role] }}</span>
            <small>{{ e.phone || 'No phone saved' }}</small>
          </div>
          <div class="state">
            @if (!e.active) { <span class="pill off">Left</span> }
            @else if (e.onShift) { <span class="pill on">On shift since {{ e.clockedInAt | date: 'HH:mm' }}</span> }
            @else { <span class="pill">Off shift</span> }
            <small>{{ e.hoursThisWeek }} h this week</small>
          </div>
          <div class="buttons">
            @if (e.active) {
              @if (e.onShift) { <button class="btn ghost sm" (click)="clock(e, 'out')">Clock out</button> }
              @else { <button class="btn primary sm" (click)="clock(e, 'in')">Clock in</button> }
            }
            <button class="btn ghost sm" (click)="edit(e)">Edit</button>
          </div>
        </article>
      } @empty {
        <p class="empty">No employees yet. Add your first team member.</p>
      }
    </div>
  `,
})
export class Staff {
  protected store = inject(Store);
  protected roles = ROLES;
  protected label = ROLE_LABEL;
  protected roleColor = ROLE_COLOR;
  protected initials = initials;
  protected form = signal<Form | null>(null);
  protected message = signal<string | null>(null);

  protected totalHours = computed(() =>
    Math.round(this.store.employees().reduce((s, e) => s + e.hoursThisWeek, 0) * 10) / 10);
  protected labour = computed(() =>
    this.store.employees().reduce((s, e) => s + e.hoursThisWeek * e.hourlyRate, 0));

  protected startNew() { this.form.set({ id: null, name: '', role: 'WAITER', phone: '', hourlyRate: 0, active: true }); }
  protected edit(e: Employee) {
    this.form.set({ id: e.id, name: e.name, role: e.role, phone: e.phone ?? '', hourlyRate: e.hourlyRate, active: e.active });
  }
  protected patch(p: Partial<Form>) { this.form.update((f) => (f ? { ...f, ...p } : f)); }

  protected async save() {
    const f = this.form();
    if (!f) return;
    try { await this.store.saveEmployee(f.id, f); this.form.set(null); this.message.set(null); }
    catch (e) { this.message.set(this.store.message(e)); }
  }

  protected async clock(e: Employee, dir: 'in' | 'out') {
    try { await this.store.clock(e, dir); this.message.set(null); }
    catch (err) { this.message.set(this.store.message(err)); }
  }
}
