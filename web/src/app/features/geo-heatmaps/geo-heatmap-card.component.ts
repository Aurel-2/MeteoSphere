import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import type { RegionMapData, StationMapData } from '../../models/region-map-data.model';
import type { ObservationMonthlyAvg } from '../../models/observation-monthly-avg.model';
import { GeoHeatmapLegendComponent } from './geo-heatmap-legend.component';
import type { HeatmapLegendStop } from './geo-heatmap-legend.component';

export type HeatmapMetricKey = 'temperature' | 'humidity' | 'precipitation' | 'wind' | 'sunshine' | 'rain';

interface HeatmapDot {
  color: string;
  value: number | null;
  label: string;
  stationName: string;
  stationCode: string;
  regionName: string;
  condition: string;
  status: 'Ouvert' | 'Fermé';
  lat: number;
  lng: number;
}

interface HeatmapTheme {
  symbol: string;
  family: string;
  description: string;
  accent: string;
  accentSoft: string;
  glow: string;
}

interface GeoPoint {
  lat: number;
  lng: number;
}

interface ProjectedHeatmapDot extends HeatmapDot {
  x: number;
  y: number;
}

interface RegionShape {
  name: string;
  points: string;
  labelX: number;
  labelY: number;
  labelLines: string[];
  labelSize?: number;
  group?: string;
}

@Component({
  selector: 'app-geo-heatmap-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, GeoHeatmapLegendComponent],
  templateUrl: './geo-heatmap-card.component.html',
  styleUrls: ['./geo-heatmap-card.component.scss']
})
export class GeoHeatmapCardComponent implements OnChanges {
  @Input() title = '';
  @Input() metric: HeatmapMetricKey = 'temperature';
  @Input() legendLabel = '';
  @Input() regionName = '';
  @Input() stations: StationMapData[] = [];
  @Input() regionAverages?: ObservationMonthlyAvg;
  @Input() allRegions: RegionMapData[] = [];
  @Input() allRegionAverages: Record<string, ObservationMonthlyAvg> = {};
  @Input() stops: HeatmapLegendStop[] = [];
  @Input() focusedStationCode: string | null = null;

  private readonly unavailableColor = '#94a3b8';
  private readonly mainlandBounds = {
    minLat: 41.0,
    maxLat: 51.5,
    minLng: -5.8,
    maxLng: 9.8
  };
  private readonly domTomGeoBounds: Record<string, { minLat: number; maxLat: number; minLng: number; maxLng: number }> = {
    guadeloupe: { minLat: 15.8, maxLat: 16.6, minLng: -61.9, maxLng: -60.9 },
    martinique: { minLat: 14.4, maxLat: 15.0, minLng: -61.4, maxLng: -60.8 },
    guyane: { minLat: 2.1, maxLat: 5.9, minLng: -54.8, maxLng: -51.4 },
    mayotte: { minLat: -13.1, maxLat: -12.4, minLng: 45.0, maxLng: 45.4 },
    'la reunion': { minLat: -21.4, maxLat: -20.8, minLng: 55.1, maxLng: 55.9 }
  };
  private readonly drawable = {
    left: 66,
    top: 25,
    width: 511,
    height: 498
  };
  private readonly domTomRegionNames = ['guadeloupe', 'martinique', 'guyane', 'mayotte', 'la reunion'];
  private filteredStationsCache: StationMapData[] = [];
  private selectedRegionShapesCache: RegionShape[] = [];
  private selectedRegionPointsCache: string[] = [];
  private dotsCache: HeatmapDot[] = [];
  private projectedDotsCache: ProjectedHeatmapDot[] = [];
  private regionStyleCache = new Map<string, Record<string, string>>();
  private regionMetricCache = new Map<string, number | null>();
  private availableDotsCountCache = 0;
  private unavailableDotsCountCache = 0;
  private hasMapDataCache = false;
  private regionMetricAverageCache: number | null = null;
  private activeRegionCountCache = 0;
  private derivedStateKey = '';
  activeRangeMin: number | null = null;
  activeRangeMax: number | null = null;

