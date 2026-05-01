import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface HeatmapLegendStop {
  value: number;
  color: string;
  label: string;
}

@Component({
  selector: 'app-geo-heatmap-legend',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './geo-heatmap-legend.component.html',
  styleUrls: ['./geo-heatmap-legend.component.scss']
})
export class GeoHeatmapLegendComponent {
  @Input() label = '';
  @Input() stops: HeatmapLegendStop[] = [];
  @Input() activeMin: number | null = null;
  @Input() activeMax: number | null = null;
  @Output() rangeChange = new EventEmitter<{ min: number; max: number }>();

  get gradientStyle(): string {
    if (!this.stops.length) return 'linear-gradient(90deg, #cbd5e1, #94a3b8)';
    const step = this.stops.length === 1 ? 100 : 100 / (this.stops.length - 1);
    return `linear-gradient(90deg, ${this.stops
      .map((stop, index) => `${stop.color} ${Math.round(index * step)}%`)
      .join(', ')})`;
  }

  get minStopValue(): number {
    return this.stops[0]?.value ?? 0;
  }

  get maxStopValue(): number {
    return this.stops[this.stops.length - 1]?.value ?? 100;
  }

  get currentMin(): number {
    return this.activeMin ?? this.minStopValue;
  }

  get currentMax(): number {
    return this.activeMax ?? this.maxStopValue;
  }

  get selectedTrackStyle(): Record<string, string> {
    const span = Math.max(1, this.maxStopValue - this.minStopValue);
    const start = ((this.currentMin - this.minStopValue) / span) * 100;
    const end = ((this.currentMax - this.minStopValue) / span) * 100;
    return {
      left: `${start}%`,
      width: `${Math.max(0, end - start)}%`
    };
  }

  onMinInput(rawValue: string): void {
    const nextMin = Math.min(Number(rawValue), this.currentMax);
    this.rangeChange.emit({ min: nextMin, max: this.currentMax });
  }

  onMaxInput(rawValue: string): void {
    const nextMax = Math.max(Number(rawValue), this.currentMin);
    this.rangeChange.emit({ min: this.currentMin, max: nextMax });
  }
}