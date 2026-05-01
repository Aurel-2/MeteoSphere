import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  inject,
  ChangeDetectorRef,
  HostListener
} from '@angular/core';

import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { animate, style, transition, trigger } from '@angular/animations';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import {
  RealtimeService,
  RealtimeStationDTO,
  ObservationRealtime
} from '../../service/realtime.service';

import 'leaflet.markercluster';

declare var L: any;

interface Alert {
  id: string;
  level: 'danger' | 'warning' | 'info';
  icon: string;
  message: string;
}

@Component({
  selector: 'app-realtime',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, DecimalPipe],
  templateUrl: './realtime.html',
  styleUrls: ['./realtime.scss'],
  animations: [
    trigger('slideIn', [
      transition(':enter', [
        style({ transform: 'translateX(100%)' }),
        animate('300ms ease', style({ transform: 'translateX(0)' }))
      ]),
      transition(':leave', [
        animate('200ms ease', style({ transform: 'translateX(100%)' }))
      ])
    ])
  ]
})
export default class RealtimeComponent implements OnInit, AfterViewInit, OnDestroy {

  private realtimeService = inject(RealtimeService);
  private cdr             = inject(ChangeDetectorRef);

  stations:          RealtimeStationDTO[] = [];
  filteredStations:  RealtimeStationDTO[] = [];
  selectedStation:   RealtimeStationDTO | null = null;
  stationHistory:    ObservationRealtime[] = [];

  isLoading       = true;
  isExportingPDF  = false;
  isDarkTheme     = true;
  isFullscreen    = false;
  isMobile        = window.innerWidth < 768;
  lastUpdate:     Date | null = null;

  avgTemp        = 0;
  avgHumidity    = 0;
  avgWind        = 0;
  avgPressure    = 0;
  avgPrecip      = 0;
  maxGust        = 0;
  stationsWithTemp = 0;
  onlineStations = 0;
  rainyStations  = 0;
  pressureTrend  = '—';

  alerts: Alert[] = [];

  searchQuery  = '';
  filterTempMin: string = '';
  sortBy       = 'name';
  sortDir      = 'asc';

  currentPage = 1;
  pageSize: number = 10;
  totalPages  = 1;

