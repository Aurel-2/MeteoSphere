import { SideMenuComponent } from '../side-menu/side-menu.component';
import * as L from 'leaflet';
import 'leaflet.markercluster';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { CitySearchService } from '../../core/services/city-search.service';
import { ObservationMonthlyService } from '../../service/observation-monthly.service';
import { RegionMapService } from '../../service/region-map.service';
import { ObservationDailyAggregatedService } from '../../service/observation-daily-aggregated.service';
import { SunInfo } from '../../models/sun-info.model';
import { catchError, forkJoin, Observable, of, tap } from 'rxjs';


import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  Type,
  ViewChild,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import {
  RegionMapData,
  StationMapData,
} from '../../models/region-map-data.model';

import { MonthlyStats12Months } from '../../models/observation-monthly-stats-12-months.model';
import { ObservationMonthlyAujourdHuiDansLHistoireDTO } from '../../models/observation-monthly-aujourdhui-histoire.model';
import { ObservationMonthlyAvg } from '../../models/observation-monthly-avg.model';
import { ObservationDailyAggregatedDTO } from '../../models/observation-daily-aggregated.dto';
import { DailyTrendsComponent } from '../daily-trends/daily-trends.component';

type Station = StationMapData;
type Region = RegionMapData;

declare global {
  interface Window {
    getWeatherAlertCount?: () => number;
  }
}

interface RegionViewCache {
  historicalSummary: ObservationMonthlyAujourdHuiDansLHistoireDTO | null;
  latestRegionAverage: ObservationMonthlyAvg | null;
  monthlyStats: MonthlyStats12Months[];
  monthComparison: Array<{
    indicateur: string;
    derniers12Mois: string;
    historique: string;
  }>;
  sunInfo: SunInfo | null;
  dailyAggregated: ObservationDailyAggregatedDTO[];
}

import { MonthlyTrends } from '../monthly-trends/monthly-trends';
import { HistoricalChartComponent } from '../historical-chart/historical-chart';
import { HistoricalSummaryComponent } from '../components/historical-summary.component';
import { localizeWeatherDisplayText } from '../../core/utils/localize-weather-display';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MonthlyTrends,
    HistoricalChartComponent,
    HistoricalSummaryComponent,
    SideMenuComponent,
    DailyTrendsComponent
  ],
  templateUrl: './home.html',
  styleUrls: ['./home.scss'],
})

export class Home implements OnInit, AfterViewInit, OnDestroy {
  private readonly temperatureColorStops = [
    { value: -5, color: '#0b3c9d' },
    { value: 0, color: '#2563eb' },
    { value: 5, color: '#7dd3fc' },
    { value: 10, color: '#fde047' },
    { value: 15, color: '#f59e0b' },
    { value: 20, color: '#f97316' },
    { value: 25, color: '#dc2626' }
  ];
  isLoadingMainData = true;
  isRegionSwitching = false;
  historicalSummaryLoading = false;
  historicalSummaryData?: ObservationMonthlyAujourdHuiDansLHistoireDTO;
  latestRegionAverages?: ObservationMonthlyAvg;
  allRegionAverages: Record<string, ObservationMonthlyAvg> = {};
  geoHeatmapsComponent: Type<unknown> | null = null;
  private readonly domTomTerritories = ['Guadeloupe', 'Martinique', 'Guyane', 'Mayotte', 'La Réunion'];
  private hasInitializedSelection = false;
  private readonly regionViewCache = new Map<string, RegionViewCache>();
  private readonly avgByRegionNameCache = new Map<string, ObservationMonthlyAvg | null>();
  private historicalSummaryRequestId = 0;




  scrollToMonthlyTrendsSection() {
    this.scrollToSection('#monthly-trends-section');
  }

  scrollToDailyTrendsSection() {
    this.scrollToSection('#daily-trends-section');
  }

