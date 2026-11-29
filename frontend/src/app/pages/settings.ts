import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Settings, SettingsValues } from '../settings';
import { Icon } from '../icon';

@Component({
  selector: 'app-settings',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head"><h1>Settings</h1></header>

    <div class="settings-grid">
      <section class="card">
        <h2>Restaurant information</h2>
        <label class="field">Restaurant name
          <input [value]="form().name" (input)="patch({ name: $any($event.target).value })" />
        </label>
        <label class="field">Tagline shown under the name
          <input [value]="form().tagline" (input)="patch({ tagline: $any($event.target).value })" />
        </label>
        <label class="field">Your name (used in the greeting)
          <input [value]="form().owner" (input)="patch({ owner: $any($event.target).value })" />
        </label>
        <label class="field">Dashboard photo link (optional)
          <input [value]="form().banner" placeholder="https://…" (input)="patch({ banner: $any($event.target).value })" />
        </label>
      </section>

      <section class="card">
        <h2>Dashboard notice</h2>
        <p class="muted">A short note for the team, shown on the dashboard. Good for the daily special or a reminder.</p>
        <label class="field">Title
          <input [value]="form().noticeTitle" (input)="patch({ noticeTitle: $any($event.target).value })" />
        </label>
        <label class="field">Message
          <textarea rows="4" [value]="form().noticeText" (input)="patch({ noticeText: $any($event.target).value })"></textarea>
        </label>
      </section>

      <section class="card">
        <h2>On this device</h2>
        <p class="muted">Kaffeion keeps a copy of your latest data and the open order in this browser so pages load instantly. Clearing it is safe; everything is reloaded from the server.</p>
        <div class="actions"><button class="btn ghost" (click)="clear()">Clear saved data</button></div>
      </section>
    </div>

    <div class="save-bar">
      @if (saved()) { <span class="saved">Saved</span> }
      <button class="btn orange" (click)="save()"><app-icon name="check" [size]="16" /> Save changes</button>
    </div>
  `,
})
export class SettingsPage {
  private settings = inject(Settings);
  protected form = signal<SettingsValues>({ ...this.settings.values() });
  protected saved = signal(false);

  protected patch(p: Partial<SettingsValues>) { this.form.update((f) => ({ ...f, ...p })); }

  protected save() {
    this.settings.save(this.form());
    this.form.set({ ...this.settings.values() });
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }

  protected clear() {
    try {
      localStorage.removeItem('kaffeion.snapshot.v2');
      localStorage.removeItem('kaffeion.cart');
    } catch { /* ignore */ }
    location.reload();
  }
}
