import { Component, AfterViewInit, Input } from '@angular/core';
import { ObservationMonthlyService } from '../../service/observation-monthly.service';
import { ObservationMonthlyEvolutionDTO } from '../../models/observation-monthly-evolution.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Chart from 'chart.js/auto';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { ChartEvent, ActiveElement } from 'chart.js';

type HistoricalMetricKey = 'temperature' | 'precipitation' | 'humidity' | 'sun';
type HistoricalCorrelationKey =
  | 'temperature-humidity'
  | 'temperature-precipitation'
  | 'temperature-wind'
  | 'humidity-precipitation'
  | 'humidity-wind'
  | 'precipitation-wind';

@Component({
  selector: 'app-historical-chart',
  standalone: true,
  imports: [CommonModule, FormsModule, MatSelectModule, MatOptionModule, MatDatepickerModule, MatInputModule, MatNativeDateModule],
  templateUrl: './historical-chart.html',
  styleUrls: ['./historical-chart.scss']
})
export class HistoricalChartComponent implements AfterViewInit {

  
      ngOnChanges(): void {
        // Toujours charger les données si regionName change ou à l’initialisation
        if (this.regionName && this.regionName.trim() !== '') {
          this.loadEvolutionData();
        }
      }
    selectedYear: number | 'all' | null = null;
    availableYears: number[] = [];
  selectedType: HistoricalMetricKey | 'correlation' = 'temperature';
  selectedCorrelation: HistoricalCorrelationKey = 'temperature-humidity';
  correlationMenuOpen = false;
  chart: Chart | null = null;
  types = [
    { key: 'temperature', label: 'Température' },
    { key: 'precipitation', label: 'Précipitation' },
    { key: 'humidity', label: 'Humidité' },
    { key: 'sun', label: 'Vent' },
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
  evolutionData: ObservationMonthlyEvolutionDTO[] = [];
  // regionName will be provided by parent (Home component)
  @Input() regionName: string = '';
  months: string[] = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'
  ];
  dateSelected: { [key: string]: Date | null } = {};
  selectedDonutSegment: { index: number, value: number, percent: number, label: string } | null = null;

  private readonly metricMeta: Record<HistoricalMetricKey, {
    label: string;
    axisLabel: string;
    unit: string;
    field: keyof ObservationMonthlyEvolutionDTO;
  }> = {
    temperature: {
      label: 'la température',
      axisLabel: 'Température moyenne (°C)',
      unit: '°C',
      field: 'temperaturemoyenne'
    },
    precipitation: {
      label: 'les précipitations',
      axisLabel: 'Précipitations moyennes (mm)',
      unit: 'mm',
      field: 'precipitationmoyenne'
    },
    humidity: {
      label: 'l’humidité',
      axisLabel: 'Humidité moyenne (%)',
      unit: '%',
      field: 'humiditemoyenne'
    },
    sun: {
      label: 'le vent',
      axisLabel: 'Vent maximal moyen (km/h)',
      unit: 'km/h',
      field: 'ventmaxmoyen'
    }
  };

