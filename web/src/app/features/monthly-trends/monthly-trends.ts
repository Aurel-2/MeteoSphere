import { Component, OnInit, Input, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { HostBinding } from '@angular/core';
import { ObservationDailyAggregatedService } from '../../service/observation-daily-aggregated.service';
import { ObservationDailyAggregatedDTO } from '../../models/observation-daily-aggregated.dto';

type WeatherStateKey =
  | 'storm'
  | 'snow'
  | 'rain'
  | 'fog'
  | 'wind'
  | 'sun'
  | 'mixed'
  | 'cloud';

interface WeatherState {
  key: WeatherStateKey;
  label: string;
  iconClass: string;
  toneClass: string;
}

interface CalendarTrend {
  day: number;
  maxTemp: number | null;
  avgTemp: number | null;
  minTemp: number | null;
  humidity: number | null;
  wind: number | null;
  precipTotal: number | null;
  windGustMax: number | null;
  hasSnow: boolean;
  hasFog: boolean;
  hasThunderstorm: boolean;
  hasHail: boolean;
  hasFrost: boolean;
  state: WeatherState;
}

@Component({
  selector: 'app-monthly-trends',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule],
  templateUrl: './monthly-trends.html',
  styleUrls: ['./monthly-trends.scss'],
})
export class MonthlyTrends implements OnInit, OnChanges {
  /**
   * Retourne le label météo à afficher selon la température maximale
   */
  getWeatherLabel(trend: CalendarTrend | null | undefined): string {
    return trend?.state.label ?? '';
  }
  getYearFromEvent(event: Event): number {
    const value = (event.target as HTMLSelectElement | null)?.value;
    if (value && !isNaN(+value)) {
      return +value;
    }
    return this.selectedYear ?? new Date().getFullYear();
  }
  @Input() regionName!: string;
  @HostBinding('class.dark-theme')
  get isDarkTheme() {
    return document.body.classList.contains('theme-dark');
  }
  months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
    days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    selectedMonthIndex = new Date().getMonth();

    years: number[] = [];
    private _selectedYear: number | null = null;
    get selectedYear(): number | null {
      return this._selectedYear;
    }
    set selectedYear(year: number | null) {
      this._selectedYear = year;
      if (year !== null) {
        this.updateMonthForYear(year);
      }
    }
    realTrends: ObservationDailyAggregatedDTO[] = [];
    loading = false;
    error: string | null = null;
    private readonly weatherStates: Record<WeatherStateKey, WeatherState> = {
      storm: { key: 'storm', label: 'Orageux', iconClass: 'wi-thunderstorm', toneClass: 'state-storm' },
      snow: { key: 'snow', label: 'Neigeux', iconClass: 'wi-snow', toneClass: 'state-snow' },
      rain: { key: 'rain', label: 'Pluvieux', iconClass: 'wi-rain', toneClass: 'state-rain' },
      fog: { key: 'fog', label: 'Brumeux', iconClass: 'wi-fog', toneClass: 'state-fog' },
      wind: { key: 'wind', label: 'Venteux', iconClass: 'wi-strong-wind', toneClass: 'state-wind' },
      sun: { key: 'sun', label: 'Ensoleillé', iconClass: 'wi-day-sunny', toneClass: 'state-sun' },
      mixed: { key: 'mixed', label: 'Variable', iconClass: 'wi-day-cloudy', toneClass: 'state-mixed' },
      cloud: { key: 'cloud', label: 'Couvert', iconClass: 'wi-cloudy', toneClass: 'state-cloud' }
    };

    constructor(private obsAggService: ObservationDailyAggregatedService, private cdr: ChangeDetectorRef) {}


    ngOnInit(): void {
      this.fetchAggregatedTrends(this.regionName);
    }

    ngOnChanges(changes: SimpleChanges): void {
      if (changes['regionName']) {
        this.years = [];
        this.selectedYear = null;
        this.fetchAggregatedTrends(this.regionName);
      }
    }