  readonly regionShapes: RegionShape[] = [
    { name: 'Hauts-de-France', points: '352,25 321,29 315,37 314,69 309,80 321,93 324,131 361,136 375,137 390,149 397,141 399,122 411,119 419,101 421,92 422,69 380,41', labelX: 365, labelY: 82, labelLines: ['Hauts-de', 'France'] },
    { name: 'Normandie', points: '309,80 256,103 245,127 204,120 207,103 173,103 196,173 226,174 245,169 255,180 262,172 285,188 289,157 305,158 313,141 321,126 320,95', labelX: 250, labelY: 136, labelLines: ['Normandie'] },
    { name: 'Bretagne', points: '185,161 135,149 66,166 68,196 85,211 157,230 198,210 212,202 211,176', labelX: 140, labelY: 188, labelLines: ['Bretagne'] },
    { name: 'Pays de la Loire', points: '155,232 166,261 188,286 208,297 229,291 217,256 255,246 261,220 277,217 286,190 264,175 249,180 243,171 213,174 215,197 201,211', labelX: 218, labelY: 226, labelLines: ['Pays de', 'la Loire'] },
    { name: 'Ile-de-France', points: '319,133 313,147 315,159 327,171 333,182 345,180 353,185 353,193 363,191 370,189 374,177 385,175 392,163 387,150 375,139', labelX: 353, labelY: 165, labelLines: ['Ile-de-', 'France'], labelSize: 10.5 },
    { name: 'Grand-Est', points: '414,119 401,126 390,175 409,199 442,197 459,223 479,215 495,197 523,208 537,229 550,222 577,144 445,76 426,89', labelX: 487, labelY: 160, labelLines: ['Grand-', 'Est'] },
    { name: 'Centre-Val de Loire', points: '311,150 308,159 290,159 288,205 280,218 259,243 268,255 282,258 302,289 339,285 353,278 373,266 369,239 366,212 374,200 370,191 352,196 349,186 329,182', labelX: 325, labelY: 228, labelLines: ['Centre-Val', 'de Loire'], labelSize: 10.5 },
    { name: 'Nouvelle-Aquitaine', points: '185,459 204,299 232,291 222,256 256,248 279,261 297,290 341,291 357,315 344,325 350,345 336,367 313,367 299,387 288,404 279,421 244,430 240,451 249,462 238,495 201,480', labelX: 272, labelY: 385, labelLines: ['Nouvelle-', 'Aquitaine'], labelSize: 10.5 },
    { name: 'Bourgogne-Franche-Comte', points: '386,177 373,183 375,198 373,270 395,271 410,285 408,299 427,299 449,285 469,295 493,288 530,227 525,211 496,199 478,216 458,225 440,200 409,202', labelX: 449, labelY: 240, labelLines: ['Bourgogne', 'Franche-Comte'], labelSize: 10 },
    { name: 'Auvergne-Rhone-Alpes', points: '369,270 345,286 361,314 349,325 352,349 335,372 341,388 350,389 365,375 372,389 386,374 409,391 425,407 473,415 468,401 501,375 498,361 517,366 533,352 521,331 527,315 517,289 471,294 449,287 444,304 408,301 406,284 393,274', labelX: 442, labelY: 338, labelLines: ['Auvergne', 'Rhone-Alpes'], labelSize: 10 },
    { name: 'Occitanie', points: '240,490 254,461 244,447 245,431 280,424 316,367 330,370 340,391 353,390 364,381 368,392 385,378 434,415 438,428 420,454 404,454 380,472 374,496 373,514 344,523 314,501 281,491 278,503 252,503', labelX: 336, labelY: 455, labelLines: ['Occitanie'] },
    { name: 'Provence-Alpes-Cote d Azur', points: '425,454 445,413 474,417 472,403 511,367 530,384 531,411 558,420 553,443 499,485', labelX: 505, labelY: 433, labelLines: ['Provence-Alpes', 'Cote d Azur'], labelSize: 9.5 },
    { name: 'Corse', points: '592,581 589,485 632,485 633,582', labelX: 611, labelY: 534, labelLines: ['Corse'] },
    { name: 'Guadeloupe', points: '4,129 55,129 55,178 4,178', labelX: 30, labelY: 151, labelLines: ['Guadeloupe'], labelSize: 9, group: 'DOM-TOM' },
    { name: 'Martinique', points: '5,192 55,192 55,244 5,244', labelX: 30, labelY: 217, labelLines: ['Martinique'], labelSize: 9, group: 'DOM-TOM' },
    { name: 'Guyane', points: '0,322 181,322 181,535 0,535', labelX: 90, labelY: 431, labelLines: ['Guyane'], labelSize: 11, group: 'DOM-TOM' },
    { name: 'Mayotte', points: '434,529 466,529 466,567 434,567', labelX: 450, labelY: 548, labelLines: ['Mayotte'], labelSize: 8.5, group: 'DOM-TOM' },
    { name: 'La Réunion', points: '493,519 549,519 549,570 493,570', labelX: 521, labelY: 542, labelLines: ['La Réunion'], labelSize: 8.5, group: 'DOM-TOM' }
  ];
  selectedDot: HeatmapDot | null = null;
  showStations = false;
  zoomLevel = 1;
  zoomOriginX = '50%';
  zoomOriginY = '50%';

