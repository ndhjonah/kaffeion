import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', title: 'Dashboard · Kaffeion', loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard) },
  { path: 'pos', title: 'New order · Kaffeion', loadComponent: () => import('./pages/pos').then((m) => m.Pos) },
  { path: 'orders', title: 'Orders · Kaffeion', loadComponent: () => import('./pages/order-list').then((m) => m.OrderList) },
  { path: 'kitchen', title: 'Kitchen · Kaffeion', loadComponent: () => import('./pages/orders').then((m) => m.Orders) },
  { path: 'tables', title: 'Floor · Kaffeion', loadComponent: () => import('./pages/tables').then((m) => m.Tables) },
  { path: 'menu', title: 'Menu · Kaffeion', loadComponent: () => import('./pages/menu').then((m) => m.Menu) },
  { path: 'recipes', title: 'Recipes · Kaffeion', loadComponent: () => import('./pages/recipes').then((m) => m.Recipes) },
  { path: 'inventory', title: 'Inventory · Kaffeion', loadComponent: () => import('./pages/inventory').then((m) => m.Inventory) },
  { path: 'staff', title: 'Staff · Kaffeion', loadComponent: () => import('./pages/staff').then((m) => m.Staff) },
  { path: 'reports', title: 'Reports · Kaffeion', loadComponent: () => import('./pages/reports').then((m) => m.Reports) },
  { path: 'settings', title: 'Settings · Kaffeion', loadComponent: () => import('./pages/settings').then((m) => m.SettingsPage) },
  { path: '**', redirectTo: 'dashboard' },
];