    fetchAggregatedTrends(regionName: string) {
      const normalizedRegionName = regionName?.trim() ?? '';


      if (!normalizedRegionName) {
        this.realTrends = [];
        this.years = [];
        this.selectedYear = null;
        this.loading = false;
        this.error = null;
        this.cdr.detectChanges();
        return;
      }

      this.loading = true;
      this.error = null;
      this.obsAggService.getDailyAggregated(normalizedRegionName, 0, 10000).subscribe({
        next: (res) => {
          if (Array.isArray(res)) {
            this.realTrends = res as ObservationDailyAggregatedDTO[];
          } else if (res && typeof res === 'object' && 'content' in res) {
            this.realTrends = (res as any).content;
          } else {
            this.realTrends = [];
          }
          if (!this.realTrends || this.realTrends.length === 0) {
            this.error = `Aucune donnée reçue pour la région "${normalizedRegionName}".`;
          } else {
            // Vérification détaillée des champs day
            const invalidDays = this.realTrends.filter(trend => !trend.day || isNaN(new Date(trend.day).getFullYear()));
            if (invalidDays.length > 0) {
              this.error = `Certaines données n'ont pas de champ "day" valide. Exemple: ` + JSON.stringify(invalidDays[0]);
            }
            // DEBUG: Afficher les valeurs de day et les années extraites
          }
          // Extraire les années disponibles à partir des données réelles
          const yearsSet = new Set<number>(
            this.realTrends.map(trend => new Date(trend.day).getFullYear())
          );
          this.years = Array.from(yearsSet).filter(y => !isNaN(y)).sort();
          // Toujours choisir l'année la plus récente après un changement de région
          this.selectedYear = this.years.length > 0 ? this.years[this.years.length - 1] : null;
          // Le setter selectedYear déclenche déjà la logique de sélection du mois et l'affichage
          this.cdr.detectChanges();
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Erreur lors du chargement des tendances.';
          this.loading = false;
        }
      });
    }

    onYearChange(year: number) {
      this.selectedYear = year;
      this.closePopup();
    }

    private updateMonthForYear(year: number) {
      // Sélectionner le mois le plus récent avec données pour l'année sélectionnée
      if (year && this.realTrends.length > 0) {
        const monthsWithData = this.realTrends
          .filter(trend => new Date(trend.day).getFullYear() === year)
          .map(trend => new Date(trend.day).getMonth());
        if (monthsWithData.length > 0) {
          this.selectedMonthIndex = Math.max(...monthsWithData);
        } else {
          this.selectedMonthIndex = 0;
        }
      }
    }

    get monthlyTrends() {
      if (this.realTrends && this.realTrends.length > 0 && this.selectedYear) {
        const filtered = this.realTrends.filter(trend =>
          new Date(trend.day).getFullYear() === this.selectedYear
        );
        const byMonth: any[][] = Array.from({ length: 12 }, (_, monthIdx) => {
          const daysInMonth = new Date(this.selectedYear!, monthIdx + 1, 0).getDate();
          return Array.from({ length: daysInMonth }, () => null);
        });
        filtered.forEach(trend => {
          const date = new Date(trend.day);
          const month = date.getMonth();
          const day = date.getDate();
          const state = this.resolveWeatherState(trend);
          byMonth[month][day - 1] = {
            day,
            maxTemp: trend.tempMax,
            avgTemp: trend.tempMean,
            minTemp: trend.tempMin,
            humidity: trend.humidityMean,
            wind: trend.windSpeedMean,
            precipTotal: trend.precipTotal,
            windGustMax: trend.windGustMax,
            hasSnow: !!trend.hasSnow || !!trend.hasSnowCover,
            hasFog: !!trend.hasFog,
            hasThunderstorm: !!trend.hasThunderstorm,
            hasHail: !!trend.hasHail,
            hasFrost: !!trend.hasFrost,
            state,
          };
        });
        return byMonth;
      }
      return Array.from({ length: 12 }, () => []); // Pas de fallback fictif
    }

