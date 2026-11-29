import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { compact, niceScale } from './chart';

const W = 640, H = 260, LEFT = 46, TOP = 18, BOTTOM = 40;

@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="area" viewBox="0 0 640 260" role="img" aria-label="Earnings by item">
      @for (t of ticks(); track t.y) {
        <line class="grid" [attr.x1]="left" x2="630" [attr.y1]="t.y" [attr.y2]="t.y" />
        <text class="yl" [attr.x]="left - 8" [attr.y]="t.y + 4">{{ t.label }}</text>
      }
      @for (b of bars(); track b.label) {
        <rect class="bar-rect" [class.alt]="$odd" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="4">
          <title>{{ b.label }}: {{ b.value }}</title>
        </rect>
        <text class="xl" [attr.x]="b.x + b.w / 2" y="250">{{ b.short }}</text>
      }
    </svg>
  `,
})
export class BarChart {
  data = input.required<{ label: string; value: number }[]>();
  protected left = LEFT;

  private scale = computed(() => niceScale(Math.max(0, ...this.data().map((d) => d.value))));

  protected ticks = computed(() => {
    const { step, max } = this.scale();
    return [0, 1, 2, 3, 4].map((i) => ({
      label: compact(step * i),
      y: H - BOTTOM - ((step * i) / max) * (H - BOTTOM - TOP),
    }));
  });

  protected bars = computed(() => {
    const rows = this.data();
    const max = this.scale().max;
    const slot = (W - LEFT - 10) / Math.max(rows.length, 1);
    const w = Math.min(34, slot * 0.6);
    return rows.map((r, i) => {
      const h = (r.value / max) * (H - BOTTOM - TOP);
      return {
        label: r.label,
        value: r.value,
        short: r.label.length > 9 ? `${r.label.slice(0, 8)}…` : r.label,
        x: LEFT + slot * i + (slot - w) / 2,
        y: H - BOTTOM - h,
        w,
        h,
      };
    });
  });
}
