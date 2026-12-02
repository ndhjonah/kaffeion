import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Store } from './store';
import { Settings } from './settings';
import { Icon } from './icon';
import { initials } from './ui';

interface NavItem { path: string; label: string; icon: string; }

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'onKey($event)' },
  template: `
    <div class="shell">
      <aside class="side">
        <a class="brand" routerLink="/dashboard">
          <app-icon name="kitchen" [size]="38" />
          <b>{{ settings.values().name }}</b>
          <small>{{ settings.values().tagline }}</small>
        </a>

        <nav>
          @for (n of links; track n.path) {
            <a [routerLink]="n.path" routerLinkActive="on">
              <app-icon [name]="n.icon" [size]="19" />
              <span class="lbl">{{ n.label }}</span>
              @if (badge(n.path); as b) { <span class="count">{{ b }}</span> }
            </a>
          }
        </nav>

        <div class="side-foot">
          @if (store.onShift().length) {
            <div class="crew">
              <small>On shift</small>
              <span class="faces">
                @for (e of store.onShift(); track e.id) {
                  <span class="avatar sm" [title]="e.name">{{ initials(e.name) }}</span>
                }
              </span>
            </div>
          }
          <div class="me">
            <span class="avatar">{{ settings.values().owner[0] }}</span>
            <span class="who"><b>{{ settings.values().owner }}</b><small>{{ settings.values().tagline }}</small></span>
          </div>
        </div>
      </aside>

      <div class="content">
        <header class="top">
          <button class="searchbar" (click)="toggle()">
            <app-icon name="search" [size]="18" /> Search anything…
            <kbd>Ctrl K</kbd>
          </button>
          <span class="live" [class.off]="!!store.error()"><i></i>{{ store.error() ? 'Offline' : 'Live' }}</span>
          <span class="today">{{ now | date: 'EEE, d MMM' }}</span>
          <button class="icon-btn" [class.ping]="ping()" (click)="bellClick()" aria-label="Notifications">
            <app-icon name="bell" [size]="20" />
            @if (store.alerts().count) { <span class="dot-count">{{ store.alerts().count }}</span> }
          </button>
          <button class="icon-btn" (click)="fullscreen()" aria-label="Full screen"><app-icon name="expand" [size]="20" /></button>

          @if (bell()) {
            <div class="shade" (click)="bell.set(false)"></div>
            <div class="dropdown">
              <h3>Alerts</h3>
              @for (a of store.alerts().items; track a.title) {
                <button (click)="go(a.path); bell.set(false)"><b>{{ a.title }}</b><small>{{ a.text }}</small></button>
              } @empty {
                <p class="empty">Nothing needs you right now.</p>
              }
            </div>
          }
        </header>

        <main class="main">
          @if (store.error(); as e) { <div class="banner">{{ e }}</div> }
          @if (store.loaded()) {
            <router-outlet />
          } @else if (!store.error()) {
            <div class="skeleton-page">
              <div class="sk sk-title"></div>
              <div class="sk-row"><div class="sk"></div><div class="sk"></div><div class="sk"></div></div>
            </div>
          }
        </main>
      </div>
    </div>

    @if (open()) {
      <div class="overlay" (click)="open.set(false)">
        <div class="palette" (click)="$event.stopPropagation()">
          <input #q placeholder="Where do you want to go?" [value]="query()"
                 (input)="query.set($any($event.target).value)" />
          @for (n of results(); track n.path) {
            <button (click)="go(n.path)">
              <span class="ico"><app-icon [name]="n.icon" [size]="16" /></span> {{ n.label }}
            </button>
          } @empty {
            <p class="empty pad">No page matches “{{ query() }}”.</p>
          }
        </div>
      </div>
    }
  `,
})
export class App {
  protected store = inject(Store);
  protected settings = inject(Settings);
  private router = inject(Router);

  protected now = new Date();
  protected links: NavItem[] = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/pos', label: 'New order', icon: 'pos' },
    { path: '/orders', label: 'Orders', icon: 'orders' },
    { path: '/kitchen', label: 'Kitchen', icon: 'kitchen' },
    { path: '/tables', label: 'Tables', icon: 'floor' },
    { path: '/menu', label: 'Menu', icon: 'menu' },
    { path: '/recipes', label: 'Recipes', icon: 'recipes' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
    { path: '/staff', label: 'Staff', icon: 'staff' },
    { path: '/reports', label: 'Reports', icon: 'reports' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ];

  protected open = signal(false);
  protected bell = signal(false);
  protected query = signal('');
  protected results = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.links.filter((n) => !q || n.label.toLowerCase().includes(q));
  });
  private q = viewChild<ElementRef<HTMLInputElement>>('q');

  // rings for a few seconds when a new order or ready dish reaches the kitchen
  protected ping = signal(false);
  private lastKitchen = 0;

  protected initials = initials;

  constructor() {
    this.store.init();
    this.settings.load();
    effect(() => this.q()?.nativeElement.focus());
    effect(() => {
      const kitchen = this.store.alerts().kitchen;
      if (kitchen > this.lastKitchen) {
        this.ping.set(true);
        setTimeout(() => this.ping.set(false), 3000);
      }
      this.lastKitchen = kitchen;
    });
  }

  // with orders waiting the bell goes straight to the kitchen, otherwise it lists the other alerts
  protected bellClick() {
    if (this.store.alerts().kitchen > 0) this.go('/kitchen');
    else this.bell.update((v) => !v);
  }

  protected badge(path: string): number | null {
    const n = path === '/kitchen' ? this.store.stats()?.pendingOrders ?? 0
      : path === '/inventory' ? this.store.lowStock().length : 0;
    return n || null;
  }

  protected toggle() { this.query.set(''); this.open.update((v) => !v); }

  protected go(path: string) { this.open.set(false); this.router.navigateByUrl(path); }

  protected fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  protected onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.toggle(); }
    else if (e.key === 'Escape') { this.open.set(false); this.bell.set(false); }
    else if (e.key === 'Enter' && this.open() && this.results().length) this.go(this.results()[0].path);
  }
}