  private readonly correlationConfig: Record<HistoricalCorrelationKey, {
    xMetric: HistoricalMetricKey;
    yMetric: HistoricalMetricKey;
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
      yMetric: 'sun',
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
      yMetric: 'sun',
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
      yMetric: 'sun',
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

  constructor(private obsService: ObservationMonthlyService) {}

  get selectedCorrelationLabel(): string {
    return this.correlationOptions.find(option => option.key === this.selectedCorrelation)?.label ?? 'Corrélation';
  }

  get currentCorrelationPalette() {
    return this.correlationConfig[this.selectedCorrelation].palette;
  }

  get correlationInsight(): { count: number; coefficient: number | null; direction: string; strength: string } {
    const series = this.getCorrelationSeries();
    const count = series.length;

    if (count < 2) {
      return {
        count,
        coefficient: null,
        direction: 'insuffisante',
        strength: 'Données insuffisantes'
      };
    }

    const xs = series.map(item => item.x);
    const ys = series.map(item => item.y);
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
    const config = this.correlationConfig[this.selectedCorrelation];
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

  ngAfterViewInit(): void {
    // Ne rien faire ici, le chargement se fait dans ngOnChanges
  }

  private getFilteredEvolutionData(): ObservationMonthlyEvolutionDTO[] {
    if (this.selectedYear === 'all') {
      return this.evolutionData;
    }
    return this.evolutionData.filter((d: ObservationMonthlyEvolutionDTO) => d.annee === this.selectedYear);
  }

  private getMetricValue(row: ObservationMonthlyEvolutionDTO, metric: HistoricalMetricKey): number {
    return Number(row[this.metricMeta[metric].field]);
  }

  private getCorrelationSeries() {
    const config = this.correlationConfig[this.selectedCorrelation];
    return this.getFilteredEvolutionData()
      .map(row => ({
        x: this.getMetricValue(row, config.xMetric),
        y: this.getMetricValue(row, config.yMetric),
        annee: row.annee,
        mois: row.mois,
        moisNom: row.moisNom
      }))
      .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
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

  loadEvolutionData(): void {
    if (!this.regionName) return;
    this.obsService.getMonthlyStatsEvolution(this.regionName).subscribe((data: ObservationMonthlyEvolutionDTO[]) => {
      // Toutes les années disponibles
      const allYears = Array.from(new Set(data.map(d => d.annee))).sort((a, b) => b - a);
      this.evolutionData = data;
      // Filtrer les années pour lesquelles il existe au moins une donnée pour le type ET la région sélectionnée
      this.availableYears = allYears.filter(year => {
        return data.some(d => d.annee === year &&
          (
            (this.selectedType === 'temperature' && d.temperaturemoyenne !== undefined)
            || (this.selectedType === 'humidity' && d.humiditemoyenne !== undefined)
            || (this.selectedType === 'precipitation' && d.precipitationmoyenne !== undefined)
            || (this.selectedType === 'sun' && d.ventmaxmoyen !== undefined)
          )
        );
      });
      this.selectedYear = this.availableYears[0] ?? null;
      this.renderChart();
    });
  }

  renderChart(): void {
      const isDarkTheme = document.body.classList.contains('theme-dark');
      const baseTextColor = isDarkTheme ? '#e2e8f0' : '#232e52';
      const mutedTextColor = isDarkTheme ? '#cbd5e1' : '#232e52';
      const axisGridColor = isDarkTheme ? 'rgba(148, 163, 184, 0.34)' : '#e3e3e3';
      let filteredData: ObservationMonthlyEvolutionDTO[] = this.getFilteredEvolutionData();
      const allYearsInData = Array.from(new Set(this.evolutionData.map(d => d.annee)));
      if (filteredData.length === 0) {
        // Affiche un message sur le graphique si aucune donnée
        this.chart?.destroy();
        const ctx = (document.getElementById('historicalChart') as HTMLCanvasElement)?.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.font = '16px Arial';
          ctx.fillStyle = '#888';
          ctx.textAlign = 'center';
          ctx.fillText('Aucune donnée disponible', ctx.canvas.width / 2, ctx.canvas.height / 2);
        }
        return;
      }
    // Affichage moderne : boutons type, menu année, 12 mois de l'année sélectionnée
    const moisOrder = this.months;
    // Générer les labels pour tous les mois
    const labels = moisOrder.map(m => m.charAt(0).toUpperCase() + m.slice(1));
    // Préparer les valeurs pour chaque mois (null si absent)
    // Affiche uniquement la variable sélectionnée
    let data: number[] = [];
    let label = '';
    let color = '#1976d2';
    switch (this.selectedType) {
      case 'temperature':
        data = labels.map((_, i) => {
          const entry = filteredData.find(d => d.mois === i + 1);
          return entry && entry.temperaturemoyenne !== undefined ? entry.temperaturemoyenne : NaN;
        });
        label = 'Température moyenne';
        color = '#1976d2';
        break;
      case 'humidity':
        data = labels.map((_, i) => {
          const entry = filteredData.find(d => d.mois === i + 1);
          return entry && entry.humiditemoyenne !== undefined ? entry.humiditemoyenne : NaN;
        });
        label = 'Humidité moyenne';
        color = '#00bcd4';
        break;
      case 'precipitation':
        data = labels.map((_, i) => {
          const entry = filteredData.find(d => d.mois === i + 1);
          return entry && entry.precipitationmoyenne !== undefined ? entry.precipitationmoyenne : NaN;
        });
        label = 'Précipitation moyenne';
        color = '#2196f3';
        break;
      case 'sun':
        data = labels.map((_, i) => {
          const entry = filteredData.find(d => d.mois === i + 1);
          return entry && entry.ventmaxmoyen !== undefined ? entry.ventmaxmoyen : NaN;
        });
        label = 'Vent maximal moyen';
        color = '#fbc02d';
        break;
    }
    const correlationConfig = this.correlationConfig[this.selectedCorrelation];
    const xMeta = this.metricMeta[correlationConfig.xMetric];
    const yMeta = this.metricMeta[correlationConfig.yMetric];
    const correlationPalette = correlationConfig.palette;
    const correlationPoints = this.selectedType === 'correlation' ? this.getCorrelationSeries() : [];
    const correlationXRange = this.getPaddedRange(correlationPoints.map(point => point.x), { min: 0, max: 10 });
    const correlationYRange = this.getPaddedRange(correlationPoints.map(point => point.y), { min: 0, max: 100 });

    let chartType: 'bar' | 'line' | 'scatter' = this.selectedType === 'correlation'
      ? 'scatter'
      : this.selectedType === 'precipitation' ? 'bar' : 'line';
    const ctx = document.getElementById('historicalChart') as HTMLCanvasElement;
    if (!ctx) return;
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
    // Dégradé pour température, humidité et vent
    let gradient = null;
    if ((this.selectedType === 'temperature' || this.selectedType === 'humidity' || this.selectedType === 'sun') && ctx) {
      const gctx = ctx.getContext('2d');
      if (gctx) {
        gradient = gctx.createLinearGradient(0, 0, 0, ctx.height);
        if (this.selectedType === 'temperature') {
          gradient.addColorStop(0, 'rgba(25, 118, 210, 0.6)');
          gradient.addColorStop(1, 'rgba(25, 118, 210, 0.1)');
        } else if (this.selectedType === 'humidity') {
          gradient.addColorStop(0, 'rgba(0, 188, 212, 0.6)');
          gradient.addColorStop(1, 'rgba(0, 188, 212, 0.1)');
        } else if (this.selectedType === 'sun') {
          gradient.addColorStop(0, 'rgba(251, 192, 45, 0.6)');
          gradient.addColorStop(1, 'rgba(251, 192, 45, 0.1)');
        }
      }
    }
    const datasets: any = this.selectedType === 'correlation'
      ? [
          {
            label: `Corrélation ${this.selectedCorrelationLabel}`,
            data: correlationPoints,
            borderColor: correlationPalette.pointBorder,
            backgroundColor: correlationPalette.pointBg,
            pointRadius: 6,
            pointHoverRadius: 8,
            pointBorderColor: correlationPalette.pointBorder,
            pointBorderWidth: 2,
            pointHitRadius: 12,
            showLine: false,
            borderWidth: 0
          }
        ]
      : this.selectedYear === 'all'
        ? allYearsInData.map((year, idx) => {
            let colorList = [
              '#1976d2', '#00bcd4', '#2196f3', '#fbc02d', '#e91e63', '#8bc34a', '#ff9800', '#9c27b0'
            ];
            let datasetColor = colorList[idx % colorList.length];
            let gctx = ctx.getContext('2d');
            let gradient = null;
            if (gctx) {
              gradient = gctx.createLinearGradient(0, 0, 0, ctx.height);
              if (datasetColor === '#1976d2') {
                gradient.addColorStop(0, 'rgba(25, 118, 210, 0.6)');
                gradient.addColorStop(1, 'rgba(25, 118, 210, 0.1)');
              } else if (datasetColor === '#00bcd4') {
                gradient.addColorStop(0, 'rgba(0, 188, 212, 0.6)');
                gradient.addColorStop(1, 'rgba(0, 188, 212, 0.1)');
              } else if (datasetColor === '#2196f3') {
                gradient.addColorStop(0, 'rgba(33, 150, 243, 0.6)');
                gradient.addColorStop(1, 'rgba(33, 150, 243, 0.1)');
              } else if (datasetColor === '#fbc02d') {
                gradient.addColorStop(0, 'rgba(251, 192, 45, 0.6)');
                gradient.addColorStop(1, 'rgba(251, 192, 45, 0.1)');
              } else if (datasetColor === '#e91e63') {
                gradient.addColorStop(0, 'rgba(233, 30, 99, 0.6)');
                gradient.addColorStop(1, 'rgba(233, 30, 99, 0.1)');
              } else if (datasetColor === '#8bc34a') {
                gradient.addColorStop(0, 'rgba(139, 195, 74, 0.6)');
                gradient.addColorStop(1, 'rgba(139, 195, 74, 0.1)');
              } else if (datasetColor === '#ff9800') {
                gradient.addColorStop(0, 'rgba(255, 152, 0, 0.6)');
                gradient.addColorStop(1, 'rgba(255, 152, 0, 0.1)');
              } else if (datasetColor === '#9c27b0') {
                gradient.addColorStop(0, 'rgba(156, 39, 176, 0.6)');
                gradient.addColorStop(1, 'rgba(156, 39, 176, 0.1)');
              }
            }
            let yearData: number[] = labels.map((_, i) => {
              const entry = filteredData.find(d => d.annee === year && d.mois === i + 1);
              switch (this.selectedType) {
                case 'temperature': return entry && entry.temperaturemoyenne !== undefined ? entry.temperaturemoyenne : NaN;
                case 'humidity': return entry && entry.humiditemoyenne !== undefined ? entry.humiditemoyenne : NaN;
                case 'precipitation': return entry && entry.precipitationmoyenne !== undefined ? entry.precipitationmoyenne : NaN;
                case 'sun': return entry && entry.ventmaxmoyen !== undefined ? entry.ventmaxmoyen : NaN;
                default: return NaN;
              }
            });
            return {
              label: year.toString(),
              data: yearData,
              borderColor: datasetColor,
              backgroundColor: gradient || datasetColor,
              fill: true,
              tension: 0.5,
              pointRadius: 0,
              borderWidth: 2
            };
          })
        : [
            {
              label,
              data,
              borderColor: color,
              backgroundColor: (this.selectedType === 'temperature' || this.selectedType === 'humidity' || this.selectedType === 'sun') && gradient ? gradient : color,
              fill: this.selectedType === 'temperature' || this.selectedType === 'humidity' || this.selectedType === 'sun',
              tension: 0.5,
              pointRadius: 0,
              pointBackgroundColor: color,
              borderWidth: 2,
              hoverBorderColor: '#fff',
              hoverBackgroundColor: '#fff',
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: color
            }
          ];

    this.chart = new Chart(ctx, {
      type: chartType,
      data: {
        labels: this.selectedType === 'correlation' ? undefined : labels,
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: this.selectedType !== 'correlation',
            labels: {
              color: baseTextColor,
              font: { weight: 'bold', size: 14 }
            }
          },
          tooltip: {
            enabled: true,
            mode: this.selectedType === 'correlation' ? 'nearest' : 'index',
            intersect: this.selectedType === 'correlation',
            backgroundColor: this.selectedType === 'correlation' ? correlationPalette.tooltipBg : '#232e52',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: this.selectedType === 'correlation' ? correlationPalette.pointBorder : color,
            borderWidth: 1,
            displayColors: this.selectedType !== 'correlation',
            callbacks: this.selectedType === 'correlation' ? {
              title: (items) => {
                const raw = items[0]?.raw as { annee?: number; moisNom?: string } | undefined;
                return raw ? `${raw.moisNom} ${raw.annee}` : 'Observation';
              },
              label: (context) => {
                const raw = context.raw as { x?: number; y?: number };
                return [
                  `${xMeta.axisLabel.replace(/ \(.+\)/, '')}: ${raw.x?.toFixed(2) ?? 'N/A'} ${xMeta.unit}`,
                  `${yMeta.axisLabel.replace(/ \(.+\)/, '')}: ${raw.y?.toFixed(2) ?? 'N/A'} ${yMeta.unit}`
                ];
              }
            } : undefined
          }
        },
        scales: {
          x: {
            min: this.selectedType === 'correlation' ? correlationXRange.min : undefined,
            max: this.selectedType === 'correlation' ? correlationXRange.max : undefined,
            title: this.selectedType === 'correlation' ? {
              display: true,
              text: xMeta.axisLabel,
              color: baseTextColor,
              font: { weight: 'bold', size: 13 }
            } : undefined,
            ticks: { color: mutedTextColor, font: { weight: 'bold', size: 13 } },
            grid: { color: this.selectedType === 'correlation' ? axisGridColor : 'transparent' }
          },
          y: {
            min: this.selectedType === 'correlation' ? correlationYRange.min : undefined,
            max: this.selectedType === 'correlation' ? correlationYRange.max : undefined,
            title: this.selectedType === 'correlation' ? {
              display: true,
              text: yMeta.axisLabel,
              color: baseTextColor,
              font: { weight: 'bold', size: 13 }
            } : undefined,
            ticks: { color: mutedTextColor, font: { weight: 'bold', size: 13 } },
            grid: { color: this.selectedType === 'correlation' ? axisGridColor : axisGridColor }
          }
        }
      }
    });
  }
  onYearChange(year: number): void {
    this.selectedYear = year;
    this.renderChart();
  }