  get pagedStations(): RealtimeStationDTO[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredStations.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const total = this.totalPages;
    const cur   = this.currentPage;
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(1, cur - delta); i <= Math.min(total, cur + delta); i++) {
      range.push(i);
    }
    return range;
  }

  private map:          any;
  private clusterGroup: any;
  private heatLayer:    any;
  mapMode: 'markers' | 'heat' | 'wind' | 'precip' = 'markers';

  readonly tempLegend = [
    { color: '#60a5fa', label: '< 0°C' },
    { color: '#34d399', label: '0–10°C' },
    { color: '#fbbf24', label: '10–20°C' },
    { color: '#f97316', label: '20–30°C' },
    { color: '#ef4444', label: '> 30°C' },
  ];

  private tempChart:     any;
  private humidChart:    any;
  private windChart:     any;
  private historyChart:  any;
  private miniTlChart:   any;
  tempChartType: 'line' | 'bar' = 'line';

  weatherAnim: 'none' | 'rain' | 'snow' | 'wind' | 'storm' = 'none';
  animIntensity = 3;
  private animCanvas: HTMLCanvasElement | null = null;
  private animCtx:    CanvasRenderingContext2D | null = null;
  private animFrame:  number | null = null;
  private particles:  any[] = [];

  timeline24h:  ObservationRealtime[] = [];
  tlIndex       = 0;
  tlPlaying     = false;
  tlSpeed       = 1;
  tlCurrentTime: Date | null = null;
  private tlTimer: any = null;

  private socket: any;

  ngOnInit(): void {
    this.loadData();
    this.connectSocket();
    this.checkTheme();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initMap();
    }, 300);
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.destroyCharts();
    this.socket?.disconnect();
    this.stopWeatherAnim();
    clearInterval(this.tlTimer);
  }

  @HostListener('window:resize')
  onResize(): void {
    this.isMobile = window.innerWidth < 768;
  }

  loadData(): void {
    this.isLoading = true;

    this.realtimeService.getLatestMap().subscribe({
      next: (data) => {
        this.stations  = data ?? [];
        this.lastUpdate = new Date();

        this.computeStats();
        this.applyFilter();
        this.checkAlerts();
        this.loadTimeline();

        this.isLoading = false;
        this.cdr.markForCheck();

        setTimeout(() => {
          this.renderMarkers();
          this.updateHeatmap();
          this.updateAllCharts();
        }, 100);
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private loadTimeline(): void {
    if (!this.selectedStation) return;

    this.realtimeService.getStationHistory(this.selectedStation.stationCode).subscribe(h => {
      this.timeline24h = h ?? [];
      this.tlIndex = this.timeline24h.length - 1;
      this.tlCurrentTime = this.tlIndex >= 0
        ? new Date(this.timeline24h[this.tlIndex].observationTime ?? '')
        : null;
      this.updateMiniTimeline();
    });
  }

  connectSocket(): void {
    import('socket.io-client').then(({ io }) => {
      this.socket = io('http://localhost:3000');

      this.socket.on('station-update', (update: RealtimeStationDTO) => {
        const i = this.stations.findIndex(s => s.stationCode === update.stationCode);
        if (i !== -1) this.stations[i] = update;
        else this.stations.push(update);

        this.lastUpdate = new Date();
        this.computeStats();
        this.applyFilter();
        this.checkAlerts();
        this.renderMarkers();
        this.updateHeatmap();
        this.updateAllCharts();
        this.cdr.markForCheck();
      });
    });
  }

  computeStats(): void {
    const valid  = this.stations.filter(s => s.temp != null);
    const all    = this.stations;
    const N      = all.length || 1;

    this.stationsWithTemp = valid.length;
    this.avgTemp     = valid.length ? valid.reduce((a, b) => a + (b.temp ?? 0), 0) / valid.length : 0;
    this.avgHumidity = all.reduce((a, b) => a + (b.humidity ?? 0), 0) / N;
    this.avgWind     = all.reduce((a, b) => a + (b.windSpeed ?? 0), 0) / N;
    this.maxGust     = Math.max(...all.map(s => s.windGust ?? 0), 0);
    this.avgPressure = all.reduce((a, b) => a + (b.pressure ?? 0), 0) / N;
    this.avgPrecip   = all.reduce((a, b) => a + (b.precipIntensity ?? 0), 0) / N;
    this.rainyStations   = all.filter(s => (s.precipIntensity ?? 0) > 0).length;
    this.onlineStations  = all.filter(s => this.stationStatus(s) === 'online').length;
    this.pressureTrend   = this.avgPressure > 1013 ? '↑ Haute pression' : this.avgPressure < 1000 ? '↓ Basse pression' : '→ Normale';
  }

  checkAlerts(): void {
    const newAlerts: Alert[] = [];

    const maxTemp = Math.max(...this.stations.map(s => s.temp ?? -999));
    const minTemp = Math.min(...this.stations.map(s => s.temp ?? 999));

    if (maxTemp > 35) {
      newAlerts.push({ id: 'heat', level: 'danger', icon: 'whatshot', message: `Chaleur extrême détectée : ${maxTemp.toFixed(1)}°C` });
    }
    if (minTemp < -10) {
      newAlerts.push({ id: 'freeze', level: 'danger', icon: 'ac_unit', message: `Gel sévère détecté : ${minTemp.toFixed(1)}°C` });
    }
    if (this.maxGust > 100) {
      newAlerts.push({ id: 'wind', level: 'warning', icon: 'air', message: `Rafales violentes : ${this.maxGust.toFixed(0)} km/h` });
    }
    if (this.avgPressure < 980) {
      newAlerts.push({ id: 'pressure', level: 'warning', icon: 'compress', message: `Pression très basse : ${this.avgPressure.toFixed(0)} hPa` });
    }

    this.alerts = newAlerts;
  }

  dismissAlert(a: Alert): void {
    this.alerts = this.alerts.filter(x => x.id !== a.id);
  }

  applyFilter(): void {
    const q    = this.searchQuery.toLowerCase();
    const tMin = this.filterTempMin !== '' ? parseFloat(this.filterTempMin) : null;

    let result = this.stations.filter(s => {
      const matchSearch = !q ||
        (s.stationName ?? '').toLowerCase().includes(q) ||
        s.stationCode.toLowerCase().includes(q);
      const matchTemp = tMin === null || (s.temp != null && s.temp >= tMin);
      return matchSearch && matchTemp;
    });

    result = result.sort((a, b) => {
      let va: any, vb: any;
      switch (this.sortBy) {
        case 'temp':     va = a.temp ?? -9999;         vb = b.temp ?? -9999;         break;
        case 'humidity': va = a.humidity ?? 0;          vb = b.humidity ?? 0;          break;
        case 'wind':     va = a.windSpeed ?? 0;         vb = b.windSpeed ?? 0;         break;
        case 'pressure': va = a.pressure ?? 0;          vb = b.pressure ?? 0;          break;
        case 'precip':   va = a.precipIntensity ?? 0;   vb = b.precipIntensity ?? 0;   break;
        default:         va = a.stationName ?? '';      vb = b.stationName ?? '';
      }
      if (va < vb) return this.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return this.sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    this.filteredStations = result;
    this.totalPages = Math.max(1, Math.ceil(result.length / this.pageSize));
    this.currentPage = 1;

    this.renderMarkers();
    this.updateAllCharts();
  }

  setSortBy(col: string): void {
    if (this.sortBy === col) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = col;
      this.sortDir = 'asc';
    }
    this.applyFilter();
  }

  private initMap(): void {
    const el = document.getElementById('realtime-map');
    if (!el || this.map) return;

    this.map = L.map(el).setView([46.5, 2.5], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    this.clusterGroup = L.markerClusterGroup();
    this.map.addLayer(this.clusterGroup);
  }

  private renderMarkers(): void {
    if (!this.map || !this.clusterGroup) return;
    this.clusterGroup.clearLayers();

    const list = this.mapMode === 'markers'
      ? this.pagedStations
      : this.filteredStations;

    list.forEach(s => {
      if (!s.latitude || !s.longitude) return;

      let label = '';
      switch (this.mapMode) {
        case 'markers': label = `${s.temp ?? '--'}°`; break;
        case 'wind':    label = `${s.windSpeed ?? '--'} km/h`; break;
        case 'precip':  label = `${s.precipIntensity ?? '--'} mm`; break;
        default:        label = `${s.temp ?? '--'}°`;
      }

      const icon = L.divIcon({
        className: '',
        html: `<div class="marker" style="background:${this.tempColor(s.temp)}">${label}</div>`
      });

      const marker = L.marker([s.latitude, s.longitude], { icon });
      marker.bindPopup(`
        <b>${s.stationName ?? s.stationCode}</b><br>
        🌡 ${this.fmtTemp(s.temp)} &nbsp; 💧 ${s.humidity ?? '—'}%<br>
        💨 ${s.windSpeed != null ? s.windSpeed.toFixed(1) + ' km/h' : '—'}<br>
        🔵 ${s.pressure != null ? s.pressure.toFixed(0) + ' hPa' : '—'}<br>
        🌧 ${s.precipIntensity != null ? s.precipIntensity.toFixed(1) + ' mm/h' : '—'}
      `);
      marker.on('click', () => this.selectStation(s));
      this.clusterGroup.addLayer(marker);
    });
  }

  updateHeatmap(): void {
    if (!this.map) return;

    if (this.heatLayer) {
      this.map.removeLayer(this.heatLayer);
      this.heatLayer = null;
    }

    if (this.mapMode === 'heat' || this.mapMode === 'precip') {
      const intensityData = this.stations
        .filter(s => s.latitude && s.longitude)
        .map(s => [
          s.latitude,
          s.longitude,
          this.mapMode === 'heat'
            ? (s.temp ?? 0) / 40
            : Math.min((s.precipIntensity ?? 0) / 10, 1)
        ]);

      this.heatLayer = (L as any).heatLayer(intensityData, {
        radius: 25, blur: 15,
        gradient: this.mapMode === 'heat'
          ? { 0.0: 'blue', 0.4: 'cyan', 0.6: 'lime', 0.8: 'yellow', 1.0: 'red' }
          : { 0.0: 'transparent', 0.3: 'cyan', 0.7: 'blue', 1.0: 'darkblue' }
      }).addTo(this.map);
    }
  }

  setMapMode(mode: 'markers' | 'heat' | 'wind' | 'precip'): void {
    this.mapMode = mode;
    this.renderMarkers();
    this.updateHeatmap();
  }

  focusOnMap(s: RealtimeStationDTO): void {
    if (this.map && s.latitude && s.longitude) {
      this.map.setView([s.latitude, s.longitude], 12, { animate: true });
    }
  }

  private destroyCharts(): void {
    [this.tempChart, this.humidChart, this.windChart, this.historyChart, this.miniTlChart]
      .forEach(c => c?.destroy());
  }

  private updateAllCharts(): void {
    import('chart.js/auto').then(({ Chart }) => {
      this.updateTempChart(Chart);
      this.updateHumidChart(Chart);
      this.updateWindChart(Chart);
    });
  }

  private chartDefaults(Chart: any): void {
    Chart.defaults.color = '#5e7a94';
    Chart.defaults.font.family = "'Space Grotesk', sans-serif";
    Chart.defaults.font.size = 11;
  }

  private truncateLabel(name: string): string {
    return name.length > 14 ? name.slice(0, 13) + '…' : name;
  }

  private updateTempChart(Chart: any): void {
    this.chartDefaults(Chart);
    const canvas = document.getElementById('tempChart') as HTMLCanvasElement;
    if (!canvas) return;

    const labels = this.pagedStations.map(s => this.truncateLabel(s.stationName ?? s.stationCode));
    const temps  = this.pagedStations.map(s => s.temp ?? null);
    const colors = temps.map(t => this.tempColor(t));

    if (this.tempChart) this.tempChart.destroy();

    this.tempChart = new Chart(canvas, {
      type: this.tempChartType,
      data: {
        labels,
        datasets: [{
          label: 'Température (°C)',
          data: temps,
          borderColor: '#38bdf8',
          backgroundColor: this.tempChartType === 'bar'
            ? colors.map(c => c + 'cc')
            : 'rgba(56,189,248,.15)',
          borderWidth: 2,
          fill: this.tempChartType === 'line',
          tension: 0.4,
          pointBackgroundColor: colors,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items: any[]) => {
                const idx = items[0].dataIndex;
                return this.pagedStations[idx]?.stationName ?? this.pagedStations[idx]?.stationCode ?? '';
              },
              label: (ctx: any) => ` ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(1) : '—'}°C`
            }
          }
        },
        scales: {
          x: {
            grid: { color: '#1e3a5f' },
            ticks: { maxRotation: 45, minRotation: 30, maxTicksLimit: 12 }
          },
          y: { grid: { color: '#1e3a5f' } }
        }
      }
    });
  }

  private updateHumidChart(Chart: any): void {
    this.chartDefaults(Chart);
    const canvas = document.getElementById('humidChart') as HTMLCanvasElement;
    if (!canvas) return;

    const labels = this.pagedStations.map(s => this.truncateLabel(s.stationName ?? s.stationCode));

    if (this.humidChart) this.humidChart.destroy();

    this.humidChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Humidité (%)',
            data: this.pagedStations.map(s => s.humidity ?? null),
            backgroundColor: 'rgba(129,140,248,.7)',
            borderColor: '#818cf8',
            borderWidth: 1,
            yAxisID: 'y'
          },
          {
            label: 'Précip. (mm/h)',
            data: this.pagedStations.map(s => s.precipIntensity ?? null),
            backgroundColor: 'rgba(56,189,248,.5)',
            borderColor: '#38bdf8',
            borderWidth: 1,
            type: 'line',
            tension: 0.4,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              title: (items: any[]) => {
                const idx = items[0].dataIndex;
                return this.pagedStations[idx]?.stationName ?? this.pagedStations[idx]?.stationCode ?? '';
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: '#1e3a5f' },
            ticks: { maxRotation: 45, minRotation: 30, maxTicksLimit: 12 }
          },
          y:  { grid: { color: '#1e3a5f' }, position: 'left',  title: { display: true, text: '%' } },
          y1: { position: 'right', title: { display: true, text: 'mm/h' }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }

  private updateWindChart(Chart: any): void {
    this.chartDefaults(Chart);
    const canvas = document.getElementById('windChart') as HTMLCanvasElement;
    if (!canvas) return;

    const labels = this.pagedStations.map(s => this.truncateLabel(s.stationName ?? s.stationCode));

    if (this.windChart) this.windChart.destroy();

    this.windChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Vent (km/h)',
            data: this.pagedStations.map(s => s.windSpeed ?? null),
            borderColor: '#34d399',
            backgroundColor: 'rgba(52,211,153,.1)',
            fill: true,
            tension: 0.4,
            yAxisID: 'y'
          },
          {
            label: 'Rafales (km/h)',
            data: this.pagedStations.map(s => s.windGust ?? null),
            borderColor: '#fbbf24',
            borderDash: [5, 5],
            tension: 0.4,
            yAxisID: 'y'
          },
          {
            label: 'Pression (hPa)',
            data: this.pagedStations.map(s => s.pressure ?? null),
            borderColor: '#f97316',
            tension: 0.4,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              title: (items: any[]) => {
                const idx = items[0].dataIndex;
                return this.pagedStations[idx]?.stationName ?? this.pagedStations[idx]?.stationCode ?? '';
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: '#1e3a5f' },
            ticks: { maxRotation: 45, minRotation: 30, maxTicksLimit: 12 }
          },
          y:  { grid: { color: '#1e3a5f' }, position: 'left',  title: { display: true, text: 'km/h' } },
          y1: { position: 'right', title: { display: true, text: 'hPa' }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }

  private updateHistoryChart(): void {
    if (!this.stationHistory.length) return;

    import('chart.js/auto').then(({ Chart }) => {
      const canvas = document.getElementById('historyChart') as HTMLCanvasElement;
      if (!canvas) return;

      this.historyChart?.destroy();

      const labels = this.stationHistory.map(h => this.fmtObservation(h));
      const temps  = this.stationHistory.map(h => h.temp ?? null);

      this.historyChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: `Température — ${this.selectedStation?.stationName ?? this.selectedStation?.stationCode ?? ''}`,
            data: temps,
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56,189,248,.15)',
            fill: true,
            tension: 0.4,
            pointRadius: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: 'top',
              labels: { color: '#5e7a94', font: { size: 11 } }
            }
          },
          scales: {
            x: { grid: { color: '#1e3a5f' }, ticks: { maxTicksLimit: 8 } },
            y: { grid: { color: '#1e3a5f' } }
          }
        }
      });
    });
  }

  private updateMiniTimeline(): void {
    if (!this.timeline24h.length) return;

    import('chart.js/auto').then(({ Chart }) => {
      const canvas = document.getElementById('miniTimelineChart') as HTMLCanvasElement;
      if (!canvas) return;

      this.miniTlChart?.destroy();

      this.miniTlChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels: this.timeline24h.map((_, i) => i),
          datasets: [{
            data: this.timeline24h.map(h => h.temp ?? null),
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56,189,248,.2)',
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: { display: false },
            y: { display: false }
          }
        }
      });
    });
  }

  setTempChartType(t: 'line' | 'bar'): void {
    this.tempChartType = t;
    import('chart.js/auto').then(({ Chart }) => this.updateTempChart(Chart));
  }

  setWeatherAnim(type: 'none' | 'rain' | 'snow' | 'wind' | 'storm'): void {
    this.weatherAnim = type;
    this.stopWeatherAnim();
    if (type !== 'none') {
      setTimeout(() => this.startWeatherAnim(), 50);
    }
  }

  updateAnimIntensity(): void {
    this.stopWeatherAnim();
    if (this.weatherAnim !== 'none') {
      setTimeout(() => this.startWeatherAnim(), 50);
    }
  }

  private startWeatherAnim(): void {
    this.animCanvas = document.getElementById('weatherCanvas') as HTMLCanvasElement;
    if (!this.animCanvas) return;

    const parent = this.animCanvas.parentElement;
    if (parent) {
      this.animCanvas.width  = parent.clientWidth;
      this.animCanvas.height = parent.clientHeight;
    }

    this.animCtx = this.animCanvas.getContext('2d');
    this.particles = [];

    const count = this.animIntensity * 60;
    for (let i = 0; i < count; i++) {
      this.particles.push(this.createParticle());
    }

    this.animLoop();
  }

  private createParticle(): any {
    const W = this.animCanvas!.width;
    const H = this.animCanvas!.height;
    const base = { x: Math.random() * W, y: Math.random() * H };

    switch (this.weatherAnim) {
      case 'rain':
      case 'storm':
        return { ...base, vy: 8 + Math.random() * 6, vx: -1 - Math.random(), len: 15 + Math.random() * 10, alpha: .5 + Math.random() * .4 };
      case 'snow':
        return { ...base, vy: 1 + Math.random() * 2, vx: Math.sin(Math.random() * 10) * .5, r: 2 + Math.random() * 3, phase: Math.random() * Math.PI * 2, alpha: .6 + Math.random() * .4 };
      case 'wind':
        return { ...base, vx: 4 + Math.random() * 6, vy: (Math.random() - .5) * 1.5, len: 30 + Math.random() * 40, alpha: .2 + Math.random() * .3 };
    }
  }

  private animLoop(): void {
    const ctx = this.animCtx;
    const W   = this.animCanvas!.width;
    const H   = this.animCanvas!.height;
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    if (this.weatherAnim === 'storm' && Math.random() < 0.005) {
      ctx.strokeStyle = 'rgba(255,255,200,.9)';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ffffaa';
      ctx.beginPath();
      let lx = Math.random() * W, ly = 0;
      ctx.moveTo(lx, ly);
      while (ly < H) {
        lx += (Math.random() - .5) * 60;
        ly += 30 + Math.random() * 40;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    this.particles.forEach((p, idx) => {
      ctx.globalAlpha = p.alpha;

      switch (this.weatherAnim) {
        case 'rain':
        case 'storm':
          ctx.strokeStyle = '#a0d8ef';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 2, p.y + p.len);
          ctx.stroke();
          p.x += p.vx; p.y += p.vy;
          if (p.y > H || p.x < 0) this.particles[idx] = { ...this.createParticle(), y: -20 };
          break;

        case 'snow':
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          p.phase += 0.03;
          p.x += Math.sin(p.phase) * 0.6 + p.vx;
          p.y += p.vy;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          if (p.y > H) this.particles[idx] = { ...this.createParticle(), y: -10 };
          break;

        case 'wind':
          ctx.strokeStyle = 'rgba(200,220,255,' + p.alpha + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.len, p.y + p.vy * 2);
          ctx.stroke();
          p.x += p.vx; p.y += p.vy;
          p.alpha -= 0.005;
          if (p.x > W || p.alpha <= 0) this.particles[idx] = { ...this.createParticle(), x: -50 };
          break;
      }
    });

    ctx.globalAlpha = 1;
    this.animFrame = requestAnimationFrame(() => this.animLoop());
  }

  private stopWeatherAnim(): void {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    if (this.animCtx && this.animCanvas) {
      this.animCtx.clearRect(0, 0, this.animCanvas.width, this.animCanvas.height);
    }
    this.particles = [];
  }

  timelinePlay(): void {
    if (this.tlPlaying) return;
    this.tlPlaying = true;

    this.tlTimer = setInterval(() => {
      if (this.tlIndex < this.timeline24h.length - 1) {
        this.tlIndex++;
        const obs = this.timeline24h[this.tlIndex];
        this.tlCurrentTime = new Date(obs.observationTime ?? '');
      } else {
        this.timelineStop();
      }
      this.cdr.markForCheck();
    }, 500 / this.tlSpeed);
  }

  timelineStop(): void {
    this.tlPlaying = false;
    clearInterval(this.tlTimer);
  }

  onTimelineSeek(): void {
    const obs = this.timeline24h[this.tlIndex];
    if (obs) this.tlCurrentTime = new Date(obs.observationTime ?? '');
  }

  private drawWindRose(): void {
    const canvas = document.getElementById('windRose') as HTMLCanvasElement;
    if (!canvas || !this.selectedStation?.windDirection) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 160, H = 160;
    const cx = W / 2, cy = H / 2, r = 60;

    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * i / 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dirs = ['N','NE','E','SE','S','SO','O','NO'];
    ctx.fillStyle = '#5e7a94';
    ctx.font = '11px Space Grotesk';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    dirs.forEach((d, i) => {
      const angle = (i * 45 - 90) * Math.PI / 180;
      ctx.fillText(d, cx + (r + 14) * Math.cos(angle), cy + (r + 14) * Math.sin(angle));
    });

    const angle = (this.selectedStation.windDirection - 90) * Math.PI / 180;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.85 * Math.cos(angle), cy + r * 0.85 * Math.sin(angle));
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  prevPage(): void {
    if (this.currentPage > 1) { this.currentPage--; this.onPageChange(); }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) { this.currentPage++; this.onPageChange(); }
  }

  goToPage(p: number): void {
    this.currentPage = p; this.onPageChange();
  }

  private onPageChange(): void {
    this.renderMarkers();
    this.updateAllCharts();
  }

  selectStation(s: RealtimeStationDTO): void {
    this.selectedStation = s;

    this.realtimeService.getStationHistory(s.stationCode).subscribe(h => {
      this.stationHistory = h ?? [];
      this.timeline24h    = h ?? [];
      this.tlIndex        = Math.max(0, this.timeline24h.length - 1);
      this.tlCurrentTime  = this.timeline24h.length
        ? new Date(this.timeline24h[this.tlIndex].observationTime ?? '')
        : null;

      setTimeout(() => {
        this.updateHistoryChart();
        this.drawWindRose();
        this.updateMiniTimeline();
      }, 100);
    });

    this.focusOnMap(s);
  }

  closePanel(): void {
    this.selectedStation = null;
    this.stationHistory  = [];
  }

  exportCSV(): void {
    const headers = ['Code','Nom','Température','Humidité','Vent','Rafales','Direction','Pression','Précipitations'];
    const rows = this.filteredStations.map(s => [
      s.stationCode,
      s.stationName ?? '',
      s.temp ?? '',
      s.humidity ?? '',
      s.windSpeed ?? '',
      s.windGust ?? '',
      s.windDirection ?? '',
      s.pressure ?? '',
      s.precipIntensity ?? ''
    ]);

    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `weatherops_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async exportPDF(): Promise<void> {
    this.isExportingPDF = true;
    this.cdr.markForCheck();

    try {
      const el = document.querySelector('.rt-page') as HTMLElement;
      const canvas = await html2canvas(el, { scale: 1.5, useCORS: true, backgroundColor: '#050d1a' });

      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const W   = pdf.internal.pageSize.getWidth();
      const H   = pdf.internal.pageSize.getHeight();

      pdf.addImage(canvas.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, W, H);
      pdf.save(`WeatherOps_Dashboard_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (e) {
      console.error('PDF export error:', e);
    }

    this.isExportingPDF = false;
    this.cdr.markForCheck();
  }

  toggleTheme(): void {
    this.isDarkTheme = !this.isDarkTheme;
    document.documentElement.classList.toggle('light-theme', !this.isDarkTheme);
  }

  toggleFullscreen(): void {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      this.isFullscreen = true;
    } else {
      document.exitFullscreen();
      this.isFullscreen = false;
    }
  }

  private checkTheme(): void {
    this.isDarkTheme = !document.documentElement.classList.contains('light-theme');
  }

  stationStatus(s: RealtimeStationDTO): string {
    if (!s.observationTime) return 'offline';
    const ageMs = Date.now() - new Date(s.observationTime).getTime();
    if (ageMs < 10 * 60 * 1000) return 'online';
    if (ageMs < 60 * 60 * 1000) return 'warn';
    return 'offline';
  }

  windArrow(dir: number | null): string {
    if (dir == null) return '—';
    const arrows = ['↑','↗','→','↘','↓','↙','←','↖'];
    return arrows[Math.round(dir / 45) % 8];
  }

  windDirLabel(dir: number | null): string {
    if (dir == null) return '—';
    const labels = ['N','NE','E','SE','S','SO','O','NO'];
    return labels[Math.round(dir / 45) % 8];
  }

  fmtTemp(v: any): string {
    if (v == null) return '—';
    return `${parseFloat(v).toFixed(1)}°C`;
  }

  fmtTime(v: any): string {
    return v ? new Date(v).toLocaleString('fr-FR') : '—';
  }

  fmtObservation(h: any): string {
    const ts = h?.observationTime ?? h?.timestamp ?? h?.date ?? h?.createdAt;
    return ts ? new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—';
  }

  tempColor(t: number | null): string {
    if (t == null) return '#5e7a94';
    if (t < 0)  return '#60a5fa';
    if (t < 10) return '#34d399';
    if (t < 20) return '#fbbf24';
    if (t < 30) return '#f97316';
    return '#ef4444';
  }
}