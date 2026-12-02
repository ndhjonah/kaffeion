import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API } from './store';
import { SettingsValues } from './models';

const KEY = 'kaffeion.settings';

const DEFAULTS: SettingsValues = {
  name: 'Kaffeion',
  tagline: 'Restaurant Manager',
  owner: 'Admin',
  banner: '',
  noticeTitle: 'Today’s special',
  noticeText: 'Write today’s offer or a note for the team here. You can change it in Settings.',
};

// Name, greeting and dashboard notice. They live in the database; the browser only keeps a copy so the page paints at once.
@Injectable({ providedIn: 'root' })
export class Settings {
  private http = inject(HttpClient);
  readonly values = signal<SettingsValues>({ ...DEFAULTS });

  constructor() {
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      this.values.set({ ...DEFAULTS, ...cached });
    } catch { /* ignore a corrupt value */ }
  }

  async load() {
    try {
      this.apply(await firstValueFrom(this.http.get<SettingsValues>(`${API}/settings`)));
    } catch { /* offline: keep the cached copy */ }
  }

  async save(next: SettingsValues) {
    this.apply(await firstValueFrom(this.http.put<SettingsValues>(`${API}/settings`, next)));
  }

  private apply(v: SettingsValues) {
    this.values.set(v);
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ }
  }
}