  setType(type: string): void {
    const nextType = type as HistoricalMetricKey | 'correlation';
    if (nextType === 'correlation') {
      this.selectedType = 'correlation';
      this.correlationMenuOpen = !this.correlationMenuOpen;
    } else {
      this.selectedType = nextType;
      this.correlationMenuOpen = false;
    }
    // Refiltrer les années disponibles selon le type
    this.availableYears = Array.from(new Set(this.evolutionData.map(d => d.annee))).filter(year => {
      return this.evolutionData.some(d => d.annee === year &&
        (
          (this.selectedType === 'temperature' && d.temperaturemoyenne !== undefined)
          || (this.selectedType === 'humidity' && d.humiditemoyenne !== undefined)
          || (this.selectedType === 'precipitation' && d.precipitationmoyenne !== undefined)
          || (this.selectedType === 'sun' && d.ventmaxmoyen !== undefined)
          || this.selectedType === 'correlation'
        )
      );
    });
    // Si l'année sélectionnée n'est plus disponible, prendre la première année
    if (typeof this.selectedYear === 'number' && !this.availableYears.includes(this.selectedYear)) {
      this.selectedYear = this.availableYears[0] ?? null;
    }
    this.renderChart();
  }

  setCorrelation(correlation: string): void {
    this.selectedCorrelation = correlation as HistoricalCorrelationKey;
    this.selectedType = 'correlation';
    this.correlationMenuOpen = false;
    this.renderChart();
  }

  renderDonutChart(labels: string[], values: number[]) {
    const ctx = document.getElementById('donutChart') as HTMLCanvasElement;
    if (!ctx) return;
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
    const total = values.reduce((a, b) => a + b, 0);
    this.chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: ['#2196f3', '#ff9800', '#e91e63', '#1976d2', '#00bcd4', '#fbc02d'],
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false
          }
        },
        onClick: (event: ChartEvent, elements: ActiveElement[], chart: Chart) => {
          if (elements.length > 0) {
            const idx = elements[0].index;
            const value = values[idx];
            const percent = Math.round((value / total) * 100);
            const label = labels[idx];
            this.selectedDonutSegment = { index: idx, value, percent, label };
          } else {
            this.selectedDonutSegment = null;
          }
        }
      }
    });
  }
}