  private readonly minZoom = 1;
  private readonly maxZoom = 2.25;
  private readonly zoomStep = 0.25;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stops'] && this.stops.length) {
      this.activeRangeMin = this.stops[0].value;
      this.activeRangeMax = this.stops[this.stops.length - 1].value;
    }

    if (changes['regionName']) {
      this.showStations = this.isGroupedSelection();
      if (!this.showStations) {
        this.selectedDot = null;
      }
    }

    if (changes['focusedStationCode']) {
      if (!this.focusedStationCode) {
        this.selectedDot = null;
        this.showStations = this.isGroupedSelection();
      } else {
        this.showStations = true;
        this.focusSelectedStation();
      }
    }

    if (changes['stations'] && this.focusedStationCode) {
      this.showStations = true;
      this.focusSelectedStation();
    }

    this.recomputeDerivedState();

    if (this.focusedStationCode) {
      this.focusSelectedStation();
    } else if (this.selectedDot) {
      this.selectedDot = this.dotsCache.find((dot) => dot.stationCode === this.selectedDot?.stationCode) ?? null;
    }
  }

  

  get theme(): HeatmapTheme {
    switch (this.metric) {
      case 'temperature':
        return {
          symbol: 'TMP',
          family: 'Thermique',
          description: 'Lecture des contrastes de chaleur entre stations.',
          accent: '#dc2626',
          accentSoft: 'rgba(220, 38, 38, 0.12)',
          glow: 'rgba(248, 113, 113, 0.22)'
        };
      case 'humidity':
        return {
          symbol: 'HUM',
          family: 'Hydrique',
          description: 'Niveau moyen d humidite observe sur la zone.',
          accent: '#0284c7',
          accentSoft: 'rgba(2, 132, 199, 0.12)',
          glow: 'rgba(56, 189, 248, 0.22)'
        };
      case 'precipitation':
        return {
          symbol: 'PLU',
          family: 'Pluviometrie',
          description: 'Cumul mensuel des precipitations par station.',
          accent: '#7c3aed',
          accentSoft: 'rgba(124, 58, 237, 0.12)',
          glow: 'rgba(167, 139, 250, 0.24)'
        };
      case 'wind':
        return {
          symbol: 'VNT',
          family: 'Dynamique',
          description: 'Intensite maximale moyenne relevee localement.',
          accent: '#059669',
          accentSoft: 'rgba(5, 150, 105, 0.12)',
          glow: 'rgba(52, 211, 153, 0.22)'
        };
      case 'sunshine':
        return {
          symbol: 'SOL',
          family: 'Rayonnement',
          description: 'Duree d ensoleillement observee sur le mois.',
          accent: '#d97706',
          accentSoft: 'rgba(217, 119, 6, 0.12)',
          glow: 'rgba(251, 191, 36, 0.22)'
        };
      case 'rain':
        return {
          symbol: 'JPL',
          family: 'Frequence',
          description: 'Nombre de jours de pluie identifies.',
          accent: '#2563eb',
          accentSoft: 'rgba(37, 99, 235, 0.12)',
          glow: 'rgba(96, 165, 250, 0.22)'
        };
    }
  }

  get themeStyle(): Record<string, string> {
    return {
      '--metric-accent': this.theme.accent,
      '--metric-accent-soft': this.theme.accentSoft,
      '--metric-glow': this.theme.glow
    };
  }

  get legendRangeLabel(): string {
    if (!this.stops.length) return '';
    const min = this.activeRangeMin ?? this.stops[0].value;
    const max = this.activeRangeMax ?? this.stops[this.stops.length - 1].value;
    return `${min} -> ${max}`;
  }

  get availableDotsCount(): number {
    this.ensureDerivedState();
    return this.availableDotsCountCache;
  }

  get unavailableDotsCount(): number {
    this.ensureDerivedState();
    return this.unavailableDotsCountCache;
  }

  get hasMapData(): boolean {
    this.ensureDerivedState();
    return this.hasMapDataCache;
  }

  get projectedDots(): ProjectedHeatmapDot[] {
    this.ensureDerivedState();
    return this.projectedDotsCache.filter((dot) => this.isDotVisible(dot));
  }

  get filteredStations(): StationMapData[] {
    this.ensureDerivedState();
    return this.filteredStationsCache;
  }

  get selectedRegionShapes(): RegionShape[] {
    this.ensureDerivedState();
    return this.selectedRegionShapesCache;
  }

  get selectedRegionPoints(): string[] {
    this.ensureDerivedState();
    return this.selectedRegionPointsCache;
  }

  get regionMetricAverage(): number | null {
    this.ensureDerivedState();
    return this.regionMetricAverageCache;
  }

  get fallbackMetricValue(): number | null {
    if (!this.regionAverages) {
      return null;
    }

    switch (this.metric) {
      case 'temperature':
        return this.regionAverages.avgTempMean ?? null;
      case 'humidity':
        return this.regionAverages.avgHumidityMean ?? null;
      case 'precipitation':
        return this.regionAverages.avgPrecipTotal ?? null;
      case 'wind':
        return this.regionAverages.avgWindMaxForce ?? null;
      case 'sunshine':
        return this.regionAverages.avgSunshineHours ?? null;
      case 'rain':
        return this.regionAverages.avgDaysRain ?? null;
    }
  }

  get selectedRegionStyle(): Record<string, string> {
    const baseColor = this.regionMetricAverage === null
      ? this.unavailableColor
      : this.getColorForValue(this.regionMetricAverage);
    const opacity = this.regionMetricAverage === null
      ? 0.2
      : this.getRegionOpacity(this.regionMetricAverage);

    return {
      fill: this.toAlpha(baseColor, opacity),
      stroke: baseColor,
      filter: `drop-shadow(0 12px 22px ${this.toAlpha(baseColor, Math.max(0.18, opacity * 0.55))})`
    };
  }

  get activeRegionCount(): number {
    this.ensureDerivedState();
    return this.activeRegionCountCache;
  }

  get stationVisibilityLabel(): string {
    return this.showStations ? 'Masquer les stations' : `Afficher les stations (${this.dotsCache.length})`;
  }

  get zoomInteractionHint(): string {
    return `Ctrl + molette : ${this.zoomPercentage} | Double-clic : reset`;
  }

  get zoomPercentage(): string {
    return `${Math.round(this.zoomLevel * 100)}%`;
  }

  get zoomLayerStyle(): Record<string, string> {
    return {
      transform: `scale(${this.zoomLevel})`,
      transformOrigin: `${this.zoomOriginX} ${this.zoomOriginY}`
    };
  }

  get highlightedRegionLabel(): string {
    return this.regionName?.trim() || 'France';
  }

  get selectedFocusStyle(): Record<string, string> | null {
    if (!this.selectedDot) {
      return null;
    }

    const projected = this.projectedDotsCache.find((dot) => dot.stationCode === this.selectedDot?.stationCode);
    if (!projected) {
      return null;
    }

    return {
      left: `${projected.x}px`,
      top: `${projected.y}px`,
      borderColor: this.selectedDot.color,
      boxShadow: `0 0 0 10px ${this.toAlpha(this.selectedDot.color, 0.16)}`
    };
  }

  get dots(): HeatmapDot[] {
    this.ensureDerivedState();
    return this.dotsCache.filter((dot) => this.isDotVisible(dot));
  }

  get debugMetricDataCount(): number {
    this.ensureDerivedState();
    return this.dotsCache.filter((dot) => dot.value !== null).length;
  }

  get debugProjectedDotsCount(): number {
    this.ensureDerivedState();
    return this.projectedDotsCache.length;
  }

  get debugRegionNames(): string {
    this.ensureDerivedState();
    return Array.from(new Set(this.filteredStationsCache.map((station) => this.resolveStationRegionName(station))))
      .filter((name) => !!name)
      .slice(0, 6)
      .join(', ');
  }

  onLegendRangeChange(range: { min: number; max: number }): void {
    this.activeRangeMin = range.min;
    this.activeRangeMax = range.max;
    this.recomputeRegionStyles();

    if (this.selectedDot && !this.isValueInActiveRange(this.selectedDot.value)) {
      this.selectedDot = null;
    }
  }

  selectDot(dot: HeatmapDot): void {
    this.showStations = true;
    if (this.selectedDot?.stationCode === dot.stationCode && this.selectedDot?.label === dot.label) {
      this.selectedDot = null;
      return;
    }
    this.selectedDot = dot;
  }

  toggleStations(): void {
    if (this.isGroupedSelection() && this.showStations) {
      return;
    }

    this.showStations = !this.showStations;
    if (!this.showStations) {
      this.selectedDot = null;
    }
  }

  resetZoom(): void {
    this.zoomLevel = 1;
    this.zoomOriginX = '50%';
    this.zoomOriginY = '50%';
  }

  onWheelZoom(event: WheelEvent, board: HTMLElement): void {
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }

    event.preventDefault();

    const rect = board.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    const originX = Math.min(100, Math.max(0, (offsetX / rect.width) * 100));
    const originY = Math.min(100, Math.max(0, (offsetY / rect.height) * 100));
    const direction = event.deltaY < 0 ? 1 : -1;
    const nextZoom = Math.min(this.maxZoom, Math.max(this.minZoom, this.zoomLevel + direction * this.zoomStep));

    this.zoomOriginX = `${originX}%`;
    this.zoomOriginY = `${originY}%`;
    this.zoomLevel = nextZoom;
  }

  isSelected(dot: HeatmapDot): boolean {
    return this.selectedDot?.stationCode === dot.stationCode && this.selectedDot?.label === dot.label;
  }

  isRegionActive(region: RegionShape): boolean {
    const normalizedRegion = this.normalizeRegionName(this.regionName);
    if (!normalizedRegion) {
      return false;
    }

    if (['dom tom', 'domtom', 'drom com', 'dromcom', 'outre mer'].includes(normalizedRegion)) {
      return region.group === 'DOM-TOM';
    }

    return this.normalizeRegionName(region.name) === normalizedRegion;
  }

  getRegionStyle(region: RegionShape): Record<string, string> {
    return this.regionStyleCache.get(region.name) ?? this.getFallbackRegionStyle(this.isRegionActive(region));
  }

  getRegionLabelSize(region: RegionShape): number {
    const baseSize = region.labelSize ?? 11;
    if (!this.isRegionActive(region)) {
      return baseSize;
    }

    if (this.isGroupedSelection()) {
      return baseSize + 1.8;
    }

    return baseSize + 3.2;
  }

  getRegionLabelLineOffset(region: RegionShape, index: number): number {
    if (index === 0) {
      return 0;
    }

    return this.isRegionActive(region) ? 14 : 12;
  }

  onRegionShapeClick(region: RegionShape): void {
    if (!this.isRegionActive(region) || !this.projectedDots.length) {
      return;
    }

    this.toggleStations();
  }

  getStatusLabel(dot: HeatmapDot): string {
    return dot.value === null ? 'indisponible' : 'active';
  }

  private extractMetricData(station: StationMapData): { value: number | null; label: string } {
    const numericMetric = (() => {
      switch (this.metric) {
        case 'temperature':
          return station.metrics?.temp ?? null;
        case 'humidity':
          return station.metrics?.humidity ?? null;
        case 'precipitation':
          return station.metrics?.precip ?? null;
        case 'wind':
          return station.metrics?.wind ?? null;
        case 'sunshine':
          return station.metrics?.sunshine ?? null;
        case 'rain':
          return station.metrics?.rain ?? null;
      }
    })();

    if (typeof numericMetric === 'number' && Number.isFinite(numericMetric)) {
      return {
        value: numericMetric,
        label: this.formatValue(numericMetric)
      };
    }

    const raw = (() => {
      switch (this.metric) {
        case 'temperature':
          return station.current.temp;
        case 'humidity':
          return station.current.humidity;
        case 'precipitation':
          return station.current.precip ?? 'N/A';
        case 'wind':
          return station.current.wind;
        case 'sunshine':
          return station.current.sunshine ?? 'N/A';
        case 'rain':
          return station.current.rain ?? 'N/A';
      }
    })();

    const numeric = Number(String(raw).replace(',', '.').replace(/[^\d.-]/g, ''));
    if (Number.isFinite(numeric)) {
      return {
        value: numeric,
        label: this.formatValue(numeric)
      };
    }

    return {
      value: null,
      label: station.status === 'Fermé' ? 'Station fermée' : 'Donnée indisponible'
    };
  }

  private formatValue(value: number): string {
    switch (this.metric) {
      case 'temperature':
        return `${value.toFixed(1)} °C`;
      case 'humidity':
        return `${value.toFixed(0)} %`;
      case 'precipitation':
        return `${value.toFixed(1)} mm`;
      case 'wind':
        return `${value.toFixed(0)} km/h`;
      case 'sunshine':
        return `${value.toFixed(0)} h`;
      case 'rain':
        return `${value.toFixed(0)} j`;
    }
  }

  private getColorForValue(value: number): string {
    if (!this.stops.length) return '#94a3b8';
    if (value <= this.stops[0].value) return this.stops[0].color;
    if (value >= this.stops[this.stops.length - 1].value) return this.stops[this.stops.length - 1].color;

    for (let index = 0; index < this.stops.length - 1; index += 1) {
      const start = this.stops[index];
      const end = this.stops[index + 1];
      if (value >= start.value && value <= end.value) {
        const ratio = (value - start.value) / Math.max(end.value - start.value, 1);
        return this.interpolateColor(start.color, end.color, ratio);
      }
    }

    return this.stops[this.stops.length - 1].color;
  }

  private getRegionOpacity(value: number): number {
    if (!this.stops.length) {
      return 0.42;
    }

    const min = this.stops[0].value;
    const max = this.stops[this.stops.length - 1].value;
    const ratio = max === min ? 1 : (value - min) / (max - min);
    const clampedRatio = Math.min(1, Math.max(0, ratio));
    return 0.3 + clampedRatio * 0.42;
  }

  private interpolateColor(startHex: string, endHex: string, ratio: number): string {
    const start = this.hexToRgb(startHex);
    const end = this.hexToRgb(endHex);
    const red = Math.round(start.r + (end.r - start.r) * ratio);
    const green = Math.round(start.g + (end.g - start.g) * ratio);
    const blue = Math.round(start.b + (end.b - start.b) * ratio);
    return `rgb(${red}, ${green}, ${blue})`;
  }

  private hexToRgb(hex: string) {
    const normalized = hex.replace('#', '');
    const safeHex = normalized.length === 3
      ? normalized.split('').map((char) => `${char}${char}`).join('')
      : normalized;
    return {
      r: parseInt(safeHex.slice(0, 2), 16),
      g: parseInt(safeHex.slice(2, 4), 16),
      b: parseInt(safeHex.slice(4, 6), 16)
    };
  }

  private focusSelectedStation(): void {
    this.selectedDot = this.dotsCache.find((dot) => dot.stationCode === this.focusedStationCode) ?? null;
  }

  private getRegionMetricValue(region: RegionShape): number | null {
    return this.regionMetricCache.get(region.name) ?? null;
  }

  private isValueInActiveRange(value: number | null): boolean {
    if (value === null) {
      return true;
    }

    const defaultMin = this.stops[0]?.value ?? -Infinity;
    const defaultMax = this.stops[this.stops.length - 1]?.value ?? Infinity;
    const min = this.activeRangeMin ?? this.stops[0]?.value ?? -Infinity;
    const max = this.activeRangeMax ?? this.stops[this.stops.length - 1]?.value ?? Infinity;

    if (min === defaultMin && max === defaultMax) {
      return true;
    }

    return value >= min && value <= max;
  }

  private isDotVisible(dot: HeatmapDot): boolean {
    return this.isValueInActiveRange(dot.value);
  }

  private isGroupedSelection(): boolean {
    const normalizedRegion = this.normalizeRegionName(this.regionName);
    return ['dom tom', 'domtom', 'drom com', 'dromcom', 'outre mer'].includes(normalizedRegion);
  }

  private resolveStationRegionName(station: StationMapData): string {
    const rawRegionName = this.normalizeRegionName(station.regionName ?? '');
    if (this.domTomRegionNames.includes(rawRegionName)) {
      return station.regionName ?? '';
    }

    const stationCode = String(station.code ?? '').trim();
    if (stationCode.startsWith('971')) return 'Guadeloupe';
    if (stationCode.startsWith('972')) return 'Martinique';
    if (stationCode.startsWith('973')) return 'Guyane';
    if (stationCode.startsWith('974')) return 'La Réunion';
    if (stationCode.startsWith('976') || stationCode.startsWith('985')) return 'Mayotte';

    return station.regionName ?? '';
  }

  private findRegionAverage(regionName: string): ObservationMonthlyAvg | undefined {
    const normalizedRegionName = this.normalizeRegionName(regionName);

    for (const [name, average] of Object.entries(this.allRegionAverages)) {
      if (this.normalizeRegionName(name) === normalizedRegionName) {
        return average;
      }
    }

    return undefined;
  }

  private getMetricValueFromAverage(average: ObservationMonthlyAvg): number | null {
    switch (this.metric) {
      case 'temperature':
        return average.avgTempMean ?? null;
      case 'humidity':
        return average.avgHumidityMean ?? null;
      case 'precipitation':
        return average.avgPrecipTotal ?? null;
      case 'wind':
        return average.avgWindMaxForce ?? null;
      case 'sunshine':
        return average.avgSunshineHours ?? null;
      case 'rain':
        return average.avgDaysRain ?? null;
    }
  }

  private computeConvexHull(points: GeoPoint[]): GeoPoint[] {
    const uniquePoints = points.filter(
      (point, index, array) => array.findIndex((candidate) => candidate.lat === point.lat && candidate.lng === point.lng) === index
    );

    if (uniquePoints.length < 3) {
      return uniquePoints;
    }

    const sorted = [...uniquePoints].sort((left, right) => left.lng === right.lng ? left.lat - right.lat : left.lng - right.lng);
    const cross = (origin: GeoPoint, a: GeoPoint, b: GeoPoint) =>
      (a.lng - origin.lng) * (b.lat - origin.lat) - (a.lat - origin.lat) * (b.lng - origin.lng);

    const lower: GeoPoint[] = [];
    for (const point of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
        lower.pop();
      }
      lower.push(point);
    }

    const upper: GeoPoint[] = [];
    for (const point of [...sorted].reverse()) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
        upper.pop();
      }
      upper.push(point);
    }

    lower.pop();
    upper.pop();
    return [...lower, ...upper];
  }

  private projectPoint(lat: number, lng: number): { x: number; y: number } {
    const xRatio = (lng - this.mainlandBounds.minLng) / (this.mainlandBounds.maxLng - this.mainlandBounds.minLng);
    const yRatio = (this.mainlandBounds.maxLat - lat) / (this.mainlandBounds.maxLat - this.mainlandBounds.minLat);
    const clampedX = Math.min(1, Math.max(0, xRatio));
    const clampedY = Math.min(1, Math.max(0, yRatio));

    return {
      x: this.drawable.left + clampedX * this.drawable.width,
      y: this.drawable.top + clampedY * this.drawable.height
    };
  }

  private projectStationPoint(dot: HeatmapDot): { x: number; y: number } {
    const normalizedRegionName = this.normalizeRegionName(dot.regionName);
    const geoBounds = this.domTomGeoBounds[normalizedRegionName];
    const shape = geoBounds
      ? this.regionShapes.find((candidate) => this.normalizeRegionName(candidate.name) === normalizedRegionName)
      : undefined;

    if (!geoBounds || !shape) {
      return this.projectPoint(dot.lat, dot.lng);
    }

    const { minX, maxX, minY, maxY } = this.getShapeBox(shape.points);
    const paddingX = Math.max(4, (maxX - minX) * 0.08);
    const paddingY = Math.max(4, (maxY - minY) * 0.08);
    const usableWidth = Math.max(1, maxX - minX - paddingX * 2);
    const usableHeight = Math.max(1, maxY - minY - paddingY * 2);
    const xRatio = (dot.lng - geoBounds.minLng) / Math.max(geoBounds.maxLng - geoBounds.minLng, 0.0001);
    const yRatio = (geoBounds.maxLat - dot.lat) / Math.max(geoBounds.maxLat - geoBounds.minLat, 0.0001);
    const clampedX = Math.min(1, Math.max(0, xRatio));
    const clampedY = Math.min(1, Math.max(0, yRatio));

    return {
      x: minX + paddingX + clampedX * usableWidth,
      y: minY + paddingY + clampedY * usableHeight
    };
  }

  private getShapeBox(points: string): { minX: number; maxX: number; minY: number; maxY: number } {
    const coordinates = points
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
      .filter((pair): pair is [number, number] => pair.length === 2 && pair.every((value) => Number.isFinite(value)));

    const xValues = coordinates.map(([x]) => x);
    const yValues = coordinates.map(([, y]) => y);

    return {
      minX: Math.min(...xValues),
      maxX: Math.max(...xValues),
      minY: Math.min(...yValues),
      maxY: Math.max(...yValues)
    };
  }

  normalizeRegionName(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[']/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private toAlpha(color: string, alpha: number): string {
    if (color.startsWith('rgb(')) {
      return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
    }

    const rgb = this.hexToRgb(color);
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  private recomputeDerivedState(): void {
    this.derivedStateKey = this.buildDerivedStateKey();
    this.filteredStationsCache = this.computeFilteredStations();
    this.selectedRegionShapesCache = this.computeSelectedRegionShapes();
    this.selectedRegionPointsCache = this.selectedRegionShapesCache.map((shape) => shape.points);
    this.dotsCache = this.buildDots(this.filteredStationsCache);
    this.projectedDotsCache = this.dotsCache.map((dot) => ({
      ...dot,
      ...this.projectStationPoint(dot)
    }));

    const availableValues = this.dotsCache
      .map((dot) => dot.value)
      .filter((value): value is number => value !== null);

    this.regionMetricAverageCache = availableValues.length
      ? availableValues.reduce((sum, value) => sum + value, 0) / availableValues.length
      : this.fallbackMetricValue;
    this.availableDotsCountCache = availableValues.length;
    this.unavailableDotsCountCache = this.dotsCache.length - availableValues.length;
    this.activeRegionCountCache = this.selectedRegionShapesCache.length;

    this.recomputeRegionStyles();
  }

  private ensureDerivedState(): void {
    const nextKey = this.buildDerivedStateKey();
    if (nextKey !== this.derivedStateKey) {
      this.recomputeDerivedState();
    }
  }

  private buildDerivedStateKey(): string {
    const sampleStations = this.stations.slice(0, 5).map((station) => [
      station.code,
      station.regionName ?? '',
      station.status,
      station.current?.temp ?? '',
      station.current?.humidity ?? '',
      station.current?.precip ?? '',
      station.metrics?.temp ?? 'null',
      station.metrics?.humidity ?? 'null',
      station.metrics?.precip ?? 'null'
    ].join(':')).join('|');

    return [
      this.regionName,
      this.metric,
      this.focusedStationCode ?? '',
      this.activeRangeMin ?? '',
      this.activeRangeMax ?? '',
      this.stations.length,
      this.allRegions.length,
      sampleStations
    ].join('||');
  }

  private recomputeRegionStyles(): void {
    this.regionMetricCache.clear();
    this.regionStyleCache.clear();

    const averageMetricMap = new Map<string, number | null>();
    for (const [name, average] of Object.entries(this.allRegionAverages)) {
      averageMetricMap.set(this.normalizeRegionName(name), this.getMetricValueFromAverage(average));
    }

    const regionMetricMap = new Map<string, number | null>();
    const stationRegionMetricMap = new Map<string, number | null>();
    const selectedStationRegionMetricMap = new Map<string, number | null>();

    const filteredStationGroups = new Map<string, StationMapData[]>();
    for (const station of this.filteredStationsCache) {
      const normalizedRegionName = this.normalizeRegionName(this.resolveStationRegionName(station));
      if (!normalizedRegionName) {
        continue;
      }

      const regionStations = filteredStationGroups.get(normalizedRegionName) ?? [];
      regionStations.push(station);
      filteredStationGroups.set(normalizedRegionName, regionStations);
    }

    for (const [name, stations] of filteredStationGroups.entries()) {
      selectedStationRegionMetricMap.set(name, this.averageMetricValues(stations));
    }

    for (const region of this.allRegions) {
      regionMetricMap.set(this.normalizeRegionName(region.name), this.averageMetricValues(region.stations));

      const groupedStations = new Map<string, StationMapData[]>();
      for (const station of region.stations) {
        const normalizedRegionName = this.normalizeRegionName(this.resolveStationRegionName(station));
        if (!normalizedRegionName) {
          continue;
        }

        const regionStations = groupedStations.get(normalizedRegionName) ?? [];
        regionStations.push(station);
        groupedStations.set(normalizedRegionName, regionStations);
      }

      for (const [name, stations] of groupedStations.entries()) {
        stationRegionMetricMap.set(name, this.averageMetricValues(stations));
      }
    }

    const domTomAverageValue = averageMetricMap.get('dom tom') ?? regionMetricMap.get('dom tom') ?? null;
    const selectedRegionAverageValue = this.fallbackMetricValue;

    for (const shape of this.regionShapes) {
      const normalizedShapeName = this.normalizeRegionName(shape.name);
      const isActive = this.isRegionActive(shape);
      const territoryValue = averageMetricMap.get(normalizedShapeName)
        ?? stationRegionMetricMap.get(normalizedShapeName)
        ?? regionMetricMap.get(normalizedShapeName)
        ?? null;
      const value = shape.group === 'DOM-TOM'
        ? this.isGroupedSelection() && isActive
          ? selectedStationRegionMetricMap.get(normalizedShapeName)
            ?? territoryValue
            ?? domTomAverageValue
            ?? this.regionMetricAverageCache
            ?? null
          : territoryValue
            ?? domTomAverageValue
            ?? null
        : isActive
          ? territoryValue
            ?? selectedRegionAverageValue
            ?? this.regionMetricAverageCache
            ?? null
          : territoryValue;

      this.regionMetricCache.set(shape.name, value);
      this.regionStyleCache.set(shape.name, this.buildRegionStyle(value, isActive));
    }

    this.hasMapDataCache = [...this.regionMetricCache.values()].some((value) => value !== null);
  }

  private computeFilteredStations(): StationMapData[] {
    const normalizedRegion = this.normalizeRegionName(this.regionName);
    if (!normalizedRegion) {
      return this.stations;
    }

    if (['dom tom', 'domtom', 'drom com', 'dromcom', 'outre mer'].includes(normalizedRegion)) {
      const domTomRegions = new Set(this.domTomRegionNames);
      return this.stations.filter((station) => domTomRegions.has(this.normalizeRegionName(this.resolveStationRegionName(station))));
    }

    const regionStations = this.stations.filter(
      (station) => this.normalizeRegionName(this.resolveStationRegionName(station)) === normalizedRegion
    );

    return regionStations.length ? regionStations : this.stations;
  }

  private computeSelectedRegionShapes(): RegionShape[] {
    const normalizedRegion = this.normalizeRegionName(this.regionName);
    if (!normalizedRegion) {
      return [];
    }

    if (['dom tom', 'domtom', 'drom com', 'dromcom', 'outre mer'].includes(normalizedRegion)) {
      return this.regionShapes.filter((shape) => shape.group === 'DOM-TOM');
    }

    return this.regionShapes.filter((shape) => this.normalizeRegionName(shape.name) === normalizedRegion);
  }

  private buildDots(stations: StationMapData[]): HeatmapDot[] {
    return stations.map((station) => {
      const metric = this.extractMetricData(station);
      const resolvedRegionName = this.resolveStationRegionName(station);
      return {
        color: metric.value === null ? this.unavailableColor : this.getColorForValue(metric.value),
        value: metric.value,
        label: metric.label,
        stationName: station.name,
        stationCode: station.code,
        regionName: resolvedRegionName,
        condition: station.current.condition,
        status: station.status,
        lat: station.lat,
        lng: station.lng
      };
    });
  }

  private averageMetricValues(stations: StationMapData[]): number | null {
    const values = stations
      .map((station) => this.extractMetricData(station).value)
      .filter((value): value is number => value !== null);

    if (!values.length) {
      return null;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  private buildRegionStyle(value: number | null, isActive: boolean): Record<string, string> {
    const baseColor = value === null ? this.unavailableColor : this.getColorForValue(value);
    const inRange = this.isValueInActiveRange(value);
    const baseOpacity = value === null ? 0.22 : this.getRegionOpacity(value);
    const fillOpacity = isActive
      ? Math.min(0.96, baseOpacity + 0.2)
      : Math.max(0.22, baseOpacity - 0.02);
    const strokeColor = value === null
      ? this.toAlpha(baseColor, isActive ? 0.92 : 0.6)
      : isActive
        ? this.toAlpha(baseColor, 1)
        : this.toAlpha(baseColor, 0.82);

    return {
      fill: this.toAlpha(baseColor, inRange ? fillOpacity : Math.max(0.08, fillOpacity * 0.3)),
      stroke: strokeColor,
      strokeWidth: isActive ? '4.6' : '2.8',
      filter: isActive
        ? `drop-shadow(0 14px 24px ${this.toAlpha(baseColor, Math.max(0.24, fillOpacity * 0.52))}) drop-shadow(0 0 0 ${this.toAlpha('#0f172a', 0.16)})`
        : `drop-shadow(0 8px 14px ${this.toAlpha(baseColor, Math.max(0.12, fillOpacity * 0.25))})`,
      opacity: inRange ? (isActive ? '1' : '0.95') : '0.32'
    };
  }

  private getFallbackRegionStyle(isActive: boolean): Record<string, string> {
    return this.buildRegionStyle(null, isActive);
  }
}