  get currentMonthInsights(): Array<{ label: string; value: string; toneClass: string }> {
    const trends = (this.monthlyTrends[this.selectedMonthIndex] ?? []).filter(Boolean) as CalendarTrend[];
    if (!trends.length) {
      return [];
    }

    const meanTemps = trends.filter((trend) => typeof trend.avgTemp === 'number').map((trend) => trend.avgTemp as number);
    const rainyDays = trends.filter((trend) => this.isRainDrivenDay(trend)).length;
    const dominantState = this.getDominantState(trends);
    const warmestDay = trends.reduce<CalendarTrend | null>((best, trend) => {
      if (typeof trend.maxTemp !== 'number') return best;
      if (!best || this.compareHeatPeak(trend, best) > 0) {
        return trend;
      }
      return best;
    }, null);

    return [
      {
        label: 'Jours observés',
        value: `${trends.length}`,
        toneClass: 'insight-neutral'
      },
      {
        label: 'État dominant',
        value: dominantState.label,
        toneClass: dominantState.toneClass
      },
      {
        label: 'Temp. moyenne',
        value: meanTemps.length ? `${this.average(meanTemps).toFixed(1)}°` : '-',
        toneClass: 'insight-neutral'
      },
      {
        label: 'Jours pluvieux',
        value: `${rainyDays}`,
        toneClass: rainyDays >= Math.ceil(trends.length * 0.35) ? 'state-rain' : dominantState.toneClass
      },
      {
        label: 'Pic de chaleur',
        value: warmestDay && typeof warmestDay.maxTemp === 'number' ? `${warmestDay.maxTemp.toFixed(0)}° le ${warmestDay.day}` : '-',
        toneClass: 'state-sun'
      }
    ];
  }

