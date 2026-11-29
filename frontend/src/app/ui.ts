export const PALETTE = ['#FF8C0A', '#13233B', '#3D4F6B', '#FFB067'];
export const colorAt = (i: number) => PALETTE[Math.abs(i) % PALETTE.length];

// roles share one colour on purpose; the label says which role it is
export const ROLE_COLOR: Record<string, string> = {
  MANAGER: '#FF8C0A', CHEF: '#FF8C0A', WAITER: '#FF8C0A',
  BARISTA: '#FF8C0A', CASHIER: '#FF8C0A', CLEANER: '#FF8C0A',
};
export const ROLE_LABEL: Record<string, string> = {
  MANAGER: 'Manager', CHEF: 'Chef', WAITER: 'Waiter',
  BARISTA: 'Barista', CASHIER: 'Cashier', CLEANER: 'Cleaner',
};
export const ROLES = Object.keys(ROLE_LABEL);

export const STATUS_LABEL: Record<string, string> = {
  NEW: 'Pending', PREPARING: 'Preparing', READY: 'Ready', SERVED: 'Served', PAID: 'Paid', CANCELLED: 'Cancelled',
};

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

// 18.000 -> 18, 0.250 -> 0.25
export const num = (n: number) => `${+Number(n).toFixed(3)}`;

export function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

export function hourLabel(h: number): string {
  return h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`;
}
