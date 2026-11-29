export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'SERVED' | 'PAID' | 'CANCELLED';
export type OrderType = 'DINE_IN' | 'TAKEAWAY';
export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';
export type Role = 'MANAGER' | 'CHEF' | 'WAITER' | 'BARISTA' | 'CASHIER' | 'CLEANER';

export interface Category { id: number; name: string; }
export interface RecipeLine { ingredientId: number; ingredientName: string; unit: string; quantity: number; }
export interface MenuItem {
  id: number; name: string; description: string | null; imageUrl: string | null; price: number; category: Category;
  available: boolean; needsCooking: boolean; recipe: RecipeLine[];
  cost: number; canMake: number | null; soldOut: boolean;
}
export interface DiningTable { id: number; name: string; seats: number; status: TableStatus; }
export interface OrderItem { id: number; name: string; unitPrice: number; quantity: number; needsCooking: boolean; }
export interface Order {
  id: number; tableId: number | null; tableName: string | null;
  waiterId: number | null; waiterName: string | null;
  type: OrderType; status: OrderStatus; createdAt: string; total: number; items: OrderItem[];
}
export interface Ingredient {
  id: number; name: string; unit: string; stock: number; reorderLevel: number; costPerUnit: number;
}
export interface Purchase {
  id: number; ingredientId: number; ingredientName: string; unit: string;
  quantity: number; totalCost: number; supplier: string | null; createdAt: string;
}
export interface WasteEntry {
  id: number; ingredientId: number; ingredientName: string; unit: string;
  quantity: number; reason: string | null; createdAt: string;
}
export interface Employee {
  id: number; name: string; role: Role; phone: string | null; hourlyRate: number;
  active: boolean; onShift: boolean; clockedInAt: string | null; hoursThisWeek: number;
}
export interface Stats {
  revenueToday: number; profitToday: number; ordersToday: number; openOrders: number;
  occupiedTables: number; totalTables: number; lowStock: number; staffOnShift: number;
  topItems: { name: string; quantity: number }[];
  salesByHour: { hour: number; amount: number }[];
  topWaiters: { name: string; orders: number; amount: number }[];
}
export interface CreateOrder {
  type: OrderType; tableId: number | null; waiterId: number | null;
  items: { menuItemId: number; quantity: number }[];
}