    // Génère une grille de calendrier complète (6 semaines x 7 jours)
    get calendarGrid() {
      // Défaut : année et mois courants si null
      const year = this.selectedYear ?? new Date().getFullYear();
      const month = this.selectedMonthIndex ?? new Date().getMonth();
      // 1. Nombre de jours dans le mois
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      // 2. Jour de la semaine du 1er jour (0=dimanche, 1=lundi...)
      const firstDayOfWeek = new Date(year, month, 1).getDay();
      // 3. Générer les cases vides avant le 1er jour
      const grid = [];
      let week = [];
      let dayCounter = 1;
      // Correction pour commencer la semaine par dimanche (0)
      // Remplir les cases vides du début avec les jours du mois précédent si possible
      let prevMonth = month - 1;
      let prevYear = year;
      if (prevMonth < 0) {
        prevMonth = 11;
        prevYear--;
      }
      // Chercher les tendances du mois précédent
      let prevMonthTrends: any[] = [];
      if (this.realTrends && this.realTrends.length > 0) {
        prevMonthTrends = this.realTrends
          .filter(trend => {
            const d = new Date(trend.day);
            return d.getFullYear() === prevYear && d.getMonth() === prevMonth;
          })
          .map(trend => {
            const d = new Date(trend.day);
            return {
              day: d.getDate(),
                trend: {
                maxTemp: trend.tempMax,
                avgTemp: trend.tempMean,
                minTemp: trend.tempMin,
                humidity: trend.humidityMean,
                wind: trend.windSpeedMean,
                  precipTotal: trend.precipTotal,
                  windGustMax: trend.windGustMax,
                  hasSnow: !!trend.hasSnow || !!trend.hasSnowCover,
                  hasFog: !!trend.hasFog,
                  hasThunderstorm: !!trend.hasThunderstorm,
                  hasHail: !!trend.hasHail,
                  hasFrost: !!trend.hasFrost,
                  state: this.resolveWeatherState(trend),
              },
              isPrevMonth: true
            };
          });
      }
      // Nombre de jours dans le mois précédent
      const prevMonthDays = new Date(prevYear, prevMonth + 1, 0).getDate();
      for (let i = 0; i < firstDayOfWeek; i++) {
        // Chercher la donnée du mois précédent si dispo (on commence par les derniers jours)
        const prevDay = prevMonthDays - firstDayOfWeek + 1 + i;
        const prevCell = prevMonthTrends.find(t => t.day === prevDay);
        if (prevCell) {
          week.push(prevCell);
        } else {
          week.push({ day: prevDay, trend: null, isPrevMonth: true });
        }
      }
      // 4. Remplir les jours du mois
      const trends = this.monthlyTrends[month];
      for (let d = 1; d <= daysInMonth; d++) {
        week.push({ day: d, trend: trends[d - 1] });
        if (week.length === 7) {
          grid.push(week);
          week = [];
        }
      }
      // 5. Compléter la dernière semaine avec les jours du mois suivant si possible
      let nextMonth = month + 1;
      let nextYear = year;
      if (nextMonth > 11) {
        nextMonth = 0;
        nextYear++;
      }
      // Chercher les tendances du mois suivant
      let nextMonthTrends: any[] = [];
      if (this.realTrends && this.realTrends.length > 0) {
        nextMonthTrends = this.realTrends
          .filter(trend => {
            const d = new Date(trend.day);
            return d.getFullYear() === nextYear && d.getMonth() === nextMonth;
          })
          .map(trend => {
            const d = new Date(trend.day);
            return {
              day: d.getDate(),
                trend: {
                maxTemp: trend.tempMax,
                avgTemp: trend.tempMean,
                minTemp: trend.tempMin,
                humidity: trend.humidityMean,
                wind: trend.windSpeedMean,
                  precipTotal: trend.precipTotal,
                  windGustMax: trend.windGustMax,
                  hasSnow: !!trend.hasSnow || !!trend.hasSnowCover,
                  hasFog: !!trend.hasFog,
                  hasThunderstorm: !!trend.hasThunderstorm,
                  hasHail: !!trend.hasHail,
                  hasFrost: !!trend.hasFrost,
                  state: this.resolveWeatherState(trend),
              },
              isNextMonth: true
            };
          });
      }
      let nextMonthDay = 1;
      while (week.length < 7) {
        // Chercher la donnée du mois suivant si dispo
        const nextCell = nextMonthTrends.find(t => t.day === nextMonthDay);
        if (nextCell) {
          week.push(nextCell);
        } else {
          week.push({ day: nextMonthDay, trend: null, isNextMonth: true });
        }
        nextMonthDay++;
      }
      grid.push(week);
      // 6. Toujours 6 semaines (pour un affichage stable)
      while (grid.length < 6) {
        grid.push(Array(7).fill(null));
      }
      // SUPPRIMER la dernière ligne si elle est totalement vide (pour éviter les espaces vides)
      while (grid.length > 0 && grid[grid.length - 1].every(cell => cell === null)) {
        grid.pop();
      }
      return grid;
    }
  popupVisible = false;
  popupDayIdx: number | null = null;

  private popupTimeout: any = null;

  showPopup(dayIdx: number) {
    // Si la popup est déjà ouverte pour ce jour, la fermer
    if (this.popupVisible && this.popupDayIdx === dayIdx) {
      this.closePopup();
      return;
    }
    this.popupVisible = true;
    this.popupDayIdx = dayIdx;
    // Annuler tout timeout précédent
    if (this.popupTimeout) {
      clearTimeout(this.popupTimeout);
      this.popupTimeout = null;
    }
    this.popupTimeout = setTimeout(() => {
      // Ne fermer que si la popup est toujours ouverte pour ce jour
      if (this.popupVisible && this.popupDayIdx === dayIdx) {
        this.closePopup();
      }
      this.popupTimeout = null;
    }, 3000);
  }

  closePopup() {
    // Annuler tout timeout en cours
    if (this.popupTimeout) {
      clearTimeout(this.popupTimeout);
      this.popupTimeout = null;
    }
    // Forcer la fermeture immédiate
    this.popupVisible = false;
    this.popupDayIdx = null;
  }

