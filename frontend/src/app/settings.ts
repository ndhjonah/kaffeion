import { Injectable, signal } from '@angular/core';

const KEY = 'kaffeion.settings';

export interface SettingsValues {
  name: string;
  tagline: string;
  owner: string;
  banner: string;
  noticeTitle: string;
  noticeText: string;
}

const DEFAULTS: SettingsValues = {
  name: 'Kaffeion',
  tagline: 'Restaurant Manager',
  owner: 'Admin',
  banner: '',
  noticeTitle: 'Today’s special',
  noticeText: 'Write today’s offer or a note for the team here. You can change it in Settings.',
};

// Branding and the dashboard notice. Kept in the browser only.
@Injectable({ providedIn: 'root' })
export class Settings {
  readonly values = signal<SettingsValues>({ ...DEFAULTS });

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      this.values.set({ ...DEFAULTS, ...saved });
    } catch { /* ignore a corrupt value */ }
  }

  save(next: SettingsValues) {
    const clean = { ...next } as SettingsValues;
    for (const k of Object.keys(DEFAULTS) as (keyof SettingsValues)[]) {
      clean[k] = (clean[k] ?? '').trim();
      if (!clean[k] && k !== 'banner') clean[k] = DEFAULTS[k];
    }
    this.values.set(clean);
    try { localStorage.setItem(KEY, JSON.stringify(clean)); } catch { /* storage unavailable */ }
  }
}
