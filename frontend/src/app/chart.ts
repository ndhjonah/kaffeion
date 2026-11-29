export interface Plot {
  line: string;
  area: string;
  points: { x: number; y: number }[];
}

// Round the top of an axis up to a tidy number, split into equal steps.
export function niceScale(value: number, ticks = 4) {
  const raw = Math.max(value, 1) / ticks;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
  return { step, max: step * ticks };
}

// 15000 -> 15k, 1200000 -> 1.2M
export function compact(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return `${Math.round(n)}`;
}

// Smooth line and filled area for the values, drawn inside the given box.
export function plotArea(values: number[], max: number, x0: number, y0: number, x1: number, y1: number): Plot {
  if (!values.length) return { line: '', area: '', points: [] };
  const step = values.length > 1 ? (x1 - x0) / (values.length - 1) : 0;
  const points = values.map((v, i) => ({ x: x0 + i * step, y: y1 - (v / max) * (y1 - y0) }));

  let line = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const mid = (a.x + b.x) / 2;
    line += ` C${mid},${a.y} ${mid},${b.y} ${b.x},${b.y}`;
  }
  const last = points[points.length - 1];
  const area = `${line} L${last.x},${y1} L${points[0].x},${y1} Z`;
  return { line, area, points };
}