  // (Optionnel) Ajoute ici une logique réelle pour déterminer l'icône météo selon les données si besoin
    selectMonth(index: number) {
      this.selectedMonthIndex = index;
      this.closePopup();
    }

    getWeatherIconClass(trend: CalendarTrend | null | undefined): string {
      return trend?.state.iconClass ?? 'wi-cloudy';
    }

    getWeatherToneClass(trend: CalendarTrend | null | undefined): string {
      return trend?.state.toneClass ?? 'state-cloud';
    }

    private resolveWeatherState(trend: ObservationDailyAggregatedDTO): WeatherState {
      const precip = trend.precipTotal ?? 0;
      const humidity = trend.humidityMean ?? 0;
      const wind = trend.windSpeedMean ?? 0;
      const gust = trend.windGustMax ?? 0;
      const maxTemp = trend.tempMax ?? trend.tempMean ?? null;
      const minTemp = trend.tempMin ?? null;
      const hasMarkedRain = precip >= 4 || (precip >= 2.5 && humidity >= 88 && (maxTemp ?? 0) <= 16);

      if (trend.hasThunderstorm || trend.hasHail) {
        return this.weatherStates.storm;
      }
      if (trend.hasSnow || trend.hasSnowCover || ((minTemp ?? 99) <= 1 && precip >= 1.2)) {
        return this.weatherStates.snow;
      }
      if (hasMarkedRain) {
        return this.weatherStates.rain;
      }
      if (trend.hasFog || (humidity >= 94 && (maxTemp ?? 0) <= 12)) {
        return this.weatherStates.fog;
      }
      if (wind >= 28 || gust >= 55) {
        return this.weatherStates.wind;
      }
      if (precip < 0.4 && humidity <= 68 && (maxTemp ?? 0) >= 18) {
        return this.weatherStates.sun;
      }
      if (precip < 2.5 && humidity <= 90 && (maxTemp ?? 0) >= 8) {
        return this.weatherStates.mixed;
      }
      return this.weatherStates.cloud;
    }

    private getDominantState(trends: CalendarTrend[]): WeatherState {
      const counts = new Map<WeatherStateKey, number>();
      const priorities = new Map<WeatherStateKey, number>([
        ['storm', 7],
        ['snow', 6],
        ['rain', 5],
        ['fog', 4],
        ['wind', 3],
        ['sun', 2],
        ['mixed', 1],
        ['cloud', 0]
      ]);

      trends.forEach((trend) => {
        counts.set(trend.state.key, (counts.get(trend.state.key) ?? 0) + 1);
      });

      const dominantKey = Array.from(counts.entries())
        .sort((left, right) => {
          if (right[1] !== left[1]) {
            return right[1] - left[1];
          }
          return (priorities.get(right[0]) ?? 0) - (priorities.get(left[0]) ?? 0);
        })[0]?.[0] ?? 'cloud';

      return this.weatherStates[dominantKey];
    }

    private isRainDrivenDay(trend: CalendarTrend): boolean {
      return trend.state.key === 'rain';
    }

    private average(values: number[]): number {
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    }

    private compareHeatPeak(left: CalendarTrend, right: CalendarTrend): number {
        const maxDiff = this.roundMetric(left.maxTemp) - this.roundMetric(right.maxTemp);
      if (maxDiff !== 0) {
        return maxDiff;
      }

        const minDiff = this.roundMetric(left.minTemp) - this.roundMetric(right.minTemp);
      if (minDiff !== 0) {
        return minDiff;
      }

        const avgDiff = this.roundMetric(left.avgTemp) - this.roundMetric(right.avgTemp);
      if (avgDiff !== 0) {
        return avgDiff;
      }

      return right.day - left.day;
    }

      private roundMetric(value: number | null): number {
        return typeof value === 'number' ? Math.round(value) : -Infinity;
      }
}

