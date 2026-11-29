import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { compact, niceScale, plotArea } from './chart';
import { hourLabel } from './ui';

const W = 640, H = 260, LEFT = 46, RIGHT = 18, TOP = 18, BOTTOM = 34;

@Component({
  selector: 'app-sales-chart',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart-box">
      <svg class="area" viewBox="0 0 640 260" role="img" aria-label="Sales by hour">
        <defs>
          <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#FF8C0A" stop-opacity=".35" />
            <stop offset="1" stop-color="#FF8C0A" stop-opacity="0" />
          </linearGradient>
        </defs>
        @for (t of ticks(); track t.y) {
          <line class="grid" [attr.x1]="left" x2="622" [attr.y1]="t.y" [attr.y2]="t.y" />
          <text class="yl" [attr.x]="left - 8" [attr.y]="t.y + 4">{{ t.label }}</text>
        }
        <path [attr.d]="plot().area" fill="url(#salesFill)" />
        <path class="stroke" [attr.d]="plot().line" />
        @for (p of plot().points; track $index) {
          <circle class="dotp" [class.on]="hover() === $index" [attr.cx]="p.x" [attr.cy]="p.y" r="4" />
          <circle class="hit" [attr.cx]="p.x" [attr.cy]="p.y" r="14"
                  (mouseenter)="hover.set($index)" (mouseleave)="hover.set(null)" />
        }
        @for (l of xLabels(); track l.x) { <text class="xl" [attr.x]="l.x" y="252">{{ l.text }}</text> }
      </svg>
      @if (tip(); as t) {
        <div class="tip" [style.left.%]="t.left" [style.top.%]="t.top">
          <small>{{ t.label }}</small>
          <b>{{ t.amount | currency: 'UGX' : 'code' : '1.0-0' }}</b>
        </div>
      }
    </div>
  `,
})
export class SalesChart {
  data = input.required<{ hour: number; amount: number }[]>();
  protected left = LEFT;
  protected hover = signal<number | null>(null);

  private scale = computed(() => niceScale(Math.max(0, ...this.data().map((d) => d.amount))));

  protected plot = computed(() =>
    plotArea(this.data().map((d) => d.amount), this.scale().max, LEFT, TOP, W - RIGHT, H - BOTTOM));

  protected ticks = computed(() => {
    const { step, max } = this.scale();
    return [0, 1, 2, 3, 4].map((i) => ({
      label: compact(step * i),
      y: H - BOTTOM - ((step * i) / max) * (H - BOTTOM - TOP),
    }));
  });

  protected xLabels = computed(() =>
    this.data()
      .map((d, i) => ({ x: this.plot().points[i]?.x ?? 0, text: hourLabel(d.hour) }))
      .filter((_, i) => i % 2 === 0));

  protected tip = computed(() => {
    const i = this.hover();
    const p = i === null ? null : this.plot().points[i];
    if (i === null || !p) return null;
    return {
      left: (p.x / W) * 100,
      top: (p.y / H) * 100,
      label: `${hourLabel(this.data()[i].hour)} – ${hourLabel(this.data()[i].hour + 1)}`,
      amount: this.data()[i].amount,
    };
  });
}
