import { CommonModule } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import type { RegionMapData, StationMapData } from '../../models/region-map-data.model';
import type { ObservationMonthlyAvg } from '../../models/observation-monthly-avg.model';
import { GeoHeatmapCardComponent } from './geo-heatmap-card.component';
import type { HeatmapMetricKey } from './geo-heatmap-card.component';
import type { HeatmapLegendStop } from './geo-heatmap-legend.component';

interface HeatmapDefinition {
  metric: HeatmapMetricKey;
  title: string;
  legendLabel: string;
  stops: HeatmapLegendStop[];
}

@Component({
  selector: 'app-geo-heatmaps',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatIconModule, GeoHeatmapCardComponent],
  templateUrl: './geo-heatmaps.component.html',
  styleUrls: ['./geo-heatmaps.component.scss']
})
export class GeoHeatmapsComponent {
  @Input() regionName = '';
  @Input() stations: StationMapData[] = [];
  @Input() regionAverages?: ObservationMonthlyAvg;
  @Input() allRegions: RegionMapData[] = [];
  @Input() allRegionAverages: Record<string, ObservationMonthlyAvg> = {};

  searchQuery = '';
  focusedStationCode: string | null = null;
  stationSearchState: 'idle' | 'open' | 'closed' | 'missing' = 'idle';
  stationSearchMessage = '';

  get stationCount(): number {
    return this.stations.length;
  }

  get closedStationCount(): number {
    return this.stations.filter((station) => station.status === 'Fermé').length;
  }

  get openStationCount(): number {
    return this.stations.filter((station) => station.status === 'Ouvert').length;
  }

  get stationOptions(): string[] {
    return [...this.stations]
      .sort((left, right) => left.name.localeCompare(right.name, 'fr'))
      .map((station) => this.formatStationOption(station));
  }

  submitStationSearch(): void {
    const query = this.searchQuery.trim();

    if (!query) {
      this.clearStationSearch();
      return;
    }

    const station = this.findStation(query);

    if (!station) {
      this.focusedStationCode = null;
      this.stationSearchState = 'missing';
      this.stationSearchMessage = 'Aucune station correspondante dans la région sélectionnée.';
      return;
    }

    this.searchQuery = this.formatStationOption(station);

    if (station.status === 'Fermé') {
      this.focusedStationCode = null;
      this.stationSearchState = 'closed';
      this.stationSearchMessage = `${station.name} est fermée.`;
      return;
    }

    this.focusedStationCode = station.code;
    this.stationSearchState = 'open';
    this.stationSearchMessage = `${station.name} est ouverte et ciblée sur toutes les cartes.`;
  }

  clearStationSearch(): void {
    this.searchQuery = '';
    this.focusedStationCode = null;
    this.stationSearchState = 'idle';
    this.stationSearchMessage = '';
  }

  private findStation(query: string): StationMapData | null {
    const normalizedQuery = this.normalize(query);
    if (!normalizedQuery) {
      return null;
    }

    const exactMatch = this.stations.find((station) => {
      const option = this.formatStationOption(station);
      return [station.name, station.code, option].some((value) => this.normalize(value) === normalizedQuery);
    });

    if (exactMatch) {
      return exactMatch;
    }

    return this.stations.find((station) => {
      const haystack = [station.name, station.code, this.formatStationOption(station)]
        .map((value) => this.normalize(value));
      return haystack.some((value) => value.includes(normalizedQuery));
    }) ?? null;
  }

  private formatStationOption(station: StationMapData): string {
    return `${station.name} (${station.code})`;
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  readonly maps: HeatmapDefinition[] = [
    {
      metric: 'temperature',
      title: 'Température moyenne mensuelle',
      legendLabel: 'Température (°C)',
      stops: [
        { value: -5, color: '#0b3c9d', label: '-5' },
        { value: 0, color: '#2563eb', label: '0' },
        { value: 5, color: '#7dd3fc', label: '5' },
        { value: 10, color: '#fde047', label: '10' },
        { value: 15, color: '#f59e0b', label: '15' },
        { value: 20, color: '#f97316', label: '20' },
        { value: 25, color: '#dc2626', label: '25+' }
      ]
    },
    {
      metric: 'humidity',
      title: 'Humidité moyenne mensuelle',
      legendLabel: 'Humidité (%)',
      stops: [
        { value: 20, color: '#0b3c9d', label: '20' },
        { value: 40, color: '#2563eb', label: '40' },
        { value: 60, color: '#38bdf8', label: '60' },
        { value: 80, color: '#84cc16', label: '80' },
        { value: 90, color: '#38b000', label: '90' },
        { value: 100, color: '#166534', label: '100' }
      ]
    },
    {
      metric: 'precipitation',
      title: 'Précipitations mensuelles',
      legendLabel: 'Précipitations (mm)',
      stops: [
        { value: 0, color: '#fef08a', label: '0' },
        { value: 20, color: '#fde047', label: '20' },
        { value: 40, color: '#f59e0b', label: '40' },
        { value: 60, color: '#a855f7', label: '60' },
        { value: 80, color: '#7e22ce', label: '80' },
        { value: 100, color: '#581c87', label: '100+' }
      ]
    },
    {
      metric: 'rain',
      title: 'Jours de pluie mensuels',
      legendLabel: 'Pluie (jours)',
      stops: [
        { value: 0, color: '#fef9c3', label: '0' },
        { value: 5, color: '#fde047', label: '5' },
        { value: 10, color: '#93c5fd', label: '10' },
        { value: 15, color: '#3b82f6', label: '15' },
        { value: 20, color: '#1d4ed8', label: '20+' }
      ]
    },
    {
      metric: 'wind',
      title: 'Vent maximal moyen',
      legendLabel: 'Vent (km/h)',
      stops: [
        { value: 0, color: '#dcfce7', label: '0' },
        { value: 20, color: '#86efac', label: '20' },
        { value: 40, color: '#4ade80', label: '40' },
        { value: 60, color: '#16a34a', label: '60' },
        { value: 80, color: '#166534', label: '80+' }
      ]
    },
    {
      metric: 'sunshine',
      title: 'Ensoleillement mensuel',
      legendLabel: 'Ensoleillement (h)',
      stops: [
        { value: 0, color: '#dbeafe', label: '0' },
        { value: 50, color: '#93c5fd', label: '50' },
        { value: 100, color: '#fde68a', label: '100' },
        { value: 150, color: '#f59e0b', label: '150' },
        { value: 200, color: '#f97316', label: '200+' }
      ]
    }
  ];
}