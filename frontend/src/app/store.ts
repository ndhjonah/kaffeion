import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  Alerts, Category, CreateOrder, DiningTable, Employee, Ingredient, InventorySummary, MenuItem, Order,
  OrderPage, OrderStatus, Purchase, Role, StaffSummary, Stats, TableStatus, WasteEntry,
} from './models';

export const API = 'http://localhost:8080/api';
const SNAPSHOT_KEY = 'kaffeion.snapshot.v3';

// Shared copy of the restaurant data. Pages read the signals, so switching pages needs no request.
// The last snapshot is kept in localStorage so a refresh paints straight away, then fresh data replaces it.
@Injectable({ providedIn: 'root' })
export class Store {
  private http = inject(HttpClient);

  readonly categories = signal<Category[]>([]);
  readonly menu = signal<MenuItem[]>([]);
  readonly tables = signal<DiningTable[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly ingredients = signal<Ingredient[]>([]);
  readonly purchases = signal<Purchase[]>([]);
  readonly waste = signal<WasteEntry[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly stats = signal<Stats | null>(null);
  readonly alerts = signal<Alerts>({ count: 0, kitchen: 0, items: [] });
  readonly inventory = signal<InventorySummary>({ shopping: [], shoppingTotal: 0, weekSpend: 0 });
  readonly staff = signal<StaffSummary>({ onShift: 0, totalHours: 0, labourCost: 0 });
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);

  // the server only sends orders that are still in progress
  readonly activeOrders = computed(() => this.orders());
  readonly lowStock = computed(() => this.ingredients().filter((i) => i.level === 'LOW'));
  readonly onShift = computed(() => this.employees().filter((e) => e.active && e.onShift));

  private started = false;

  constructor() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        this.categories.set(s.categories ?? []);
        this.menu.set(s.menu ?? []);
        this.tables.set(s.tables ?? []);
        this.orders.set(s.orders ?? []);
        this.ingredients.set(s.ingredients ?? []);
        this.purchases.set(s.purchases ?? []);
        this.waste.set(s.waste ?? []);
        this.employees.set(s.employees ?? []);
        this.stats.set(s.stats ?? null);
        this.alerts.set(s.alerts ?? this.alerts());
        this.inventory.set(s.inventory ?? this.inventory());
        this.staff.set(s.staff ?? this.staff());
        this.loaded.set(true);
      }
    } catch { /* ignore a corrupt snapshot */ }
  }

  init() {
    if (this.started) return;
    this.started = true;
    this.refreshAll();
    setInterval(() => this.refreshLive(), 8000);
  }

  private get<T>(path: string) { return firstValueFrom(this.http.get<T>(`${API}${path}`)); }

  async refreshAll() {
    try {
      const [categories, purchases, waste] = await Promise.all([
        this.get<Category[]>('/categories'),
        this.get<Purchase[]>('/purchases'),
        this.get<WasteEntry[]>('/waste'),
      ]);
      this.categories.set(categories);
      this.purchases.set(purchases);
      this.waste.set(waste);
      await this.loadLive();
      this.loaded.set(true);
      this.error.set(null);
      this.saveSnapshot();
    } catch {
      this.error.set('Can’t reach the server. Check that the backend is running on port 8080.');
    }
  }

  async refreshLive() {
    try {
      await this.loadLive();
      this.error.set(null);
      this.saveSnapshot();
    } catch {
      this.error.set('Can’t reach the server. Showing the last data we have.');
    }
  }

  private async loadLive() {
    const [menu, tables, orders, ingredients, employees, stats, alerts, inventory, staff] = await Promise.all([
      this.get<MenuItem[]>('/menu'),
      this.get<DiningTable[]>('/tables'),
      this.get<Order[]>('/orders/active'),
      this.get<Ingredient[]>('/ingredients'),
      this.get<Employee[]>('/employees'),
      this.get<Stats>('/stats'),
      this.get<Alerts>('/alerts'),
      this.get<InventorySummary>('/inventory/summary'),
      this.get<StaffSummary>('/employees/summary'),
    ]);
    this.menu.set(menu);
    this.tables.set(tables);
    this.orders.set(orders);
    this.ingredients.set(ingredients);
    this.employees.set(employees);
    this.stats.set(stats);
    this.alerts.set(alerts);
    this.inventory.set(inventory);
    this.staff.set(staff);
  }

  // orders
  async placeOrder(req: CreateOrder): Promise<Order> {
    const order = await firstValueFrom(this.http.post<Order>(`${API}/orders`, req));
    this.orders.update((list) => [order, ...list]);
    this.refreshLive(); // stock and availability just changed
    return order;
  }

  async setOrderStatus(order: Order, status: OrderStatus) {
    const previous = this.orders();
    this.orders.update((l) => l.map((o) => (o.id === order.id ? { ...o, status } : o)));
    try {
      const saved = await firstValueFrom(
        this.http.patch<Order>(`${API}/orders/${order.id}/status`, { status }),
      );
      // paid and cancelled orders leave the active list
      const stillActive = !['PAID', 'CANCELLED'].includes(saved.status);
      this.orders.update((l) => l.flatMap((o) => (o.id !== saved.id ? [o] : stillActive ? [saved] : [])));
      this.refreshLive();
    } catch (e) {
      this.orders.set(previous);
      throw e;
    }
  }

  // one page of the order history, filtered and counted by the server
  orderPage(status: OrderStatus | 'ALL', page: number, size = 15) {
    const query = `page=${page}&size=${size}` + (status === 'ALL' ? '' : `&status=${status}`);
    return this.get<OrderPage>(`/orders?${query}`);
  }

  // menu and recipes
  async saveMenuItem(id: number | null, body: {
    name: string; description: string; imageUrl: string; price: number; categoryId: number;
    available: boolean; needsCooking: boolean;
  }) {
    const saved = id
      ? await firstValueFrom(this.http.put<MenuItem>(`${API}/menu/${id}`, body))
      : await firstValueFrom(this.http.post<MenuItem>(`${API}/menu`, body));
    this.menu.update((l) => (id ? l.map((m) => (m.id === id ? saved : m)) : [...l, saved]));
    this.saveSnapshot();
  }

  async toggleAvailable(item: MenuItem) {
    await this.saveMenuItem(item.id, {
      name: item.name, description: item.description ?? '', imageUrl: item.imageUrl ?? '', price: item.price,
      categoryId: item.category.id, available: !item.available, needsCooking: item.needsCooking,
    });
  }

  async deleteMenuItem(item: MenuItem) {
    await firstValueFrom(this.http.delete(`${API}/menu/${item.id}`));
    this.menu.update((l) => l.filter((m) => m.id !== item.id));
    this.saveSnapshot();
  }

  async saveRecipe(menuId: number, lines: { ingredientId: number; quantity: number }[]) {
    const saved = await firstValueFrom(
      this.http.put<MenuItem>(`${API}/menu/${menuId}/recipe`, lines),
    );
    this.menu.update((l) => l.map((m) => (m.id === saved.id ? saved : m)));
    this.saveSnapshot();
  }

  // inventory
  async saveIngredient(id: number | null, body: {
    name: string; unit: string; stock: number; reorderLevel: number; costPerUnit: number;
  }) {
    const saved = id
      ? await firstValueFrom(this.http.put<Ingredient>(`${API}/ingredients/${id}`, body))
      : await firstValueFrom(this.http.post<Ingredient>(`${API}/ingredients`, body));
    this.ingredients.update((l) => (id ? l.map((i) => (i.id === id ? saved : i)) : [...l, saved]));
    this.refreshLive();
  }

  async buy(body: { ingredientId: number; quantity: number; totalCost: number; supplier: string }) {
    const p = await firstValueFrom(this.http.post<Purchase>(`${API}/purchases`, body));
    this.purchases.update((l) => [p, ...l]);
    this.refreshLive();
  }

  async logWaste(body: { ingredientId: number; quantity: number; reason: string }) {
    const w = await firstValueFrom(this.http.post<WasteEntry>(`${API}/waste`, body));
    this.waste.update((l) => [w, ...l]);
    this.refreshLive();
  }

  // staff
  async saveEmployee(id: number | null, body: {
    name: string; role: Role; phone: string; hourlyRate: number; active: boolean;
  }) {
    const saved = id
      ? await firstValueFrom(this.http.put<Employee>(`${API}/employees/${id}`, body))
      : await firstValueFrom(this.http.post<Employee>(`${API}/employees`, body));
    this.employees.update((l) => (id ? l.map((e) => (e.id === id ? saved : e)) : [...l, saved]));
    this.refreshLive();
  }

  async clock(e: Employee, direction: 'in' | 'out') {
    const saved = await firstValueFrom(
      this.http.post<Employee>(`${API}/employees/${e.id}/clock-${direction}`, {}),
    );
    this.employees.update((l) => l.map((x) => (x.id === saved.id ? saved : x)));
    this.refreshLive();
  }

  // tables
  async addTable(name: string, seats: number) {
    const t = await firstValueFrom(this.http.post<DiningTable>(`${API}/tables`, { name, seats }));
    this.tables.update((l) => [...l, t]);
    this.saveSnapshot();
  }

  async setTableStatus(table: DiningTable, status: TableStatus) {
    const t = await firstValueFrom(
      this.http.patch<DiningTable>(`${API}/tables/${table.id}/status`, { status }),
    );
    this.tables.update((l) => l.map((x) => (x.id === t.id ? t : x)));
    this.refreshLive();
  }

  // readable message from a failed request
  message(e: unknown): string {
    const err = e as { error?: { detail?: string; message?: string }; status?: number };
    return err?.error?.detail ?? err?.error?.message ??
      (err?.status === 0 ? 'Can’t reach the server.' : 'Something went wrong. Try again.');
  }

  private saveSnapshot() {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
        categories: this.categories(), menu: this.menu(), tables: this.tables(),
        orders: this.orders(), ingredients: this.ingredients(), purchases: this.purchases(),
        waste: this.waste(), employees: this.employees(), stats: this.stats(),
        alerts: this.alerts(), inventory: this.inventory(), staff: this.staff(),
      }));
    } catch { /* storage full or unavailable */ }
  }
}
