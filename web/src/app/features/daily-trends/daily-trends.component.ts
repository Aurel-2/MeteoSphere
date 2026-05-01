import {
  Component,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnInit,
  OnDestroy,
  Input,
  OnChanges,
  SimpleChanges,
  HostBinding,
  HostListener,
  ChangeDetectorRef,
  NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import type { TooltipItem } from 'chart.js';
import { getRelativePosition } from 'chart.js/helpers';
import annotationPlugin from 'chartjs-plugin-annotation';
Chart.register(annotationPlugin);
import { ObservationDailyStatsService } from '../../service/observation-daily-stats.service';
import { ObservationDailyStatsEvolutionDTO } from '../../models/observation-daily-stats-evolution.dto';

type DailyMetricKey = 'temperature' | 'precipitation' | 'humidity' | 'wind';
type CorrelationKey =
  | 'temperature-humidity'
  | 'temperature-precipitation'
  | 'temperature-wind'
  | 'humidity-precipitation'
  | 'humidity-wind'
  | 'precipitation-wind';


@Component({
  selector: 'app-daily-trends',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './daily-trends.component.html',
  styleUrls: ['./daily-trends.component.css']
})

export class DailyTrendsComponent implements AfterViewInit, OnInit, OnDestroy, OnChanges {
  @Input() regionName!: string;
  dailyStats: ObservationDailyStatsEvolutionDTO[] = [];
  isLoading = false;
  @ViewChild('dailyChart') dailyChartRef!: ElementRef<HTMLCanvasElement>;
  chart: Chart | null = null;
  popupVisible = false;
  popupDayIdx: number | null = null;

  metrics = [
    { key: 'temperature', label: 'Température' },
    { key: 'precipitation', label: 'Précipitation' },
    { key: 'humidity', label: 'Humidité' },
    { key: 'wind', label: 'Vent' },
    { key: 'correlation', label: 'Corrélation' }
  ];

  correlationOptions = [
    { key: 'temperature-humidity', label: 'Température vs Humidité' },
    { key: 'temperature-precipitation', label: 'Température vs Précipitation' },
    { key: 'temperature-wind', label: 'Température vs Vent' },
    { key: 'humidity-precipitation', label: 'Humidité vs Précipitation' },
    { key: 'humidity-wind', label: 'Humidité vs Vent' },
    { key: 'precipitation-wind', label: 'Précipitation vs Vent' }
  ];
  @HostBinding('class.dark-theme')
  get isDarkTheme() {
    return document.body.classList.contains('theme-dark');
  }
  selectedMetric: 'temperature' | 'precipitation' | 'humidity' | 'wind' | 'correlation' = 'temperature';
  selectedCorrelation: CorrelationKey = 'temperature-humidity';
  correlationMenuOpen = false;

  private readonly correlationConfig: Record<CorrelationKey, {
    xMetric: DailyMetricKey;
    yMetric: DailyMetricKey;
    label: string;
    palette: {
      accent: string;
      soft: string;
      border: string;
      pointBg: string;
      pointBorder: string;
      tooltipBg: string;
    };
  }> = {
    'temperature-humidity': {
      xMetric: 'temperature',
      yMetric: 'humidity',
      label: 'Température vs Humidité',
      palette: {
        accent: '#2563eb',
        soft: 'rgba(219, 234, 254, 0.9)',
        border: 'rgba(147, 197, 253, 0.9)',
        pointBg: 'rgba(96, 165, 250, 0.28)',
        pointBorder: '#2563eb',
        tooltipBg: 'rgba(15, 23, 42, 0.92)'
      }
    },
    'temperature-precipitation': {
      xMetric: 'temperature',
      yMetric: 'precipitation',
      label: 'Température vs Précipitation',
      palette: {
        accent: '#0f766e',
        soft: 'rgba(204, 251, 241, 0.92)',
        border: 'rgba(94, 234, 212, 0.9)',
        pointBg: 'rgba(20, 184, 166, 0.26)',
        pointBorder: '#0f766e',
        tooltipBg: 'rgba(17, 94, 89, 0.95)'
      }
    },
    'temperature-wind': {
      xMetric: 'temperature',
      yMetric: 'wind',
      label: 'Température vs Vent',
      palette: {
        accent: '#7c3aed',
        soft: 'rgba(237, 233, 254, 0.92)',
        border: 'rgba(196, 181, 253, 0.9)',
        pointBg: 'rgba(139, 92, 246, 0.26)',
        pointBorder: '#7c3aed',
        tooltipBg: 'rgba(76, 29, 149, 0.95)'
      }
    },
    'humidity-precipitation': {
      xMetric: 'humidity',
      yMetric: 'precipitation',
      label: 'Humidité vs Précipitation',
      palette: {
        accent: '#0891b2',
        soft: 'rgba(224, 242, 254, 0.92)',
        border: 'rgba(125, 211, 252, 0.92)',
        pointBg: 'rgba(6, 182, 212, 0.26)',
        pointBorder: '#0891b2',
        tooltipBg: 'rgba(8, 145, 178, 0.95)'
      }
    },
    'humidity-wind': {
      xMetric: 'humidity',
      yMetric: 'wind',
      label: 'Humidité vs Vent',
      palette: {
        accent: '#d97706',
        soft: 'rgba(255, 237, 213, 0.94)',
        border: 'rgba(253, 186, 116, 0.9)',
        pointBg: 'rgba(249, 115, 22, 0.24)',
        pointBorder: '#d97706',
        tooltipBg: 'rgba(154, 52, 18, 0.95)'
      }
    },
    'precipitation-wind': {
      xMetric: 'precipitation',
      yMetric: 'wind',
      label: 'Précipitation vs Vent',
      palette: {
        accent: '#be185d',
        soft: 'rgba(252, 231, 243, 0.94)',
        border: 'rgba(244, 114, 182, 0.9)',
        pointBg: 'rgba(236, 72, 153, 0.24)',
        pointBorder: '#be185d',
        tooltipBg: 'rgba(131, 24, 67, 0.95)'
      }
    }
  };

  private readonly metricMeta: Record<DailyMetricKey, {
    label: string;
    axisLabel: string;
    unit: string;
    field: keyof ObservationDailyStatsEvolutionDTO;
  }> = {
    temperature: {
      label: 'la température',
      axisLabel: 'Température moyenne (°C)',
      unit: '°C',
      field: 'tempMean'
    },
    precipitation: {
      label: 'les précipitations',
      axisLabel: 'Précipitations totales (mm)',
      unit: 'mm',
      field: 'precipTotal'
    },
    humidity: {
      label: 'l’humidité',
      axisLabel: 'Humidité moyenne (%)',
      unit: '%',
      field: 'humidityMean'
    },
    wind: {
      label: 'le vent',
      axisLabel: 'Vent moyen (km/h)',
      unit: 'km/h',
      field: 'windSpeedMean'
    }
  };

  months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  years: number[] = [];
  selectedYear: number | null = null;
  monthsAvailable: number[] = [];
  selectedMonthIndex = 0;

  get daysInMonth(): number {
    if (this.selectedYear === null) return 31;
    return new Date(this.selectedYear, this.selectedMonthIndex + 1, 0).getDate();
  }

  constructor(
    private statsService: ObservationDailyStatsService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {}

  /**
   * Clic : index du jour depuis l’axe X (pas getElementsAtEventForMode 'index').
   * Sinon les points avec données null sont ignorés (skip) et Chart.js renvoie le jour suivant ayant une valeur.
   */
  private readonly onCanvasClick = (event: MouseEvent) => {
    if (!this.chart) return;
    if (this.selectedMetric === 'correlation') return;
    const chart = this.chart;
    const pos = getRelativePosition(event, chart);

    // Ne pas interférer avec les clics sur la légende (Chart.js gère nativement)
    const legend = (chart as any).legend;
    if (legend && pos.x >= legend.left && pos.x <= legend.right &&
        pos.y >= legend.top && pos.y <= legend.bottom) {
      return;
    }

    const { left, right, top, bottom } = chart.chartArea;
    const insidePlot =
      pos.x >= left && pos.x <= right && pos.y >= top && pos.y <= bottom;
    const maxIdx = this.daysInMonth - 1;
    let idx: number | null = null;
    if (insidePlot) {
      // Calcul direct de l'index du jour à partir de la position sur l'axe X (label)
      const xScale = chart.scales['x'] as { getValueForPixel?: (px: number) => number } | undefined;
      if (xScale && typeof xScale.getValueForPixel === 'function') {
        const raw = xScale.getValueForPixel(pos.x);
        const n = Math.round(Number(raw));
        if (!Number.isNaN(n)) {
          idx = Math.max(0, Math.min(maxIdx, n));
        }
      }
    }
    // Debug : log l'index et le label associé
    if (idx !== null) {
      const label = this.chart.data.labels?.[idx];
    }
    this.ngZone.run(() => {
      if (idx !== null) {
        this.showPopup(idx);
      } else {
        this.closePopup();
      }
      this.cdr.markForCheck();
    });
  };

  /** Parse YYYY-MM-DD sans décalage fuseau (évite les bugs jour/mois) */
  private parseDayLocal(iso: string): { y: number; m: number; d: number } | null {
    if (!iso) return null;
    const part = iso.split('T')[0];
    const [y, m, d] = part.split('-').map(Number);
    if (!y || !m || !d) return null;
    return { y, m: m - 1, d };
  }

  private yearMonthDayMatch(row: ObservationDailyStatsEvolutionDTO, year: number, monthIndex: number, dayOfMonth: number): boolean {
    const p = this.parseDayLocal(row.day);
    return !!p && p.y === year && p.m === monthIndex && p.d === dayOfMonth;
  }

  ngOnInit() {
    this.loadStats();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['regionName'] && !changes['regionName'].firstChange) {
      this.selectedYear = null;
      this.selectedMonthIndex = 0;
      this.years = [];
      this.monthsAvailable = [];
      this.dailyStats = [];
      this.isLoading = true;
      this.renderChart(); // Vide le graphique immédiatement
      this.loadStats();
    }
  }
  // Utilitaire pour désactiver les menus année/mois dans le template
  get isYearMonthDisabled(): boolean {
    return this.isLoading || this.years.length === 0;
  }

  get selectedCorrelationLabel(): string {
    return this.correlationOptions.find(option => option.key === this.selectedCorrelation)?.label ?? 'Corrélation';
  }

  private getCurrentCorrelationConfig() {
    return this.correlationConfig[this.selectedCorrelation];
  }

  get currentCorrelationPalette() {
    return this.getCurrentCorrelationConfig().palette;
  }

  private getMetricValue(row: ObservationDailyStatsEvolutionDTO, metric: DailyMetricKey): number {
    const field = this.metricMeta[metric].field;
    return Number(row[field]);
  }

  private getCorrelationSeries() {
    const config = this.getCurrentCorrelationConfig();
    const filtered = this.getFilteredStatsForSelection();
    return filtered
      .map(row => {
        const parsed = this.parseDayLocal(row.day);
        const x = this.getMetricValue(row, config.xMetric);
        const y = this.getMetricValue(row, config.yMetric);
        return {
          x,
          y,
          day: parsed?.d ?? null
        };
      })
      .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
  }

  private getFilteredStatsForSelection(): ObservationDailyStatsEvolutionDTO[] {
    const selY = this.selectedYear != null ? Number(this.selectedYear) : null;
    const selM = Number(this.selectedMonthIndex);
    if (!this.dailyStats?.length || selY === null) return [];
    return this.dailyStats.filter(d => {
      const p = d?.day ? this.parseDayLocal(d.day) : null;
      return !!p && p.y === selY && p.m === selM;
    });
  }

  get correlationInsight(): { count: number; coefficient: number | null; direction: string; strength: string } {
    const filtered = this.getCorrelationSeries();

    const count = filtered.length;
    if (count < 2) {
      return {
        count,
        coefficient: null,
        direction: 'insuffisante',
        strength: 'Données insuffisantes'
      };
    }

    const xs = filtered.map(d => d.x);
    const ys = filtered.map(d => d.y);
    const coefficient = this.calculatePearsonCorrelation(xs, ys);
    const absolute = Math.abs(coefficient);

    let strength = 'Faible';
    if (absolute >= 0.7) {
      strength = 'Forte';
    } else if (absolute >= 0.4) {
      strength = 'Modérée';
    }

    let direction = 'positive';
    if (coefficient < -0.05) {
      direction = 'négative';
    } else if (coefficient <= 0.05) {
      direction = 'quasi nulle';
    }

    return { count, coefficient, direction, strength };
  }

  get correlationNarrative(): string {
    const insight = this.correlationInsight;
    const config = this.getCurrentCorrelationConfig();
    const xLabel = this.metricMeta[config.xMetric].label;
    const yLabel = this.metricMeta[config.yMetric].label;

    if (insight.count < 2 || insight.coefficient === null) {
      return `Les données disponibles sont insuffisantes pour dégager une tendance fiable entre ${xLabel} et ${yLabel}.`;
    }

    const coefficient = insight.coefficient;
    const absCoefficient = Math.abs(coefficient);

    if (absCoefficient <= 0.05) {
      return `Sur la période sélectionnée, aucune relation linéaire nette ne se dégage entre ${xLabel} et ${yLabel}.`;
    }

    if (coefficient < 0) {
      if (absCoefficient >= 0.7) {
        return `On observe une relation inverse marquée : lorsque ${xLabel} augmente, ${yLabel} a globalement tendance à diminuer.`;
      }
      if (absCoefficient >= 0.4) {
        return `On remarque une tendance inverse modérée : lorsque ${xLabel} augmente, ${yLabel} tend plutôt à diminuer, même si la relation n’est pas parfaitement régulière.`;
      }
      return `Une légère tendance inverse apparaît : lorsque ${xLabel} augmente, ${yLabel} semble diminuer dans certains cas, sans que cette relation soit très marquée.`;
    }

    if (absCoefficient >= 0.7) {
      return `On observe une relation positive marquée : lorsque ${xLabel} augmente, ${yLabel} tend également à augmenter sur la période étudiée.`;
    }
    if (absCoefficient >= 0.4) {
      return `On remarque une tendance positive modérée : lorsque ${xLabel} augmente, ${yLabel} tend aussi à augmenter, avec une dispersion encore visible entre les points.`;
    }
    return `Une légère tendance positive apparaît : lorsque ${xLabel} augmente, ${yLabel} semble parfois augmenter également, mais sans relation fortement marquée.`;
  }

  private calculatePearsonCorrelation(xs: number[], ys: number[]): number {
    const n = Math.min(xs.length, ys.length);
    if (n < 2) return 0;

    const meanX = xs.reduce((sum, value) => sum + value, 0) / n;
    const meanY = ys.reduce((sum, value) => sum + value, 0) / n;

    let numerator = 0;
    let denomX = 0;
    let denomY = 0;

    for (let i = 0; i < n; i += 1) {
      const dx = xs[i] - meanX;
      const dy = ys[i] - meanY;
      numerator += dx * dy;
      denomX += dx * dx;
      denomY += dy * dy;
    }

    const denominator = Math.sqrt(denomX * denomY);
    if (denominator === 0) return 0;
    return numerator / denominator;
  }

  private getPaddedRange(values: number[], fallback: { min: number; max: number }) {
    if (!values.length) return fallback;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spread = Math.max(max - min, 1);
    const padding = spread * 0.12;
    return {
      min: Number((min - padding).toFixed(1)),
      max: Number((max + padding).toFixed(1))
    };
  }

  // Chargement unique des données pour la région
  loadStats() {
    if (!this.regionName) return;
    this.isLoading = true;
    this.statsService.getDailyStats(this.regionName, 0, 10000).subscribe({
      next: (data) => {
        this.dailyStats = data;
        // Extraire dynamiquement les années à partir des données reçues
        const yearsSet = new Set<number>(
          (this.dailyStats || []).map(d => {
            const p = d?.day ? this.parseDayLocal(d.day) : null;
            return p ? p.y : NaN;
          })
        );
        this.years = Array.from(yearsSet).filter(y => !isNaN(y)).sort();
        // Sélectionner la dernière année disponible
        this.selectedYear = this.years.length > 0 ? this.years[this.years.length - 1] : null;
        this.updateMonthsForYear();
        this.isLoading = false;
        this.renderChart();
        this.cdr.markForCheck();
      },
      error: () => {
        this.dailyStats = [];
        this.years = [];
        this.selectedYear = null;
        this.monthsAvailable = [];
        this.selectedMonthIndex = 0;
        this.isLoading = false;
        this.renderChart();
        this.cdr.markForCheck();
      }
    });
  }

  // Met à jour les mois disponibles pour l'année sélectionnée
  updateMonthsForYear() {
    const y = this.selectedYear != null ? Number(this.selectedYear) : null;
    if (y != null && this.dailyStats.length > 0) {
      const monthsSet = new Set<number>(
        this.dailyStats
          .filter(d => {
            const p = d?.day ? this.parseDayLocal(d.day) : null;
            return !!p && p.y === y;
          })
          .map(d => this.parseDayLocal(d.day)!.m)
      );
      this.monthsAvailable = Array.from(monthsSet).sort((a, b) => a - b);
      this.selectedMonthIndex =
        this.monthsAvailable.length > 0 ? this.monthsAvailable[this.monthsAvailable.length - 1] : 0;
    } else {
      this.monthsAvailable = [];
      this.selectedMonthIndex = 0;
    }
  }

  // Appelé par (ngModelChange) sur le select année
  onYearChange(year: number | null) {
    this.closePopup();
    this.selectedYear = year != null ? Number(year) : null;
    this.updateMonthsForYear();
    if (this.monthsAvailable.length > 0) {
      const first = this.monthsAvailable[0];
      this.selectedMonthIndex = first !== undefined ? first : 0;
    } else {
      this.selectedMonthIndex = 0;
    }
    this.renderChart();
    this.cdr.markForCheck();
  }

  // Appelé par (ngModelChange) sur le select mois
  onMonthChange(index: number) {
    this.closePopup();
    this.selectedMonthIndex = Number(index);
    this.renderChart();
    this.cdr.markForCheck();
  }

  /**
   * @param chartIndex index du point sur le graphique = jour du mois - 1 (0-based)
   */
  getDayDetails(chartIndex: number) {
    const y = this.selectedYear != null ? Number(this.selectedYear) : null;
    const monthIdx = Number(this.selectedMonthIndex);
    if (y == null || chartIndex < 0) return null;
    const dayOfMonth = chartIndex + 1;
    const d = this.dailyStats.find(row => this.yearMonthDayMatch(row, y, monthIdx, dayOfMonth));
    if (!d) return null;
    return {
      max: d.maxTempDay,
      recordMax: d.recordMax,
      min: d.minTempDay,
      recordMin: d.recordMin,
      tempMean: d.tempMean,
      precipTotal: d.precipTotal,
      windSpeedMean: d.windSpeedMean,
      windGustMax: d.windGustMax,
      humidityMean: d.humidityMean,
      isRecordHot: d.isRecordHot,
      isRecordCold: d.isRecordCold
    };
  }

  chartColors: Record<string, { border: string; background: string }> = {
    temperature: { border: '#ff9800', background: 'rgba(255, 193, 7, 0.15)' },
    precipitation: { border: '#2196f3', background: 'rgba(33, 150, 243, 0.15)' },
    humidity: { border: '#00bcd4', background: 'rgba(0, 188, 212, 0.15)' },
    wind: { border: '#8d6e63', background: 'rgba(141, 110, 99, 0.15)' },
    correlation: { border: '#7c3aed', background: 'rgba(124, 58, 237, 0.18)' }
  };

  ngAfterViewInit() {
    this.renderChart();
  }

  ngOnDestroy() {
    const canvas = this.dailyChartRef?.nativeElement;
    if (canvas) {
      canvas.removeEventListener('click', this.onCanvasClick);
    }
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  }

  private addCanvasClickListener() {
    const canvas = this.dailyChartRef?.nativeElement;
    if (!canvas) return;
    canvas.removeEventListener('click', this.onCanvasClick);
    canvas.addEventListener('click', this.onCanvasClick);
  }

  showPopup(dayIdx: number) {
    if (this.popupVisible && this.popupDayIdx === dayIdx) {
      this.closePopup();
      return;
    }
    this.popupVisible = true;
    this.popupDayIdx = dayIdx;
    // Ajoute la classe CSS dynamique sur le body pour la couleur du popup
    document.body.classList.remove('popup-temperature', 'popup-precipitation', 'popup-humidity', 'popup-wind');
    document.body.classList.add('popup-' + this.selectedMetric);
    this.renderChart(); // Force le rafraîchissement du graphique
    this.cdr.markForCheck();
  }

  closePopup() {
    this.popupVisible = false;
    this.popupDayIdx = null;
    // Retire la classe CSS dynamique du body
    document.body.classList.remove('popup-temperature', 'popup-precipitation', 'popup-humidity', 'popup-wind', 'popup-correlation');
    this.renderChart(); // Force le rafraîchissement du graphique
  }

  setMetric(metric: string) {
    this.closePopup();
    const nextMetric = metric as 'temperature' | 'precipitation' | 'humidity' | 'wind' | 'correlation';
    if (nextMetric === 'correlation') {
      this.selectedMetric = 'correlation';
      this.correlationMenuOpen = !this.correlationMenuOpen;
    } else {
      this.selectedMetric = nextMetric;
      this.correlationMenuOpen = false;
    }
    this.renderChart();
    this.cdr.markForCheck();
  }

  setCorrelation(correlation: string) {
    this.selectedCorrelation = correlation as CorrelationKey;
    this.selectedMetric = 'correlation';
    this.correlationMenuOpen = false;
    this.closePopup();
    this.renderChart();
    this.cdr.markForCheck();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.correlationMenuOpen) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('.correlation-button-group')) return;
    this.correlationMenuOpen = false;
    this.cdr.markForCheck();
  }

  setYear(year: number | null) {
    if (year === null) return;
    this.selectedYear = year;
    this.updateMonthsForYear();
    // Ne pas appeler renderChart ici, car loadStats le fait déjà
  }

  setMonth(index: number) {
    this.selectedMonthIndex = index;
    this.renderChart();
  }

  renderChart() {
    if (!this.dailyChartRef) return;
    const ctx = this.dailyChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const metric = this.selectedMetric;
    const color = this.chartColors[metric];
    const isCorrelation = metric === 'correlation';
    const days = this.daysInMonth;
    const labels = Array.from({ length: days }, (_, i) => (i + 1).toString());
    // Filtrer les données pour le mois/année sélectionnés et les aligner sur les jours du mois
    let data: (number|null)[] = Array(days).fill(null);
    const selY = this.selectedYear != null ? Number(this.selectedYear) : null;
    const selM = Number(this.selectedMonthIndex);
    const filtered = this.getFilteredStatsForSelection();

    if (this.dailyStats && this.dailyStats.length > 0 && selY !== null) {
      filtered.forEach(d => {
        const p = this.parseDayLocal(d.day);
        if (!p) return;
        const dayIdx = p.d - 1;
        switch (metric) {
          case 'temperature':
            data[dayIdx] = d.tempMean;
            break;
          case 'precipitation':
            data[dayIdx] = d.precipTotal;
            break;
          case 'humidity':
            data[dayIdx] = d.humidityMean;
            break;
          case 'wind':
            data[dayIdx] = d.windSpeedMean;
            break;
        }
      });
    }

    const activeCorrelation = this.getCurrentCorrelationConfig();
    const xMeta = this.metricMeta[activeCorrelation.xMetric];
    const yMeta = this.metricMeta[activeCorrelation.yMetric];
    const correlationPalette = activeCorrelation.palette;

    const correlationPoints = isCorrelation ? this.getCorrelationSeries() : [];

    const correlationXRange = this.getPaddedRange(
      correlationPoints.map(point => Number(point.x)),
      { min: 0, max: 10 }
    );
    const correlationYRange = this.getPaddedRange(
      correlationPoints.map(point => Number(point.y)),
      { min: 0, max: 100 }
    );

    const isDarkTheme = document.body.classList.contains('theme-dark');
    const baseTextColor = isDarkTheme ? '#e2e8f0' : '#232e52';
    const mutedTextColor = isDarkTheme ? '#cbd5e1' : '#232e52';
    const axisGridColor = isDarkTheme ? 'rgba(148, 163, 184, 0.34)' : '#e0e7ef';

    // Détermine l'index du jour sélectionné pour l'annotation et la surbrillance
    const selectedIdx = !isCorrelation && this.popupVisible && this.popupDayIdx !== null ? this.popupDayIdx : null;

    // Génère les couleurs des labels de l'axe X (surbrillance du jour sélectionné)
    const tickColors = labels.map((_, i) =>
      selectedIdx === i ? '#ff9800' : baseTextColor
    );

    this.chart = new Chart(ctx, {
      type: isCorrelation ? 'scatter' : metric === 'precipitation' ? 'bar' : 'line',
      data: {
        labels: isCorrelation ? undefined : labels,
        datasets: [
          {
            label: isCorrelation
              ? `Corrélation ${this.selectedCorrelationLabel}`
              : this.metrics.find(m => m.key === metric)?.label + ' quotidienne',
            data: isCorrelation ? correlationPoints : data,
            borderColor: color.border,
            backgroundColor: isCorrelation ? correlationPalette.pointBg : color.background,
            fill: !isCorrelation && metric !== 'precipitation',
            tension: !isCorrelation && metric !== 'precipitation' ? 0.4 : undefined,
            pointRadius: isCorrelation ? 6 : metric !== 'precipitation' ? 3 : 0,
            pointHoverRadius: isCorrelation ? 8 : undefined,
            pointBorderColor: isCorrelation ? correlationPalette.pointBorder : color.border,
            pointBorderWidth: isCorrelation ? 2 : 1,
            pointHitRadius: 12,
            showLine: false,
            borderWidth: isCorrelation ? 0 : 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: isCorrelation ? { top: 8, right: 10, bottom: 4, left: 6 } : { top: 0, right: 0, bottom: 0, left: 0 }
        },
        interaction: isCorrelation ? { mode: 'nearest', intersect: true } : { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: !isCorrelation,
            labels: { color: baseTextColor, font: { size: 11, weight: 'bold' } }
          },
          title: { display: false },
          tooltip: {
            enabled: isCorrelation,
            backgroundColor: isCorrelation ? correlationPalette.tooltipBg : undefined,
            titleColor: isCorrelation ? '#f8fafc' : undefined,
            bodyColor: isCorrelation ? '#e2e8f0' : undefined,
            padding: isCorrelation ? 12 : undefined,
            displayColors: false,
            callbacks: isCorrelation ? {
              title: (items: TooltipItem<'scatter'>[]) => {
                const day = (items[0]?.raw as { day?: number | null } | undefined)?.day;
                return day != null ? `Jour ${day}` : 'Observation';
              },
              label: (context: TooltipItem<'scatter'>) => {
                const raw = context.raw as { x?: number; y?: number; day?: number | null };
                return [
                  `${xMeta.axisLabel.replace(/ \(.+\)/, '')}: ${raw.x?.toFixed(2) ?? 'N/A'} ${xMeta.unit}`,
                  `${yMeta.axisLabel.replace(/ \(.+\)/, '')}: ${raw.y?.toFixed(2) ?? 'N/A'} ${yMeta.unit}`
                ];
              }
            } : undefined
          },
          annotation: !isCorrelation && selectedIdx !== null ? {
            annotations: {
              selectedLine: {
                type: 'line',
                // Utilise le label du jour sélectionné pour xMin/xMax
                xMin: labels[selectedIdx],
                xMax: labels[selectedIdx],
                borderColor: color.border,
                borderWidth: 2,
                borderDash: [4, 4],
                label: { display: false },
                z: 10
              }
            }
          } : undefined
        },
        elements: {
          point: {
            hitRadius: 10,
            hoverRadius: 8
          }
        },
        scales: {
          x: {
            min: isCorrelation ? correlationXRange.min : undefined,
            max: isCorrelation ? correlationXRange.max : undefined,
            title: {
              display: true,
              text: isCorrelation ? xMeta.axisLabel : 'Jour',
              color: baseTextColor,
              font: { size: 12, weight: 'bold' }
            },
            ticks: {
              color: isCorrelation ? baseTextColor : tickColors,
              font: { size: 11 },
              padding: 8
            },
            grid: { color: axisGridColor, drawOnChartArea: !isCorrelation ? false : true },
            border: { display: false }
          },
          y: {
            beginAtZero: false,
            min: isCorrelation ? correlationYRange.min : undefined,
            max: isCorrelation ? correlationYRange.max : undefined,
            title: {
              display: isCorrelation,
              text: yMeta.axisLabel,
              color: baseTextColor,
              font: { size: 12, weight: 'bold' }
            },
            ticks: { color: mutedTextColor, font: { size: 11 }, padding: 8 },
            grid: { color: axisGridColor },
            border: { display: false }
          }
        }
      } as any
    });
    this.chart.resize();
    this.addCanvasClickListener();
  }

  // (showDayPopup et closeDayPopup supprimés, remplacés par showPopup/closePopup)
}