  get currentCardThemeStyle(): Record<string, string> {
    const temperature = this.parseTemperatureValue(this.current?.temp ?? '');
    const accent = temperature === null ? '#7dd3fc' : this.getTemperatureColor(temperature);
    const accentRgb = this.hexToRgb(accent);
    const isDarkTheme = document.body.classList.contains('theme-dark');

    if (isDarkTheme) {
      return {
        '--current-card-bg-start': `linear-gradient(135deg, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.18), rgba(15, 23, 42, 0.96) 42%, rgba(30, 41, 59, 0.96) 100%)`,
        '--current-card-bg-end': `linear-gradient(135deg, rgba(15, 23, 42, 0.84), rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08))`,
        '--current-card-border': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34)`,
        '--current-card-halo': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.22)`,
        '--current-card-highlight-bg': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.1)`,
        '--current-card-highlight-border': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.2)`
      };
    }

    const coolShade = temperature !== null && temperature <= 5 ? '#e0f2fe' : '#fff7ed';
    const warmShade = temperature !== null && temperature >= 15 ? '#ffedd5' : '#eff6ff';

    return {
      '--current-card-bg-start': `linear-gradient(135deg, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.18), rgba(255, 255, 255, 0.96) 48%, ${coolShade} 100%)`,
      '--current-card-bg-end': `linear-gradient(135deg, rgba(255, 255, 255, 0.88), ${warmShade})`,
      '--current-card-border': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.28)`,
      '--current-card-halo': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.28)`,
      '--current-card-highlight-bg': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.08)`,
      '--current-card-highlight-border': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.18)`
    };
  }


  scrollToHourlySection() {
    this.scrollToSection('#hourly-section');
  }

 scrollToCurrentSection() {
  this.scrollToSection('#current-section');
}


 
  scrollToTop() {
    const container = document.querySelector('.home-container');
    if (container && container.scrollTop > 0) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }





  // Rafraîchir la page
  refreshPage() {
    window.location.reload();
  }
  // Pour le scroll vers la carte
  scrollToMapSection() {
    this.scrollToSection('#map-section');
  }

  // Scroll précis vers la section Détails météo
  scrollToDetailsSection() {
    this.scrollToSection('#details-meteo');
  }

  // Pour le scroll vers la section Recommandations météo
  scrollToAlertsSection() {
    this.scrollToSection('#alerts');
  }

  private scrollToSection(selector: string, extraOffset = 20) {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'nearest' });

    if (extraOffset > 0) {
      window.setTimeout(() => {
        window.scrollBy({ top: -extraOffset, behavior: 'smooth' });
      }, 120);
    }
  }
            // Méthodes pour zoomer et dézoomer la carte
            zoomIn(): void {
              if (this.map) {
                this.map.zoomIn();
              }
            }
            zoomOut(): void {
              if (this.map) {
                this.map.zoomOut();
              }
            }

            // Pour le survol des résultats de recherche
            hoveredStation: Station | null = null;

            // Modèle pour la recherche de station
            stationSearch: string = '';

            // Liste filtrée des stations selon la recherche
            filteredStations: Station[] = [];

            // Méthode appelée lors de la saisie ou de la réinitialisation
            onStationSearch(): void {
              const search = this.stationSearch.trim().toLowerCase();
              if (!search) {
                this.filteredStations = [];
                return;
              }
              this.filteredStations = this.selectedRegionStations.filter(station =>
                station.name.toLowerCase().includes(search) ||
                station.code?.toLowerCase().includes(search)
              );
            }

            // Méthode pour centrer la carte sur une station
            focusOnStation(station: Station): void {
              if (station.lat && station.lng && this.map) {
                this.map.setView([station.lat, station.lng], 13, { animate: true });
                if (this.isStationUnavailable(station)) {
                  L.popup({ offset: [0, -10], closeButton: true })
                    .setLatLng([station.lat, station.lng])
                    .setContent(this.buildUnavailableStationPopup(station))
                    .openOn(this.map);
                }
              }
              this.hoveredStation = null;
              this.stationSearch = '';
              this.filteredStations = [];
            }

            isStationUnavailable(station: Station): boolean {
              return station.status === 'Fermé' || station.current?.temp === 'N/A';
            }

            getStationSearchStatus(station: Station): string {
              return this.isStationUnavailable(station) ? 'Station fermée' : 'Station active';
            }

            private parseTemperatureValue(value: string): number | null {
              const numeric = Number(String(value).replace(',', '.').replace(/[^\d.-]/g, ''));
              return Number.isFinite(numeric) ? numeric : null;
            }

            private getTemperatureColor(value: number): string {
              if (value <= this.temperatureColorStops[0].value) {
                return this.temperatureColorStops[0].color;
              }

              if (value >= this.temperatureColorStops[this.temperatureColorStops.length - 1].value) {
                return this.temperatureColorStops[this.temperatureColorStops.length - 1].color;
              }

              for (let index = 0; index < this.temperatureColorStops.length - 1; index += 1) {
                const start = this.temperatureColorStops[index];
                const end = this.temperatureColorStops[index + 1];
                if (value >= start.value && value <= end.value) {
                  const ratio = (value - start.value) / Math.max(end.value - start.value, 1);
                  return this.interpolateHexColor(start.color, end.color, ratio);
                }
              }

              return this.temperatureColorStops[this.temperatureColorStops.length - 1].color;
            }

            private interpolateHexColor(startHex: string, endHex: string, ratio: number): string {
              const start = this.hexToRgb(startHex);
              const end = this.hexToRgb(endHex);
              const red = Math.round(start.r + (end.r - start.r) * ratio);
              const green = Math.round(start.g + (end.g - start.g) * ratio);
              const blue = Math.round(start.b + (end.b - start.b) * ratio);
              return `rgb(${red}, ${green}, ${blue})`;
            }

            private hexToRgb(color: string): { r: number; g: number; b: number } {
              if (color.startsWith('rgb(')) {
                const [r, g, b] = color
                  .replace('rgb(', '')
                  .replace(')', '')
                  .split(',')
                  .map((channel) => Number(channel.trim()));
                return { r, g, b };
              }

              const normalized = color.replace('#', '');
              const safeHex = normalized.length === 3
                ? normalized.split('').map((char) => `${char}${char}`).join('')
                : normalized;

              return {
                r: parseInt(safeHex.slice(0, 2), 16),
                g: parseInt(safeHex.slice(2, 4), 16),
                b: parseInt(safeHex.slice(4, 6), 16)
              };
            }
          /**
           * Getters dynamiques pour le mois et l'année du camembert météo
           */
          get camembertMonth(): string {
            const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
            let date = new Date();
            if (this.current && this.current.updatedAt) {
              // Attend un format 'YYYY-MM-DD' ou 'YYYY-MM-DDTHH:mm:ss'
              const dateStr = this.current.updatedAt.split('T')[0];
              const [year, month, day] = dateStr.split('-').map(Number);
              if (month) date = new Date(year, month - 1, day);
            }
            return mois[date.getMonth()];
          }
          get camembertYear(): number {
            let date = new Date();
            if (this.current && this.current.updatedAt) {
              const dateStr = this.current.updatedAt.split('T')[0];
              const [year, month, day] = dateStr.split('-').map(Number);
              if (year) date = new Date(year, month - 1, day);
            }
            return date.getFullYear();
          }
        /**
         * Indicateurs dynamiques pour le résumé météo (tableau)
         */
        tempIndicators: Array<{
          icon: string;
          color: string;
          label: string;
          last12: string;
          allYears: string;
        }> = [];
      /**
       * Affiche le détail par jour (à personnaliser selon la navigation ou le composant cible)
       */
      onVoirDetailJour() {
        this.router.navigate(['/detail-jour']);
      }

      onComparerAnneePrecedente() {
        this.router.navigate(['/compare-annee']);
      }
    /**
     * Retourne uniquement le nombre de jours ensoleillés (arrondi à l'entier)
     */
    getSunshineDaysOnly(minutes: number): number {
      return Math.floor(minutes / 1440);
    }
  getAlertRecommendationIcon(alert: { temp?: number; rain?: number; wind?: number; level: string }): string {
    if ((alert.wind ?? 0) >= 70) {
      return 'air';
    }
    if ((alert.rain ?? 0) >= 10) {
      return 'umbrella';
    }
    if ((alert.temp ?? 0) >= 30) {
      return 'water_drop';
    }
    if ((alert.temp ?? 0) <= 8) {
      return 'ac_unit';
    }
    if (alert.level === 'warning' || alert.level === 'danger') {
      return 'health_and_safety';
    }
    return 'check_circle';
  }

  getAlertRecommendationText(alert: { temp?: number; rain?: number; wind?: number; level: string }): string {
    if ((alert.wind ?? 0) >= 70) {
      return 'Limitez les déplacements exposés';
    }
    if ((alert.rain ?? 0) >= 10) {
      return 'Prévoyez un parapluie et un trajet abrité';
    }
    if ((alert.temp ?? 0) >= 30) {
      return 'Hydratez-vous et privilégiez l’ombre';
    }
    if ((alert.temp ?? 0) <= 8) {
      return 'Gardez une couche chaude à portée';
    }
    if (alert.level === 'warning' || alert.level === 'danger') {
      return 'Adaptez vos déplacements aux conditions';
    }
    return 'Conditions globalement favorables';
  }

  private buildRegionalRecommendations(data: ObservationMonthlyAvg): Array<{
    id: number;
    level: string;
    title: string;
    description: string;
    details: string;
    temp?: number;
    rain?: number;
    wind?: number;
    sunshine?: number;
    sunnyDays?: number;
  }> {
    const recommendations: Array<{
      id: number;
      level: string;
      title: string;
      description: string;
      details: string;
      temp?: number;
      rain?: number;
      wind?: number;
      sunshine?: number;
      sunnyDays?: number;
    }> = [];

    const avgTemp = Number(data.avgTempMean ?? 0);
    const rainDays = Number(data.avgDaysRain ?? 0);
    const windMax = Number(data.avgWindMaxForce ?? 0);
    const sunshineHours = Number(data.avgSunshineHours ?? 0);
    const sunnyDays = Number(this.weatherPresentation.sunnyDays ?? 0);

    if (avgTemp >= 28) {
      recommendations.push({
        id: 1,
        level: 'warning',
        title: 'Ambiance très chaude',
        description: `Température moyenne proche de ${Math.round(avgTemp)}°C dans la région.`,
        details: 'Privilégiez les sorties tôt le matin, gardez de l’eau avec vous et recherchez des espaces ombragés en journée.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    } else if (avgTemp <= 8) {
      recommendations.push({
        id: 2,
        level: 'info',
        title: 'Fraîcheur persistante',
        description: `La région reste fraîche avec environ ${Math.round(avgTemp)}°C en moyenne.`,
        details: 'Préparez une couche chaude pour les matinées et privilégiez les activités extérieures sur les heures les plus douces.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    }

    if (rainDays >= 18) {
      recommendations.push({
        id: 3,
        level: 'warning',
        title: 'Mois souvent pluvieux',
        description: `${Math.round(rainDays)} jours de pluie en moyenne sur la période observée.`,
        details: 'Gardez un parapluie ou un coupe-vent à portée de main et anticipez davantage de temps de trajet.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    }

    if (windMax >= 65) {
      recommendations.push({
        id: 4,
        level: 'danger',
        title: 'Vent marqué',
        description: `Des pointes proches de ${Math.round(windMax)} km/h peuvent accompagner les déplacements.`,
        details: 'Évitez les zones très exposées, sécurisez les objets légers et adaptez les trajets à pied ou à vélo.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    }

    if (sunshineHours >= 190 || sunnyDays >= 16) {
      recommendations.push({
        id: 5,
        level: 'info',
        title: 'Période lumineuse',
        description: `La région profite d’un bon niveau d’ensoleillement avec ${Math.round(sunshineHours)} h de soleil et ${Math.round(sunnyDays)} jours lumineux.`,
        details: 'C’est une bonne période pour les sorties extérieures, en gardant lunettes, crème solaire et eau selon la chaleur.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    }

    if (!recommendations.length) {
      recommendations.push({
        id: 6,
        level: 'info',
        title: 'Conditions équilibrées',
        description: 'La région présente un profil météo assez modéré pour cette période.',
        details: 'Préparez une tenue légère adaptable et consultez le détail journalier pour affiner vos sorties selon les variations locales.',
        temp: avgTemp,
        rain: rainDays,
        wind: windMax,
        sunshine: sunshineHours,
        sunnyDays
      });
    }

    return recommendations.slice(0, 3);
  }

  /**
   * Génère un arc SVG pour le donut météo
   * @param start Index de départ (jours)
   * @param end Index de fin (jours)
   * @param total Total de jours (sunny + rainy)
   * @param radius Rayon du donut
   * @param cx Centre X
   * @param cy Centre Y
   */


  getDonutArc(start: number, end: number, total: number, radius: number, cx: number, cy: number): string {
    if (total === 0 || end <= start) return '';
    // Cas spécial : arc complet (cercle) SVG (deux arcs)
    if (start === 0 && end === total) {
      const angleStart = -Math.PI / 2;
      const angleMid = Math.PI / 2;
      const angleEnd = 3 * Math.PI / 2;
      const x1 = cx + radius * Math.cos(angleStart);
      const y1 = cy + radius * Math.sin(angleStart);
      const x2 = cx + radius * Math.cos(angleMid);
      const y2 = cy + radius * Math.sin(angleMid);
      const x3 = cx + radius * Math.cos(angleEnd);
      const y3 = cy + radius * Math.sin(angleEnd);
      // Trace deux arcs semi-circulaires pour former un cercle
      return `M ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${x2} ${y2} A ${radius} ${radius} 0 1 1 ${x1} ${y1}`;
    }
    const angleStart = (start / total) * 2 * Math.PI - Math.PI / 2;
    const angleEnd = (end / total) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + radius * Math.cos(angleStart);
    const y1 = cy + radius * Math.sin(angleStart);
    const x2 = cx + radius * Math.cos(angleEnd);
    const y2 = cy + radius * Math.sin(angleEnd);
    const largeArcFlag = end - start > total / 2 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
  }

  activeDonutSegmentKey: string | null = null;

  get donutSegments(): {
    key: string;
    label: string;
    days: number;
    pctLabel: string;
    fill: string;
    path: string;
    tooltipX: number;
    tooltipY: number;
  }[] {
    const wp = this.weatherPresentation;
    const total = this.selectedMonthDays;
    if (!total || total <= 0) return [];
    const tooltipR = 38 + 14 / 2 + 18;
    const cx = 45;
    const cy = 45;
    const segments: { key: string; label: string; start: number; end: number; days: number; fill: string }[] = [
      { key: 'sunny', label: 'Ensoleillés', start: 0, end: wp.sunnyDays, days: wp.sunnyDays, fill: '#ff9800' },
      { key: 'rainy', label: 'Pluie', start: wp.sunnyDays, end: wp.sunnyDays + wp.rainyDays, days: wp.rainyDays, fill: '#2196f3' },
      {
        key: 'remaining',
        label: 'Restants',
        start: wp.sunnyDays + wp.rainyDays,
        end: wp.sunnyDays + wp.rainyDays + wp.variableDays,
        days: wp.variableDays,
        fill: '#d32f2f'
      }
    ];
    const out: {
      key: string;
      label: string;
      days: number;
      pctLabel: string;
      fill: string;
      path: string;
      tooltipX: number;
      tooltipY: number;
    }[] = [];
    for (const seg of segments) {
      if (seg.end <= seg.start || seg.days <= 0) continue;
      const mid = (seg.start + seg.end) / 2;
      const angle = (mid / total) * 2 * Math.PI - Math.PI / 2;
      const pct = Math.round((seg.days / total) * 100);
      out.push({
        key: seg.key,
        label: seg.label,
        days: seg.days,
        pctLabel: `${pct}%`,
        fill: seg.fill,
        path: this.getDonutArc(seg.start, seg.end, total, 38, cx, cy),
        tooltipX: cx + tooltipR * Math.cos(angle),
        tooltipY: cy + tooltipR * Math.sin(angle)
      });
    }
    return out;
  }

  setActiveDonutSegment(key: string | null): void {
    this.activeDonutSegmentKey = key;
  }

  toggleDonutSegment(key: string): void {
    this.activeDonutSegmentKey = this.activeDonutSegmentKey === key ? null : key;
  }

  get weatherVariableDaysQualifier(): string {
    return 'restants';
  }

  // Calcul dynamique du nombre de jours du mois sélectionné
  get selectedMonthDays(): number {
    if (this.weatherPresentation.totalDays > 0) {
      return this.weatherPresentation.totalDays;
    }

    // Récupère la date de mise à jour (ex: '2026-03-01')
    let dateStr = this.current.updatedAt?.split('T')[0] ?? '';
    let [year, month] = dateStr.split('-').map(Number);
    if (!year || !month) {
      // Par défaut, retourne 31
      return 31;
    }
    // Calcul du nombre de jours pour le mois/année
    return new Date(year, month, 0).getDate();
  }



  /**
   * Convertit un nombre de minutes d'ensoleillement en format "X jours (Y min)" (arrondi à l'entier)
   */
  getSunshineDays(minutes: number): string {
    if (minutes == null || isNaN(minutes)) return '';
    const days = Math.floor(minutes / 1440);
    return `${days} jours (${minutes} min)`;
  }




  weatherPresentation: {
    sunnyDays: number;
    rainyDays: number;
    rainyMinutes: number;
    highAvg: number;
    lowAvg: number;
    sunshine: number;
    variableDays: number;
    totalDays: number;
  } = {
    sunnyDays: 0,
    rainyDays: 0,
    rainyMinutes: 0,
    highAvg: 0,
    lowAvg: 0,
    sunshine: 0,
    variableDays: 0,
    totalDays: 0
  };

  weatherDailyBreakdown: Array<{
    label: string;
    count: number;
    color: string;
  }> = [];



  constructor(
    private observationMonthlyService: ObservationMonthlyService,
    private observationDailyAggregatedService: ObservationDailyAggregatedService,
    private regionMapService: RegionMapService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  goToSanteSecurite() {
    this.router.navigate(['/sante-securite']);
  }

      // Résumé météo et records pour le tableau
     summary = {
        hotMonthLast12: 'juin',
        hotMonthAllYears: 'juillet',
        coldMonthLast12: 'janvier',
        coldMonthAllYears: 'janvier',
        humidMonthLast12: 'décembre',
        humidMonthAllYears: 'décembre',
        windyMonthLast12: 'octobre',
        windyMonthAllYears: 'février',
        maxTemp: '37' as string | number | null,
        avgTemp: 17 as number | string | null,
        minTemp: '-2' as string | number | null,
        maxLowTemp: 22 as number | string | null,
        avgLowTemp: 8 as number | string | null,
        minLowTemp: '-8' as string | number | null,
        maxPrecip: '103.38' as string | number | null,
        avgPrecip: 7.85 as number | string | null,
        minPrecip: 0 as number | string | null,
        maxWind: '26.3' as string | number | null,
        avgWind: 10.03 as number | string | null,
        minWind: 3 as number | string | null
      };
      private readonly defaultSummary = { ...this.summary };
        // Ajout : met à jour le résumé quotidien avec les stats dynamiques du backend
        private loadMonthlyStats12Months(regionName: string) {
          this.observationMonthlyService.getMonthlyStats12Months(regionName)
            .subscribe((statsArr: MonthlyStats12Months[]) => this.applyMonthlyStats(statsArr));
        }

        private applyMonthlyStats(statsArr: MonthlyStats12Months[]): void {
          this.summary = { ...this.defaultSummary };
          const tempHigh = statsArr.find(s => s.indicateur === 'Haute température (°C)');
          const tempLow = statsArr.find(s => s.indicateur === 'Basse température (°C)');
          const precip = statsArr.find(s => s.indicateur === 'Précipitations (mm)');
          const wind = statsArr.find(s => s.indicateur === 'Vent (km/h)');

          this.summary.maxTemp = tempHigh?.max != null ? localizeWeatherDisplayText(String(tempHigh.max)) : null;
          this.summary.avgTemp = tempHigh?.moyenne ?? null;
          this.summary.minTemp = tempHigh?.min != null ? localizeWeatherDisplayText(String(tempHigh.min)) : null;

          this.summary.maxLowTemp = tempLow?.max != null ? localizeWeatherDisplayText(String(tempLow.max)) : null;
          this.summary.avgLowTemp = tempLow?.moyenne ?? null;
          this.summary.minLowTemp = tempLow?.min != null ? localizeWeatherDisplayText(String(tempLow.min)) : null;

          this.summary.maxPrecip = precip?.max != null ? localizeWeatherDisplayText(String(precip.max)) : null;
          this.summary.avgPrecip = precip?.moyenne ?? null;
          this.summary.minPrecip = precip?.min != null ? localizeWeatherDisplayText(String(precip.min)) : null;

          this.summary.maxWind = wind?.max != null ? localizeWeatherDisplayText(String(wind.max)) : null;
          this.summary.avgWind = wind?.moyenne ?? null;
          this.summary.minWind = wind?.min != null ? localizeWeatherDisplayText(String(wind.min)) : null;
        }

        private applyMonthComparison(data: Array<{ indicateur: string; derniers12Mois: string; historique: string }>): void {
          this.tempIndicators = data.map(item => {
            let icon = '';
            let color = '';
            switch (item.indicateur) {
              case 'Mois le plus chaud':
                icon = 'whatshot';
                color = '#e53935';
                break;
              case 'Mois le plus froid':
                icon = 'ac_unit';
                color = '#2196f3';
                break;
              case 'Mois le plus humide':
                icon = 'water_drop';
                color = '#03a9f4';
                break;
              case 'Mois le plus venteux':
                icon = 'air';
                color = '#607d8b';
                break;
              default:
                icon = 'info';
                color = '#666';
            }
            return {
              icon,
              color,
              label: item.indicateur,
              last12: localizeWeatherDisplayText(item.derniers12Mois),
              allYears: localizeWeatherDisplayText(item.historique)
            };
          });
        }
    /**
     * Retourne la date du jour formatée style 'mer. 25 févr.'
     */
    get formattedSunDate(): string {
      const jours = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
      const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
      const referenceDate = this.sunReferenceDate ? new Date(`${this.sunReferenceDate}T12:00:00`) : new Date();
      const jour = jours[referenceDate.getDay()];
      const date = referenceDate.getDate();
      const moisNom = mois[referenceDate.getMonth()];
      return `${jour} ${date} ${moisNom}`;
    }

    /**
     * Retourne l'heure courante formatée HH:mm
     */
    get formattedSunTime(): string {
      return this.sunTimes.now !== '—' ? this.sunTimes.now : this.getCurrentTimeString();
    }

    get formattedSunriseMain(): string {
      return this.formatSunLabelTime(this.sunTimes.sunrise).main;
    }

    get formattedSunriseSuffix(): string {
      return this.formatSunLabelTime(this.sunTimes.sunrise).suffix;
    }

    get formattedSunsetMain(): string {
      return this.formatSunLabelTime(this.sunTimes.sunset).main;
    }

    get formattedSunsetSuffix(): string {
      return this.formatSunLabelTime(this.sunTimes.sunset).suffix;
    }
    // Getters pour éviter les erreurs de nullité dans le template Angular
    get hasTempComparison(): boolean {
      return this.regionalTemp !== null && this.nationalTemp !== null;
    }

    get hasPhenomComparison(): boolean {
      return this.phenomValue !== null && this.phenomNat !== null;
    }

    get safeRegionalTemp(): number {
      return this.regionalTemp ?? 0;
    }

    get safeNationalTemp(): number {
      return this.nationalTemp ?? 0;
    }

    get safePhenomValue(): number {
      return this.phenomValue ?? 0;
    }

    /**
     * Calcule la position du soleil et les segments d'arc pour l'affichage SVG dynamique
     */
    get solarArc() {
      // Paramètres de l'arc SVG
      const x0 = 20, y0 = 90, x1 = 200, y1 = 90, cx = 110, cy = 10;
      // Heures au format "HH:mm"
      const parse = (h: string) => {
        if (!h || typeof h !== 'string' || !/^\d{2}:\d{2}$/.test(h)) return NaN;
        const [hh, mm] = h.split(':').map(Number);
        if (isNaN(hh) || isNaN(mm)) return NaN;
        return hh + mm / 60;
      };
      const sunrise = parse(this.sunTimes.sunrise);
      const sunset = parse(this.sunTimes.sunset);
      let now = parse(this.sunTimes.now);
      // Si une des valeurs est NaN, on retourne un arc vide pour éviter les erreurs SVG
      if ([sunrise, sunset, now].some(v => isNaN(v)) || sunrise === sunset) {
        return {
          cx: 110,
          cy: 90,
          arcBefore: '',
          arcAfter: '',
          t: 0
        };
      }
      if (now < sunrise) now = sunrise;
      if (now > sunset) now = sunset;
      // Progression (0 = lever, 1 = coucher)
      const t = (now - sunrise) / (sunset - sunrise);
      // Calcul position sur la courbe quadratique
      const quad = (t: number, p0: number, p1: number, p2: number) =>
        (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
      // Génère le path SVG pour la portion [0, t] (lever → soleil)
      function getPartialArcPath(tEnd: number) {
        const steps = 40;
        let d = '';
        for (let i = 0; i <= steps; i++) {
          const t = (tEnd * i) / steps;
          const x = quad(t, x0, cx, x1);
          const y = quad(t, y0, cy, y1);
          d += (i === 0 ? 'M ' : 'L ') + x + ' ' + y + ' ';
        }
        return d.trim();
      }
      // Génère le path SVG pour la portion [t, 1] (soleil → coucher)
      function getPartialArcPathAfter(tStart: number) {
        const steps = 40;
        let d = '';
        for (let i = 0; i <= steps; i++) {
          const t = tStart + ((1 - tStart) * i) / steps;
          const x = quad(t, x0, cx, x1);
          const y = quad(t, y0, cy, y1);
          d += (i === 0 ? 'M ' : 'L ') + x + ' ' + y + ' ';
        }
        return d.trim();
      }
      return {
        cx: quad(t, x0, cx, x1),
        cy: quad(t, y0, cy, y1),
        arcBefore: getPartialArcPath(t),
        arcAfter: getPartialArcPathAfter(t),
        t
      };
    }

    get safePhenomNat(): number {
      return this.phenomNat ?? 0;
    }

    get phenomTitleIcon(): string {
      return this.phenomType === 'canicule' ? 'local_fire_department' : 'ac_unit';
    }

    get phenomSummaryText(): string {
      if (this.phenomType === 'gel') {
        return `${this.safePhenomValue} jour${this.safePhenomValue > 1 ? 's' : ''} de gel`;
      }

      if (this.phenomType === 'canicule') {
        return `${this.safePhenomValue} jour${this.safePhenomValue > 1 ? 's' : ''} de canicule`;
      }

      return 'Aucun phénomène marquant';
    }

    get phenomComparisonText(): string {
      if (!this.hasPhenomComparison || this.phenomDiff === null) {
        return '';
      }

      if (this.phenomDiff === 0) {
        return 'Comme la moyenne';
      }

      const absDiff = Math.abs(this.phenomDiff);
      const dayLabel = `${absDiff} jour${absDiff > 1 ? 's' : ''}`;

      if (this.phenomDiff > 0) {
        return `${dayLabel} de plus que la moyenne`;
      }

      return `${dayLabel} de moins que la moyenne`;
    }
  // Stocke les moyennes nationales calculées dynamiquement
  nationalAverages: {
    tempMean: number | null,
    daysFrost: number | null,
    daysCanicule: number | null
  } = { tempMean: null, daysFrost: null, daysCanicule: null };

  // Pour le bloc comparatif compact
  regionalTemp: number | null = null;
  nationalTemp: number | null = null;
  tempDiff: number | null = null;
  tempDiffDirection: 'up' | 'down' | 'equal' | null = null;

  // Pour le bloc phénomène compact
  phenomType: 'gel' | 'canicule' | null = null;
  phenomValue: number | null = null;
  phenomNat: number | null = null;
  phenomDiff: number | null = null;
  phenomDiffDirection: 'up' | 'down' | 'equal' | null = null;

  /**
   * Retourne la date de mise à jour formatée (ex: '1 février 2026')
   */
  get formattedUpdateDate(): string {
    if (!this.current.updatedAt) return '';
    // Attend un format 'YYYY-MM-DD' ou 'YYYY-MM-DDTHH:mm:ss'
    const dateStr = this.current.updatedAt.split('T')[0];
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return this.current.updatedAt;
    const mois = [
      '', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
      'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'
    ];
    return `${day} ${mois[month]} ${year}`;
  }


  // ================= CURRENT WEATHER =================
  /**
   * Données météo courantes pour la région sélectionnée
   * Sera mise à jour dynamiquement via l'API
   */
  current = {
    updatedAt: '',
    icon: '',
    condition: '',
    feelsLike: '',
    temp: '',
    high: '',
    low: '',
  };

  /**
   * Données highlights météo pour la région sélectionnée
   * Sera mise à jour dynamiquement via l'API
   */
  highlights: Array<{ icon: string; value: string; label: string }> = [];

// ================= HOURLY =================
hourly = [] as Array<{
  time: string;
  icon: string;
  temp: string;
}>;

// ================= ALERTS =================
alerts = [] as Array<{
  id: number;
  level: string;
  title: string;
  description: string;
  details: string;
  read?: boolean;
  temp?: number;
  rain?: number;
  wind?: number;
    sunshine?: number;
    sunnyDays?: number;
}>;

expandedAlertId: number | null = null;

toggleAlert(id: number) {
  this.expandedAlertId = this.expandedAlertId === id ? null : id;
  // Marque l'alerte comme lue si on l'ouvre
  if (this.expandedAlertId !== null) {
    const alert = this.alerts.find(a => a.id === id);
    if (alert && !alert.read) {
      alert.read = true;
      // Met à jour le compteur global et notifie le header
      window.getWeatherAlertCount = () => this.alerts.filter(a => !a.read).length;
      window.dispatchEvent(new Event('weather-alerts-updated'));
    }
  }
}

// ================= AIR QUALITY =================
airQuality = {
  index: '38',
  label: 'Bon',
  description: 'Air de bonne qualité, aucune gêne particulière.',
};


// ================= SUN TIMES =================
  sunReferenceDate: string | null = null;
  sunTimes = {
    sunrise: '—',
    sunset: '—',
    daylight: '—',
    now: this.getCurrentTimeString(),
  };
  private nowInterval: any;

/**
 * Retourne l'heure actuelle au format HH:mm
 */
private getCurrentTimeString(): string {
  const now = new Date();
  return now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// ================= NEARBY REGIONS =================
nearbyCities: Array<{
  name: string;
  temp: string;
  tempMax?: string;
  tempMin?: string;
  feelsLike?: string;
  icon?: string;
  condition?: string;
  climateLabel?: string;
}> = [];
  /**
   * Met à jour les infos solaires et les régions proches pour la région sélectionnée
   */
  private updateSunInfo(regionName: string) {
    this.observationMonthlyService.getLatestSunInfoByRegion(regionName).subscribe({
      next: (data: SunInfo) => {
        this.applySunInfo(data);
      },
      error: () => {
        this.resetSunInfo();
        this.cdr.markForCheck();
      }
    });
  }

  private applySunInfo(data: SunInfo, onComplete?: () => void): void {
    let sunrise = data.sunrise;
    let sunset = data.sunset;
    const [h1, m1] = sunrise.split(':').map(Number);
    const [h2, m2] = sunset.split(':').map(Number);
    let start = h1 * 60 + m1;
    let end = h2 * 60 + m2;
    if (start > end) {
      [sunrise, sunset] = [sunset, sunrise];
      [start, end] = [end, start];
    }

    this.sunTimes.sunrise = sunrise;
    this.sunTimes.sunset = sunset;
    this.sunTimes.daylight = this.computeDaylight(sunrise, sunset);
  this.sunTimes.now = data.currentLocalTime || this.getCurrentTimeString();
  this.sunReferenceDate = data.lastObservationDate || null;

    if (!data.nearbyRegions.length) {
      this.nearbyCities = [];
      this.cdr.markForCheck();
      onComplete?.();
      return;
    }

    forkJoin(
      data.nearbyRegions.map((region) =>
        this.getLatestAverageCached(region.name).pipe(
          catchError(() => of(null))
        )
      )
    ).subscribe((averages) => {
      this.nearbyCities = data.nearbyRegions.map((region, index) => {
        const avg = averages[index];
        let icon = '🌡️';
        if (region.temp !== null && region.temp !== undefined) {
          if (region.temp >= 30) icon = '🔥';
          else if (region.temp >= 20) icon = '☀️';
          else if (region.temp >= 10) icon = '🌤️';
          else if (region.temp >= 0) icon = '🌥️';
          else icon = '❄️';
        }

        const climateLabel = avg
          ? this.describeRegionalCondition(avg).label
          : 'Temps calme';

        return {
          name: region.name,
          temp: region.temp !== null && region.temp !== undefined ? `${Math.round(region.temp)}°` : 'N/A',
          tempMax: avg && typeof avg.avgTempMaxMean === 'number' ? `${Math.round(avg.avgTempMaxMean)}°` : 'N/A',
          tempMin: avg && typeof avg.avgTempMinMean === 'number' ? `${Math.round(avg.avgTempMinMean)}°` : 'N/A',
          feelsLike: avg && typeof avg.avgTempMean === 'number' ? `${Math.round(avg.avgTempMean)}°` : 'N/A',
          icon,
          climateLabel
        };
      });

      this.cdr.markForCheck();
      onComplete?.();
    });
  }

  private resetSunInfo(): void {
    this.sunReferenceDate = null;
    this.sunTimes = { sunrise: '—', sunset: '—', daylight: '—', now: this.getCurrentTimeString() };
    this.nearbyCities = [];
  }

  private getLatestAverageCached(regionName: string): Observable<ObservationMonthlyAvg | null> {
    const cacheKey = this.getRegionCacheKey(regionName);
    if (this.avgByRegionNameCache.has(cacheKey)) {
      return of(this.avgByRegionNameCache.get(cacheKey) ?? null);
    }

    return this.observationMonthlyService.getLatestAvgByRegion(regionName).pipe(
      catchError(() => of(null)),
      tap((average) => {
        this.avgByRegionNameCache.set(cacheKey, average ?? null);
      })
    );
  }

  /**
   * Calcule la durée du jour à partir des heures de lever et coucher (format HH:mm)
   */
  private computeDaylight(sunrise: string, sunset: string): string {
    if (!sunrise || !sunset || sunrise === '—' || sunset === '—') return '—';
    const [h1, m1] = sunrise.split(':').map(Number);
    const [h2, m2] = sunset.split(':').map(Number);
    let start = h1 * 60 + m1;
    let end = h2 * 60 + m2;
    if (end <= start) end += 24 * 60; // coucher le lendemain
    const minutes = end - start;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h${m.toString().padStart(2, '0')}`;
  }

  private formatSunLabelTime(time: string): { main: string; suffix: string } {
    if (!time || !/^\d{2}:\d{2}$/.test(time)) {
      return { main: '--:--', suffix: '' };
    }

    const [hours, minutes] = time.split(':').map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return { main: '--:--', suffix: '' };
    }

    const main = `${hours}:${minutes.toString().padStart(2, '0')}`.replace(/^0/, '');
    const suffix = hours < 12 ? 'matin' : 'soir';
    return { main, suffix };
  }

// ================= FORECAST =================
forecasts = [
  { day: 'LUN', icon: '☀️', condition: 'Ensoleillé', temp: '26°', min: '14°' },
  { day: 'MAR', icon: '🌧️', condition: 'Pluvieux', temp: '24°', min: '14°' },
  { day: 'MER', icon: '🌨️', condition: 'Neige', temp: '10°', min: '3°' },
  { day: 'JEU', icon: '🌦️', condition: 'Averses', temp: '20°', min: '11°' },
  { day: 'VEN', icon: '⛅', condition: 'Nuageux', temp: '16°', min: '9°' },
  { day: 'SAM', icon: '⛅', condition: 'Eclaircies', temp: '20°', min: '15°' },
  { day: 'DIM', icon: '🌥️', condition: 'Couvert', temp: '18°', min: '12°' },
];

  private citySearch = inject(CitySearchService);
  readonly city = this.citySearch.city;


  @ViewChild('franceMap', { static: true })
  private mapElement?: ElementRef<HTMLDivElement>;

  private map!: L.Map;
  private regionLayer!: L.LayerGroup;
  private regionOutline?: L.Rectangle;
  //private stationLayer!: L.MarkerClusterGroup;

  //private stationLayer!: L.MarkerClusterGroup;
private stationLayer!: L.LayerGroup;

  private readonly defaultMapCenter: [number, number] = [47.25, 6.1];
  private readonly defaultMapZoom = 7;



  selectedRegionId = 'Bourgogne-Franche-Comté';

  regions: Region[] = [];
  isLoadingRegions = true;

  get regionNames(): string[] {
    return this.regions.map(r => r.name);
  }


  /* ----------------------------------
   * Lifecycle
   * ---------------------------------- */

  ngOnInit(): void {
    import('../geo-heatmaps/geo-heatmaps.component').then((module) => {
      this.geoHeatmapsComponent = module.GeoHeatmapsComponent;
      this.cdr.markForCheck();
    });

    this.isLoadingMainData = true;
        // Met à jour l'heure actuelle chaque minute
        this.nowInterval = setInterval(() => {
          this.sunTimes.now = this.getCurrentTimeString();
          this.cdr.markForCheck();
        }, 60 * 1000);

    this.regionMapService.getAllRegionsWithStations().subscribe({
      next: (regionsList) => {
        this.regions = regionsList;
        this.allRegionAverages = this.mergeDomTomAverages(this.allRegionAverages, regionsList);
        this.isLoadingRegions = false;
        if (!regionsList.length) {
          this.isLoadingMainData = false;
          this.cdr.markForCheck();
          return;
        }

        this.loadNationalAverages(regionsList);

        this.route.queryParams.subscribe((params) => {
          const regionName = params['region'];
          const matchingRegion = regionName
            ? this.regions.find((region) => region.name.toLowerCase() === regionName.toLowerCase())
            : undefined;
          const fallbackRegionId = String(this.selectedRegionId || this.regions[0]?.id || '');
          const nextRegionId = matchingRegion?.id ?? fallbackRegionId;

          this.selectRegion(nextRegionId, {
            panToRegion: this.isMapReady(),
            finishLoading: !this.hasInitializedSelection
          });

          this.hasInitializedSelection = true;
        });
      },
      error: () => {
        this.isLoadingRegions = false;
        this.regions = [];
        this.isLoadingMainData = false;
        this.cdr.markForCheck();
      }
    });
        this.route.fragment.subscribe(fragment => {
          if (fragment === 'alerts' && this.alerts && this.alerts.length > 0) {
            setTimeout(() => {
              this.expandedAlertId = this.alerts[0].id;
            }, 100);
          }
        });
  }


ngAfterViewInit(): void {
  if (!this.mapElement) return;

  const leaflet = this.getLeafletRuntime();

  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl:
      'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl:
      'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });

  this.map = leaflet.map(this.mapElement.nativeElement, {
    center: this.defaultMapCenter,
    zoom: this.defaultMapZoom,
    minZoom: 2,
    maxZoom: 16,
    zoomControl: false,
  });

  leaflet.control.zoom({ position: 'topright' }).addTo(this.map);

  leaflet.tileLayer(
    'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
    { attribution: '&copy; OpenStreetMap contributors &copy; CARTO' }
  ).addTo(this.map);

  this.regionLayer = leaflet.layerGroup().addTo(this.map);

  const markerClusterGroup = leaflet.markerClusterGroup;

  if (typeof markerClusterGroup === 'function') {
    this.stationLayer = markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      zoomToBoundsOnClick: true,
      removeOutsideVisibleBounds: true,
      chunkedLoading: true,
      maxClusterRadius: 42,
      disableClusteringAtZoom: 15
    });
    this.map.addLayer(this.stationLayer);
  } else {
    // Fallback: keep markers visible even if cluster plugin fails to load.
    console.error('Leaflet.markerClusterGroup is not available. Using layerGroup fallback.');
    this.stationLayer = leaflet.layerGroup();
    this.map.addLayer(this.stationLayer);
  }

  setTimeout(() => {
    this.map.invalidateSize();
    this.syncSelectedRegionOnMap(true);
  });
}










  ngOnDestroy(): void {
    this.map?.remove();
    if (this.nowInterval) {
      clearInterval(this.nowInterval);
    }
  }

  /* ----------------------------------
   * Getters
   * ---------------------------------- */

  get selectedRegion(): Region | undefined {
    return this.regions.find((r) => r.id === this.selectedRegionId);
  }

  get selectedRegionName(): string {
    return this.selectedRegion?.name ?? (this.regions.length ? this.regions[0].name : '');
  }

  get selectedRegionStations(): Station[] {
    return this.selectedRegion?.stations ?? [];
  }

  regionNameIsNotLoaded(name: string): boolean {
    return !this.regions.some((r) => r.name === name);
  }

  /* ----------------------------------
   * Region selection
   * ---------------------------------- */

  /**
   * Sélectionne une région (depuis la carte ou un select) et met à jour toutes les données dynamiques associées
   * @param eventOrId string ou Event (id ou nom de la région)
   * @param options options d'affichage (centrer la carte...)
   */
  selectRegion(
    eventOrId: Event | string,
    options: { panToRegion?: boolean; finishLoading?: boolean } = {}
  ): void {
    const id =
      typeof eventOrId === 'string'
        ? eventOrId
        : (eventOrId.target as HTMLSelectElement)?.value;

    const region = this.regions.find(
      (r) => r.id === id || r.name === id
    );

    if (!region) return;

    this.selectedRegionId = region.id;
    this.syncSelectedRegionOnMap(options.panToRegion ?? false);
    const finishMainLoading = options.finishLoading ?? false;
    const cacheKey = this.getRegionCacheKey(region.name);
    const cachedView = this.regionViewCache.get(cacheKey);

    if (cachedView) {
      this.historicalSummaryLoading = false;
      this.applyRegionView(region.name, cachedView, finishMainLoading);
      return;
    }

    if (finishMainLoading) {
      this.isLoadingMainData = true;
    } else {
      this.isRegionSwitching = true;
    }
    this.cdr.markForCheck();

    const historicalSummaryRequestId = ++this.historicalSummaryRequestId;
    this.historicalSummaryLoading = true;

    this.observationMonthlyService.getStatsByRegion(region.name).pipe(
      catchError(() => of(null))
    ).subscribe((historicalSummary) => {
      if (historicalSummaryRequestId !== this.historicalSummaryRequestId || this.selectedRegionId !== region.id) {
        return;
      }

      this.historicalSummaryData = historicalSummary ?? undefined;
      this.historicalSummaryLoading = false;

      const cachedRegionView = this.regionViewCache.get(cacheKey);
      if (cachedRegionView) {
        this.regionViewCache.set(cacheKey, {
          ...cachedRegionView,
          historicalSummary
        });
      }

      this.cdr.markForCheck();
    });

    forkJoin({
      monthComparison: this.observationMonthlyService.getMonthComparison(region.name).pipe(catchError(() => of([]))),
      latestRegionAverage: this.observationMonthlyService.getLatestAvgByRegion(region.name).pipe(catchError(() => of(null))),
      monthlyStats: this.observationMonthlyService.getMonthlyStats12Months(region.name).pipe(catchError(() => of([]))),
      sunInfo: this.observationMonthlyService.getLatestSunInfoByRegion(region.name).pipe(catchError(() => of(null))),
      dailyAggregated: this.observationDailyAggregatedService.getDailyAggregated(region.name, 0, 10000).pipe(
        catchError(() => of([]))
      )
    }).subscribe((view) => {
      const normalizedView: RegionViewCache = {
        historicalSummary: this.historicalSummaryData ?? null,
        ...view,
        dailyAggregated: this.normalizeDailyAggregatedResponse(view.dailyAggregated)
      };
      this.regionViewCache.set(cacheKey, normalizedView);
      this.avgByRegionNameCache.set(cacheKey, normalizedView.latestRegionAverage ?? null);
      this.applyRegionView(region.name, normalizedView, finishMainLoading);
    });
  }

  private applyRegionView(regionName: string, view: RegionViewCache, finishMainLoading: boolean): void {
    this.historicalSummaryData = view.historicalSummary ?? undefined;
    this.historicalSummaryLoading = false;
    this.applyMonthComparison(view.monthComparison);
    this.applyMonthlyStats(view.monthlyStats);
    this.applyLatestRegionAverage(view.latestRegionAverage, regionName, view.dailyAggregated);

    const finalize = () => this.finishRegionSelection(finishMainLoading);
    if (view.sunInfo) {
      this.applySunInfo(view.sunInfo, finalize);
      return;
    }

    this.resetSunInfo();
    finalize();
  }

  private finishRegionSelection(finishMainLoading: boolean): void {
    if (finishMainLoading) {
      this.isLoadingMainData = false;
    }
    this.isRegionSwitching = false;
    this.refreshMapViewport();
    this.cdr.markForCheck();
  }

  private refreshMapViewport(): void {
    if (!this.map) {
      return;
    }

    requestAnimationFrame(() => {
      this.map.invalidateSize(false);
    });
  }

  private normalizeDailyAggregatedResponse(payload: unknown): ObservationDailyAggregatedDTO[] {
    if (Array.isArray(payload)) {
      return payload as ObservationDailyAggregatedDTO[];
    }

    if (payload && typeof payload === 'object' && 'content' in payload) {
      const content = (payload as { content?: unknown }).content;
      return Array.isArray(content) ? (content as ObservationDailyAggregatedDTO[]) : [];
    }

    return [];
  }

  private getObservedDaysCountForReferenceMonth(
    lastDate: string | undefined,
    dailyAggregated: ObservationDailyAggregatedDTO[]
  ): number {
    const referenceDate = this.parseIsoDate(lastDate) ?? new Date();
    const referenceYear = referenceDate.getFullYear();
    const referenceMonth = referenceDate.getMonth();

    const uniqueDays = new Set(
      dailyAggregated
        .map((trend) => this.parseIsoDate(trend.day))
        .filter((date): date is Date => !!date)
        .filter((date) => date.getFullYear() === referenceYear && date.getMonth() === referenceMonth)
        .map((date) => date.toISOString().slice(0, 10))
    );

    if (uniqueDays.size > 0) {
      return uniqueDays.size;
    }

    return new Date(referenceYear, referenceMonth + 1, 0).getDate();
  }

  private buildDailyWeatherBreakdown(
    lastDate: string | undefined,
    dailyAggregated: ObservationDailyAggregatedDTO[],
    rainyDays: number,
    sunnyDays: number
  ): Array<{ label: string; count: number; color: string }> {
    const monthRecords = this.getReferenceMonthDailyRecords(lastDate, dailyAggregated);
    if (!monthRecords.length) {
      return [];
    }

    const rainyTarget = Math.min(Math.max(rainyDays, 0), monthRecords.length);
    const rainyRecords = [...monthRecords]
      .sort((left, right) => (right.precipTotal ?? 0) - (left.precipTotal ?? 0))
      .slice(0, rainyTarget);
    const rainyDaysSet = new Set(rainyRecords.map((trend) => trend.day));

    const nonRainyRecords = monthRecords.filter((trend) => !rainyDaysSet.has(trend.day));
    const sunnyTarget = Math.min(Math.max(sunnyDays, 0), nonRainyRecords.length);
    const sunnyRecords = [...nonRainyRecords]
      .sort((left, right) => (right.tempMax ?? Number.NEGATIVE_INFINITY) - (left.tempMax ?? Number.NEGATIVE_INFINITY))
      .slice(0, sunnyTarget);
    const sunnyDaysSet = new Set(sunnyRecords.map((trend) => trend.day));

    const remainingRecords = nonRainyRecords.filter((trend) => !sunnyDaysSet.has(trend.day));
    const counts = new Map<string, { count: number; color: string }>();

    remainingRecords.forEach((trend) => {
      const bucket = this.classifyRemainingDailyWeatherBucket(trend);
      const existing = counts.get(bucket.label);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(bucket.label, { count: 1, color: bucket.color });
      }
    });

    return Array.from(counts.entries())
      .map(([label, meta]) => ({ label, count: meta.count, color: meta.color }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
  }

  private getReferenceMonthDailyRecords(
    lastDate: string | undefined,
    dailyAggregated: ObservationDailyAggregatedDTO[]
  ): ObservationDailyAggregatedDTO[] {
    const referenceDate = this.parseIsoDate(lastDate) ?? new Date();
    const referenceYear = referenceDate.getFullYear();
    const referenceMonth = referenceDate.getMonth();
    const uniqueByDay = new Map<string, ObservationDailyAggregatedDTO>();

    dailyAggregated.forEach((trend) => {
      const date = this.parseIsoDate(trend.day);
      if (!date || date.getFullYear() !== referenceYear || date.getMonth() !== referenceMonth) {
        return;
      }
      uniqueByDay.set(trend.day, trend);
    });

    return Array.from(uniqueByDay.values()).sort((left, right) => left.day.localeCompare(right.day));
  }

  private classifyRemainingDailyWeatherBucket(trend: ObservationDailyAggregatedDTO): { label: string; color: string } {
    const tempMax = typeof trend.tempMax === 'number' ? trend.tempMax : null;

    if (tempMax !== null && tempMax >= 14) {
      return { label: 'de temps clair', color: '#f59e0b' };
    }

    if (tempMax !== null && tempMax >= 9) {
      return { label: 'avec éclaircies', color: '#fbbf24' };
    }

    if (tempMax !== null && tempMax >= 4) {
      return { label: 'nuageux', color: '#94a3b8' };
    }

    return { label: 'de ciel gris', color: '#64748b' };
  }

  private parseIsoDate(value?: string | null): Date | null {
    if (!value) {
      return null;
    }

    const normalized = value.includes('T') ? value : `${value}T12:00:00`;
    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private applyLatestRegionAverage(
    data: ObservationMonthlyAvg | null,
    regionName: string,
    dailyAggregated: ObservationDailyAggregatedDTO[] = []
  ): void {
    if (!data) {
      this.latestRegionAverages = undefined;
      this.current = {
        updatedAt: '',
        icon: '',
        condition: 'Données indisponibles',
        feelsLike: '',
        temp: '',
        high: '',
        low: '',
      };
      this.highlights = [];
      this.regionalTemp = null;
      this.nationalTemp = null;
      this.tempDiff = null;
      this.tempDiffDirection = null;
      this.phenomType = null;
      this.phenomValue = null;
      this.phenomNat = null;
      this.phenomDiff = null;
      this.phenomDiffDirection = null;
      this.alerts = [];
      this.weatherPresentation.totalDays = 0;
      this.weatherDailyBreakdown = [];
      return;
    }

    this.latestRegionAverages = data;
    this.avgByRegionNameCache.set(this.getRegionCacheKey(regionName), data);
    this.current = {
      updatedAt: data.lastDate ?? '',
      icon: this.getConditionIcon(data),
      condition: this.getConditionLabel(data),
      feelsLike: data.avgTempMean !== undefined ? `${Math.round(data.avgTempMean)}°` : 'N/A',
      temp: data.avgTempMean !== undefined ? `${Math.round(data.avgTempMean)}°` : 'N/A',
      high: data.avgTempMaxMean !== undefined ? `↑${Math.round(data.avgTempMaxMean)}°` : 'N/A',
      low: data.avgTempMinMean !== undefined ? `↓${Math.round(data.avgTempMinMean)}°` : 'N/A',
    };
    this.highlights = [
      { icon: 'opacity', value: data.avgHumidityMean !== undefined ? `${Math.round(data.avgHumidityMean)}%` : 'N/A', label: 'Humidité' },
      { icon: 'air', value: data.avgWindMaxForce !== undefined ? `${Math.round(data.avgWindMaxForce)} km/h` : 'N/A', label: 'Vent max' },
      { icon: 'cloud', value: data.avgDaysRain !== undefined ? `${Math.round(data.avgDaysRain)}` : 'N/A', label: 'Jours de pluie' },
      { icon: 'wb_sunny', value: data.avgSunshineHours !== undefined ? this.getSunshineDays(Math.round(data.avgSunshineHours)) : 'N/A', label: 'Heures de soleil' },
    ];

    const totalDays = this.getObservedDaysCountForReferenceMonth(data.lastDate, dailyAggregated);
    const rainyDays = data.avgDaysRain !== undefined ? Math.round(data.avgDaysRain) : 0;
    const sunnyDays = data.avgSunshineHours !== undefined ? Math.floor(data.avgSunshineHours / 1440) : 0;

    this.weatherPresentation = {
      rainyDays,
      sunnyDays,
      rainyMinutes: data.avgDaysRain !== undefined ? Math.round(data.avgDaysRain * 1440) : 4706,
      highAvg: data.avgTempMaxMean !== undefined ? Math.round(data.avgTempMaxMean) : 0,
      lowAvg: data.avgTempMinMean !== undefined ? Math.round(data.avgTempMinMean) : 0,
      sunshine: data.avgSunshineHours !== undefined ? Math.round(data.avgSunshineHours) : 0,
      variableDays: Math.max(0, totalDays - sunnyDays - rainyDays),
      totalDays
    };

    this.weatherDailyBreakdown = this.buildDailyWeatherBreakdown(data.lastDate, dailyAggregated, rainyDays, sunnyDays);

    const nationalTempMean = this.nationalAverages.tempMean;
    if (typeof data.avgTempMean === 'number' && typeof nationalTempMean === 'number') {
      this.regionalTemp = Math.round(data.avgTempMean);
      this.nationalTemp = nationalTempMean;
      this.tempDiff = this.regionalTemp - this.nationalTemp;
      if (this.tempDiff === 0) {
        this.tempDiffDirection = 'equal';
      } else if (this.tempDiff > 0) {
        this.tempDiffDirection = 'up';
      } else {
        this.tempDiffDirection = 'down';
      }
    } else {
      this.regionalTemp = null;
      this.nationalTemp = null;
      this.tempDiff = null;
      this.tempDiffDirection = null;
    }

    this.applyPhenomenonSummary(data);

    this.alerts = this.buildRegionalRecommendations(data);

    window.getWeatherAlertCount = () => this.alerts.filter(a => !a.read).length;
    window.dispatchEvent(new Event('weather-alerts-updated'));
  }

  private applyPhenomenonSummary(data: ObservationMonthlyAvg): void {
    const candidates = [
      this.buildPhenomenonCandidate('gel', data.avgDaysFrost, this.nationalAverages.daysFrost),
      this.buildPhenomenonCandidate('canicule', data.avgDaysTempMax35, this.nationalAverages.daysCanicule)
    ].filter((candidate): candidate is {
      type: 'gel' | 'canicule';
      value: number;
      national: number;
      diff: number;
      score: number;
    } => candidate !== null);

    if (!candidates.length) {
      this.phenomType = null;
      this.phenomValue = null;
      this.phenomNat = null;
      this.phenomDiff = null;
      this.phenomDiffDirection = null;
      return;
    }

    candidates.sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      if (right.value !== left.value) {
        return right.value - left.value;
      }
      return Math.abs(right.diff) - Math.abs(left.diff);
    });

    const selectedCandidate = candidates[0];
    this.phenomType = selectedCandidate.type;
    this.phenomValue = selectedCandidate.value;
    this.phenomNat = selectedCandidate.national;
    this.phenomDiff = selectedCandidate.diff;

    if (selectedCandidate.diff === 0) {
      this.phenomDiffDirection = 'equal';
    } else if (selectedCandidate.diff > 0) {
      this.phenomDiffDirection = 'up';
    } else {
      this.phenomDiffDirection = 'down';
    }
  }

  private buildPhenomenonCandidate(
    type: 'gel' | 'canicule',
    regionalValue: number | null | undefined,
    nationalValue: number | null
  ): { type: 'gel' | 'canicule'; value: number; national: number; diff: number; score: number } | null {
    if (typeof regionalValue !== 'number' || regionalValue <= 0 || typeof nationalValue !== 'number') {
      return null;
    }

    const roundedRegionalValue = Math.round(regionalValue);
    const roundedNationalValue = Math.round(nationalValue);
    const diff = roundedRegionalValue - roundedNationalValue;
    const score = roundedNationalValue > 0
      ? Math.abs(diff) / roundedNationalValue
      : roundedRegionalValue;

    return {
      type,
      value: roundedRegionalValue,
      national: roundedNationalValue,
      diff,
      score
    };
  }

  private getRegionCacheKey(regionName: string): string {
    return this.normalizeRegionName(regionName);
  }

  private getConditionIcon(data: any): string {
    return this.describeRegionalCondition(data).icon;
  }

  private getConditionLabel(data: any): string {
    return this.describeRegionalCondition(data).label;
  }

  private describeRegionalCondition(data: Partial<ObservationMonthlyAvg> | null | undefined): { label: string; icon: string } {
    const averageTemperature = typeof data?.avgTempMean === 'number' ? data.avgTempMean : null;
    const rainDays = typeof data?.avgDaysRain === 'number' ? data.avgDaysRain : 0;
    const sunshineHours = typeof data?.avgSunshineHours === 'number' ? data.avgSunshineHours : 0;
    const snowDays = typeof data?.avgDaysSnow === 'number' ? data.avgDaysSnow : 0;
    const thunderDays = typeof data?.avgDaysThunderstorm === 'number' ? data.avgDaysThunderstorm : 0;

    if (snowDays >= 5 && (averageTemperature === null || averageTemperature <= 3)) {
      return { label: 'Neigeux', icon: '❄️' };
    }

    if (thunderDays >= 4 && (averageTemperature === null || averageTemperature >= 16)) {
      return { label: 'Orageux', icon: '⛈️' };
    }

    if (rainDays >= 18) {
      return { label: 'Pluies fréquentes', icon: '🌧️' };
    }

    if (rainDays >= 11 && sunshineHours < 140) {
      if (averageTemperature !== null && averageTemperature <= 8) {
        return { label: 'Frais et pluvieux', icon: '🌦️' };
      }

      return { label: 'Tendance pluvieuse', icon: '🌦️' };
    }

    if (sunshineHours >= 220 && rainDays <= 8) {
      if (averageTemperature !== null && averageTemperature <= 5) {
        return { label: 'Soleil mais froid', icon: '☀️' };
      }

      if (averageTemperature !== null && averageTemperature <= 12) {
        return { label: 'Frais avec du soleil', icon: '🌤️' };
      }

      if (averageTemperature !== null && averageTemperature >= 22) {
        return { label: 'Soleil et chaleur', icon: '☀️' };
      }

      return { label: 'Beau temps ensoleillé', icon: '☀️' };
    }

    if (sunshineHours >= 160 && rainDays <= 10) {
      if (averageTemperature !== null && averageTemperature <= 10) {
        return { label: 'Éclaircies et fraîcheur', icon: '🌤️' };
      }

      return { label: 'Soleil et éclaircies', icon: '🌤️' };
    }

    if (sunshineHours < 75 && rainDays <= 6) {
      if (averageTemperature !== null && averageTemperature <= 8) {
        return { label: 'Ciel chargé et frais', icon: '☁️' };
      }

      if (averageTemperature !== null && averageTemperature >= 18) {
        return { label: 'Ciel voilé et doux', icon: '🌥️' };
      }

      return { label: 'Ciel gris', icon: '☁️' };
    }

    if (sunshineHours < 130 && rainDays <= 7) {
      if (averageTemperature !== null && averageTemperature <= 8) {
        return { label: 'Nuages et fraîcheur', icon: '🌥️' };
      }

      return { label: 'Ciel nuageux', icon: '🌥️' };
    }

    if (averageTemperature !== null && averageTemperature <= 3) {
      return { label: 'Froid', icon: '🥶' };
    }

    if (averageTemperature !== null && averageTemperature >= 25) {
      return { label: 'Très chaud', icon: '🌡️' };
    }

    if (rainDays >= 8 && sunshineHours >= 120) {
      if (averageTemperature !== null && averageTemperature <= 10) {
        return { label: 'Averses et fraîcheur', icon: '🌥️' };
      }

      return { label: 'Averses avec éclaircies', icon: '🌥️' };
    }

    if (sunshineHours >= 100) {
      if (averageTemperature !== null && averageTemperature <= 10) {
        return { label: 'Quelques éclaircies, temps frais', icon: '🌤️' };
      }

      if (averageTemperature !== null && averageTemperature >= 18) {
        return { label: 'Temps doux et lumineux', icon: '🌤️' };
      }

      return { label: 'Éclaircies par moments', icon: '⛅' };
    }

    if (rainDays >= 6) {
      return { label: 'Quelques averses', icon: '🌦️' };
    }

    if (averageTemperature !== null && averageTemperature <= 10) {
      return { label: 'Temps frais', icon: '🌥️' };
    }

    if (averageTemperature !== null && averageTemperature >= 18) {
      return { label: 'Temps doux', icon: '⛅' };
    }

    return { label: 'Temps stable', icon: '⛅' };
  }

  private isMapReady(): boolean {
    return !!this.map && !!this.stationLayer;
  }

  private getLeafletRuntime(): (typeof L) & {
    markerClusterGroup?: (options?: Record<string, unknown>) => L.LayerGroup;
  } {
    const runtimeLeaflet = (globalThis as typeof globalThis & {
      L?: (typeof L) & {
        markerClusterGroup?: (options?: Record<string, unknown>) => L.LayerGroup;
      };
    }).L;

    return (runtimeLeaflet ?? L) as (typeof L) & {
      markerClusterGroup?: (options?: Record<string, unknown>) => L.LayerGroup;
    };
  }

  private syncSelectedRegionOnMap(panToRegion = false): void {
    const region = this.selectedRegion;
    if (!region || !this.isMapReady()) {
      return;
    }

    this.renderStations(region);
    this.drawRegionOutline(region);

    if (panToRegion) {
      if (region.stations.length) {
        this.fitToStations(region.stations);
      } else {
        this.resetMapToMainland();
      }
    }

    this.refreshMapViewport();
  }

  private loadNationalAverages(regions: Region[]): void {
    if (!regions.length) {
      return;
    }

    forkJoin(
      regions.map((region) =>
        this.observationMonthlyService.getLatestAvgByRegion(region.name).pipe(catchError(() => of(null)))
      )
    ).subscribe((allAvgs) => {
      const mergedAverages = regions.reduce((accumulator, region, index) => {
        const average = allAvgs[index];
        if (average) {
          accumulator[region.name] = average;
        }
        return accumulator;
      }, { ...this.allRegionAverages } as Record<string, ObservationMonthlyAvg>);

      this.allRegionAverages = this.mergeDomTomAverages(mergedAverages, regions);

      const validAvgs = allAvgs.filter(
        (avg): avg is ObservationMonthlyAvg => !!avg && typeof avg.avgTempMean === 'number'
      );
      const tempMeanArr = validAvgs.map((avg) => avg.avgTempMean ?? 0);
      const frostArr = validAvgs.map((avg) => avg.avgDaysFrost ?? 0);
      const caniculeArr = validAvgs.map((avg) => avg.avgDaysTempMax35 ?? 0);

      this.nationalAverages.tempMean = tempMeanArr.length
        ? Math.round(tempMeanArr.reduce((a, b) => a + b, 0) / tempMeanArr.length)
        : null;
      this.nationalAverages.daysFrost = frostArr.length
        ? Math.round(frostArr.reduce((a, b) => a + b, 0) / frostArr.length)
        : null;
      this.nationalAverages.daysCanicule = caniculeArr.length
        ? Math.round(caniculeArr.reduce((a, b) => a + b, 0) / caniculeArr.length)
        : null;

      this.cdr.markForCheck();
    });
  }

  private renderStations(region: Region): void {
    const leaflet = this.getLeafletRuntime();

    if (this.stationLayer && typeof this.stationLayer.clearLayers === 'function') {
      this.stationLayer.clearLayers();
    }
    const stationsToRender = region.stations || [];
    if (stationsToRender.length) {
      stationsToRender.forEach(station => {
        const lat = Number(station.lat);
        const lng = Number(station.lng);

        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const tempAffichee = this.formatStationMarkerTemperature(station.current?.temp);
          if (tempAffichee === 'N/A') {
            return;
          }
          const tempAfficheeFinal = `${tempAffichee}°`;
          const markerTone = this.getStationMarkerTone(tempAffichee);
          const stationName = this.escapeHtml(station.name);
          const stationCode = this.escapeHtml(station.code ?? '');
          const stationCondition = this.getStationConditionPresentation(station);
          const conditionLabel = this.escapeHtml(stationCondition.label);
          const iconHtml = `
            <div class="station-marker station-marker--${markerTone}">
              <div class="station-marker__bubble">
                <span class="station-marker__temp">${tempAfficheeFinal}</span>
                <span class="station-marker__icon" aria-hidden="true">${stationCondition.icon}</span>
              </div>
              <div class="station-marker__pin"></div>
              <div class="station-marker__label" title="${stationName}">
                <span class="station-marker__name">${stationName}</span>
                <span class="station-marker__code">${stationCode}</span>
              </div>
              <div class="station-marker__tooltip">${conditionLabel}</div>
            </div>
          `;
          const marker = leaflet.marker([lat, lng], {
            icon: leaflet.divIcon({
              className: 'station-marker-wrapper',
              html: iconHtml,
              iconSize: [116, 74],
              iconAnchor: [58, 56],
              popupAnchor: [0, -46]
            })
          });
          marker.bindPopup(this.buildStationPopup(station), { className: 'station-popup' });

          if (this.stationLayer) {
            this.stationLayer.addLayer(marker);
          }

        }
      });
    }
  }

  private fitToStations(stations: Station[]): void {
    const leaflet = this.getLeafletRuntime();

    if (!stations.length) return;

    const validCoordinates = stations
      .map((station) => [station.lat, station.lng] as [number, number])
      .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

    if (!validCoordinates.length) {
      return;
    }

    const bounds = leaflet.latLngBounds(validCoordinates);
    const southWest = bounds.getSouthWest();
    const northEast = bounds.getNorthEast();
    const latSpan = Math.abs(northEast.lat - southWest.lat);
    const lngSpan = Math.abs(northEast.lng - southWest.lng);
    const hasOverseasStations = validCoordinates.some(([lat, lng]) =>
      lat < 41 || lat > 52 || lng < -6 || lng > 10
    );
    const isWideSelection = hasOverseasStations || latSpan > 8 || lngSpan > 20;

    this.map.fitBounds(bounds, {
      padding: isWideSelection ? [48, 28] : [120, 60],
      maxZoom: isWideSelection ? 4 : 11,
      animate: true,
    });
  }

  private drawRegionOutline(region: Region): void {
    const leaflet = this.getLeafletRuntime();

    if (!this.map) return;
    if (this.regionOutline) {
      this.map.removeLayer(this.regionOutline);
      this.regionOutline = undefined;
    }
    if (this.isDomTomRegion(region)) {
      return;
    }
    this.regionOutline = leaflet.rectangle(region.bounds, {
      color: '#1d4ed8',
      weight: 2,
      opacity: 0.9,
      fill: false,
      dashArray: '8 6'
    }).addTo(this.map);
  }

  private isDomTomRegion(region: Region): boolean {
    return region.name === 'DOM-TOM';
  }

  private resetMapToMainland(): void {
    if (!this.map) {
      return;
    }

    this.map.setView(this.defaultMapCenter, this.defaultMapZoom, { animate: true });
  }

  private mergeDomTomAverages(
    baseAverages: Record<string, ObservationMonthlyAvg>,
    regions: Region[]
  ): Record<string, ObservationMonthlyAvg> {
    const domTomRegion = regions.find((region) => this.normalizeRegionName(region.name) === 'dom tom');
    if (!domTomRegion) {
      return baseAverages;
    }

    const derivedAverages = this.domTomTerritories.reduce((accumulator, territory) => {
      const territoryStations = domTomRegion.stations.filter(
        (station) => this.normalizeRegionName(station.regionName ?? '') === this.normalizeRegionName(territory)
      );

      const average = this.buildStationAverage(territoryStations);
      if (average) {
        accumulator[territory] = average;
      }
      return accumulator;
    }, {} as Record<string, ObservationMonthlyAvg>);

    return {
      ...baseAverages,
      ...derivedAverages
    };
  }

  private buildStationAverage(stations: Station[]): ObservationMonthlyAvg | null {
    const avgTempMean = this.averageStationMetric(stations, (station) => station.current.temp);
    const avgHumidityMean = this.averageStationMetric(stations, (station) => station.current.humidity);
    const avgPrecipTotal = this.averageStationMetric(stations, (station) => station.current.precip);
    const avgWindMaxForce = this.averageStationMetric(stations, (station) => station.current.wind);
    const avgSunshineHours = this.averageStationMetric(stations, (station) => station.current.sunshine);
    const avgDaysRain = this.averageStationMetric(stations, (station) => station.current.rain);

    if ([avgTempMean, avgHumidityMean, avgPrecipTotal, avgWindMaxForce, avgSunshineHours, avgDaysRain].every((value) => value === null)) {
      return null;
    }

    return {
      lastDate: '',
      avgTempMaxMean: 0,
      avgTempMinMean: 0,
      avgTempMean: avgTempMean ?? 0,
      avgTempAbsMax: 0,
      avgTempAbsMin: 0,
      avgDaysTempMax30: 0,
      avgDaysTempMax35: 0,
      avgDaysFrost: 0,
      avgDaysHardFrost: 0,
      avgPrecipTotal: avgPrecipTotal ?? 0,
      avgPrecipMaxDay: 0,
      avgDaysRain: avgDaysRain ?? 0,
      avgDaysRain10mm: 0,
      avgDaysRain30mm: 0,
      avgWindMaxForce: avgWindMaxForce ?? 0,
      avgDaysWind10: 0,
      avgDaysWindStrong: 0,
      avgSnowFreshTotal: 0,
      avgSnowFreshMax: 0,
      avgDaysSnow: 0,
      avgSnowDepthMax: 0,
      avgDaysSnowCover10: 0,
      avgSunshineHours: avgSunshineHours ?? 0,
      avgDaysNoSunshine: 0,
      avgHumidityMean: avgHumidityMean ?? 0,
      avgDaysFog: 0,
      avgDaysThunderstorm: 0,
      avgDaysHail: 0
    };
  }

  private averageStationMetric(stations: Station[], selector: (station: Station) => string): number | null {
    const values = stations
      .map((station) => this.parseStationMetric(selector(station)))
      .filter((value): value is number => value !== null);

    if (!values.length) {
      return null;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  private parseStationMetric(raw: string): number | null {
    const numeric = Number(String(raw ?? '').replace(',', '.').replace(/[^\d.-]/g, ''));
    return Number.isFinite(numeric) ? numeric : null;
  }

  private normalizeRegionName(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[']/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private getWeatherSymbol(condition?: string): string {
    if (!condition) return '⛅';
    const c = condition.toLowerCase();
    if (c.includes('pluie')) return '🌧️';
    if (c.includes('averse')) return '🌦️';
    if (c.includes('neige')) return '❄️';
    if (c.includes('orage')) return '⛈️';
    if (c.includes('soleil')) return '☀️';
    if (c.includes('gris') || c.includes('couvert') || c.includes('nuage')) return '☁️';
    if (c.includes('eclaircie') || c.includes('éclaircie') || c.includes('lumineux')) return '🌤️';
    return '⛅';
  }

  private getStationConditionPresentation(station: Station): { label: string; icon: string } {
    const rawCondition = String(station.current?.condition ?? '').trim();
    const normalizedCondition = this.normalizeRegionName(rawCondition);

    if (!rawCondition || normalizedCondition === 'inconnu' || normalizedCondition === 'a venir') {
      return { label: 'Conditions indisponibles', icon: '⛅' };
    }

    if (normalizedCondition.includes('neige')) {
      return { label: 'Neige', icon: '❄️' };
    }

    if (normalizedCondition.includes('orage')) {
      return { label: 'Orage', icon: '⛈️' };
    }

    const stationTemp = this.parseStationMetric(station.current?.temp) ?? undefined;
    const stationRain = this.parseStationMetric(station.current?.rain) ?? undefined;
    const stationSunshine = this.parseStationMetric(station.current?.sunshine) ?? undefined;

    const derivedLabel = this.describeRegionalCondition({
      avgTempMean: stationTemp,
      avgDaysRain: stationRain,
      avgSunshineHours: stationSunshine
    });

    return {
      label: derivedLabel.label,
      icon: this.getWeatherSymbol(derivedLabel.label)
    };
  }

  private formatStationMarkerTemperature(value: string | null | undefined): string {
    if (value === null || value === undefined || value === '' || value === 'N/A') {
      return 'N/A';
    }

    const normalizedValue = String(value).replace(/°/g, '').trim();
    const numericValue = Number(normalizedValue);
    if (Number.isNaN(numericValue)) {
      return 'N/A';
    }

    const integerPart = Math.trunc(numericValue);
    const decimalPart = Math.abs(numericValue - integerPart);
    return decimalPart >= 0.5
      ? String(integerPart + (numericValue >= 0 ? 1 : -1))
      : String(integerPart);
  }

  private getStationMarkerTone(tempValue: string): string {
    const numericValue = Number(tempValue);
    if (!Number.isFinite(numericValue)) {
      return 'mild';
    }

    if (numericValue <= 0) return 'freezing';
    if (numericValue <= 8) return 'cold';
    if (numericValue <= 16) return 'mild';
    if (numericValue <= 24) return 'warm';
    return 'hot';
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private buildStationPopup(station: Station): string {
    const stationName = this.escapeHtml(station.name);
    const currentTemp = this.escapeHtml(station.current?.temp ?? 'N/A');
    const currentConditionData = this.getStationConditionPresentation(station);
    const currentCondition = this.escapeHtml(currentConditionData.label);
    const stationCode = this.escapeHtml(station.code ?? 'Code inconnu');
    const icon = currentConditionData.icon;

    return `
      <div class="station-popup-card">
        <div class="station-popup-card__header">
          <div>
            <div class="station-popup-title">${stationName}</div>
            <div class="station-popup-subtitle">${stationCode}</div>
          </div>
          <div class="station-popup-icon" aria-hidden="true">${icon}</div>
        </div>
        <div class="station-popup-current">
          <span class="station-popup-current__temp">${currentTemp}</span>
          <span class="station-popup-current__label">${currentCondition}</span>
        </div>
        <!-- Affichage J+1 masqué sur la carte interactive des régions -->
        <!--
        <div class="station-popup-divider"></div>
        <div class="station-popup-forecast">
          <span class="station-popup-forecast__day">${this.escapeHtml(station.forecast?.day ?? 'Repere indisponible')}</span>
          <span class="station-popup-forecast__temp">${this.escapeHtml(station.forecast?.temp ?? 'N/A')}</span>
        </div>
        -->
      </div>
    `;
  }

  private buildUnavailableStationPopup(station: Station): string {
    return `
      <div style="background:#232e52;color:#fff;padding:10px 14px;border-radius:10px;min-width:180px;box-shadow:0 2px 8px #0003;">
        <div style="font-weight:bold;font-size:1.08em;color:#6ec6ff;text-transform:uppercase;margin-bottom:4px;">${station.name}</div>
        <div style="font-size:1.02em;font-weight:700;color:#fda4af;margin-bottom:4px;">Station fermée</div>
        <div style="font-size:0.95em;opacity:0.88;">Aucune donnée météo exploitable n'est disponible pour cette station.</div>
      </div>
    `;
  }
}
