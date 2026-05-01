﻿import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription, forkJoin, firstValueFrom } from 'rxjs';
import { finalize } from 'rxjs/operators';

import * as Leaflet from 'leaflet';

import { RegionMapService } from '../../service/region-map.service';
import { StationService } from '../../service/station.service';
import { PredictionService } from '../../service/prediction.service';
import { AuthService } from '../../core/services/auth.service';
import { RegionMapData, StationMapData } from '../../models/region-map-data.model';
import { StationResponse } from '../../models/station-response.model';
import { PredictionResponse } from '../../models/prediction-response.dto';
import { FavoriteService } from '../../core/services/favorite.service';
import { CONFIG } from '../../../environnement/config';

type LeafletWithMarkerCluster = typeof Leaflet & {
  markerClusterGroup?: (options?: Record<string, unknown>) => Leaflet.LayerGroup;
};

type ExportMode = 'monthly' | 'daily';

interface StationForecastPreview {
  dateLabel: string;
  tempLabel: string;
  dateSort: number;
}

@Component({
  selector: 'app-stations',
  imports: [CommonModule, FormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './stations.html',
  styleUrls: ['./stations.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Stations implements OnInit, OnDestroy {
  private leaflet: LeafletWithMarkerCluster = this.resolveLeaflet();

  private static readonly MIN_ZOOM_FOR_MARKER_NAME = 0.5;

  private readonly regionMapService = inject(RegionMapService);
  private readonly stationService = inject(StationService);
  private readonly predictionService = inject(PredictionService);
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly favoriteService = inject(FavoriteService);

  // --- Données ---
  regions: RegionMapData[] = [];
  selectedRegion: RegionMapData | null = null;
  departments: string[] = [];
  selectedDept: string | null = null;
  readonly stations = signal<StationMapData[]>([]);
  readonly selectedStation = signal<StationResponse | null>(null);
  readonly selectedStationCode = signal<string | null>(null);
  readonly favorites = signal<number[]>([]);
  readonly favoritesOnlyFilter = signal(false);
  readonly predictedStationCodes = signal<string[]>([]);
  readonly predictionsOnlyFilter = signal(false);
  readonly searchQuery = signal('');
  readonly filteredStations = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const favoritesOnly = this.favoritesOnlyFilter();
    const predictionsOnly = this.predictionsOnlyFilter();
    const favoriteIds = this.favorites();
    const predictedCodes = this.predictedStationCodes();

    return this.stations().filter((station) => {
      const stationStatus = this.getStatusClass(station.status);
      const matchesStatus = stationStatus === 'ouvert';
      if (!matchesStatus) {
        return false;
      }

      if (favoritesOnly) {
        const stationId = this.stationInfoMap.get(station.code)?.id;
        if (!stationId || !favoriteIds.includes(stationId)) {
          return false;
        }
      }

      if (predictionsOnly && !predictedCodes.includes(station.code)) {
        return false;
      }

      if (!query) {
        return true;
      }

      const stationInfo = this.stationInfoMap.get(station.code);
      return (
        station.name.toLowerCase().includes(query) ||
        station.code.toLowerCase().includes(query) ||
        stationInfo?.deptCode?.toLowerCase().includes(query) === true
      );
    });
  });

  // --- États UI ---
  isLoading = true;
  mapLoading = true;
  isDetailLoading = false;
  isLoggedIn = false;
  hasError = false;
  errorMessage = '';

  // --- Map ---
  private map!: Leaflet.Map;
  private stationLayer!: Leaflet.LayerGroup;
  private markers: Leaflet.Marker[] = [];
  private markersByCode = new Map<string, Leaflet.Marker>();
  private subscriptions = new Subscription();
  private stationInfoMap = new Map<string, StationResponse>();
  private stationDetailCache = new Map<string, StationResponse>();
  private stationForecastCache = new Map<string, StationForecastPreview[]>();
  private loadingForecastStations = new Set<string>();
  private loadedDetailCodes = new Set<string>();

  // --- Export ---
  exportMode: ExportMode = 'monthly';
  exportStationCode = '';
  exportMonthlyYear = new Date().getFullYear();
  exportDailyMonth = this.toMonthInput(new Date());
  isExportLoading = false;
  exportSuccessMessage = '';
  exportErrorMessage = '';

  constructor() {
    effect(() => {
      this.filteredStations();
      if (this.map) {
        this.updateMarkers();
        this.fitMapToMarkers();
      }
    });
  }

  // --- Cycle de Vie ---
  ngOnInit(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.loadInitialData();
    if (this.isLoggedIn) {
      this.loadFavorites();
      this.loadPredictions();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.map) {
      this.map.remove();
    }
  }

  //  Init data
  private loadInitialData(): void {
    this.isLoading = true;

    const dataReq = forkJoin({
      regions: this.regionMapService.getAllRegionsWithStations(),
      stationsInfo: this.stationService.getAllStations()
    });

    this.subscriptions.add(
      dataReq.pipe(finalize(() => this.isLoading = false)).subscribe({
        next: (res) => {
          res.stationsInfo.forEach((s) => {
            this.stationInfoMap.set(s.stationCode, s);
            this.stationDetailCache.set(s.stationCode, s);
          });
          this.regions = res.regions;

          if (this.regions.length > 0) {
            this.selectRegion(this.regions[0]);
          }
          setTimeout(() => {
            void this.initMap();
          }, 0);
        },
        error: (err) => {
          console.error('Erreur lors du chargement des données', err);
          this.hasError = true;
          this.errorMessage = 'Impossible de charger les stations pour le moment.';
        }
      })
    );
  }

  private async initMap(): Promise<void> {
    await this.ensureMarkerCluster();
    const L = this.leaflet;

    this.map = L.map('map-container', {
      zoomControl: false,
      fadeAnimation: true,
      markerZoomAnimation: true
    }).setView([46.60, 1.88], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.map).on('load', () => this.mapLoading = false);

    const markerClusterGroup = this.leaflet.markerClusterGroup;

    if (typeof markerClusterGroup === 'function') {
      this.stationLayer = markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 40,
        disableClusteringAtZoom: 12
      });
    } else {
      console.error('Leaflet.markerClusterGroup is not available. Using layerGroup fallback.');
      this.stationLayer = L.layerGroup();
    }

    this.stationLayer.addTo(this.map);

    L.control.zoom({ position: 'topright' }).addTo(this.map);
    this.map.on('zoomend', () => this.updateMarkerNameVisibility());

    this.updateMarkers();
    this.updateMarkerNameVisibility();
  }

  // --- Logique métier ---

  private resolveLeaflet(): LeafletWithMarkerCluster {
    const globalLeaflet = (globalThis as { L?: LeafletWithMarkerCluster }).L;
    if (globalLeaflet) {
      return globalLeaflet;
    }

    const localLeaflet = Leaflet as LeafletWithMarkerCluster;
    (globalThis as { L?: LeafletWithMarkerCluster }).L = localLeaflet;
    return localLeaflet;
  }

  private async ensureMarkerCluster(): Promise<void> {
    if (typeof this.leaflet.markerClusterGroup === 'function') {
      return;
    }

    await import('leaflet.markercluster');
    this.leaflet = this.resolveLeaflet();
  }

  selectRegion(region: RegionMapData): void {
    this.selectedRegion = region;
    this.selectedDept = null;
    this.stations.set(region.stations || []);

    // Extraction unique des départements
    const depts = new Set<string>();
    this.stations().forEach((s) => {
      const info = this.stationInfoMap.get(s.code);
      if (info?.deptCode) {
        depts.add(info.deptCode);
      }
    });
    this.departments = Array.from(depts).sort();

    this.selectedStation.set(null);
    this.selectedStationCode.set(null);
    this.exportStationCode = '';
    this.searchQuery.set('');
  }

  refineByDept(deptCode: string | null): void {
    this.selectedDept = deptCode;
    const allInRegion = this.selectedRegion?.stations || [];

    const regionStations = !deptCode
      ? allInRegion
      : allInRegion.filter(s => this.stationInfoMap.get(s.code)?.deptCode === deptCode);

    this.stations.set(regionStations);
    this.selectedStation.set(null);
    this.selectedStationCode.set(null);
    this.exportStationCode = '';
  }

  clickStation(code: string): void {
    const canViewPredictions = this.canViewPredictions();
    const isSameSelection = this.selectedStationCode() === code;

    this.selectedStationCode.set(code);
    this.exportStationCode = code;

    const stationData = this.filteredStations().find((s) => s.code === code);
    if (stationData) {
      this.map.setView([stationData.lat, stationData.lng], 15, { animate: true });
      this.markersByCode.get(code)?.openPopup();
    }

    const cachedDetail = this.stationDetailCache.get(code) ?? this.stationInfoMap.get(code) ?? null;
    this.selectedStation.set(cachedDetail);

    if (canViewPredictions) {
      this.loadStationForecast(code);
    }
    this.refreshStationPopup(code);

    if (isSameSelection) {
      return;
    }

    if (this.loadedDetailCodes.has(code)) {
      this.isDetailLoading = false;
      return;
    }

    this.isDetailLoading = !cachedDetail;

    this.subscriptions.add(
      this.stationService.getStationByCode(code).subscribe({
        next: (s) => {
          this.stationDetailCache.set(code, s);
          this.loadedDetailCodes.add(code);
          if (this.selectedStationCode() === code) {
            this.selectedStation.set(s);
          }
          this.isDetailLoading = false;
        },
        error: () => {
          this.loadedDetailCodes.add(code);
          if (!cachedDetail && this.selectedStationCode() === code) {
            this.selectedStation.set(this.stationInfoMap.get(code) || null);
          }
          this.isDetailLoading = false;
        }
      })
    );
  }

  onExportStationChange(code: string): void {
    this.clearExportFeedback();

    if (!code?.trim()) {
      return;
    }

    this.clickStation(code);
  }

  // marqueurs

  private updateMarkers(): void {
    if (!this.map) return;
    const L = this.leaflet;

    this.stationLayer.clearLayers();
    this.markers = [];
    this.markersByCode.clear();

    this.filteredStations().forEach((s) => {
      const statusClass = (s.status || 'inconnu').toLowerCase().replace('é', 'e');
      const stationId = this.getStationId(s.code);
      const favoriteClass = this.isFavorite(stationId) ? ' favorite' : '';
      const markerName = this.escapeHtml(s.name.length > 20 ? `${s.name.slice(0, 20)}...` : s.name);
      const popupContent = this.buildStationPopup(s);

      const customIcon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: `
          <div class="station-marker ${statusClass}${favoriteClass}">
            <div class="marker-dot"></div>
            <div class="marker-name" title="${this.escapeHtml(s.name)}">${markerName}</div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      const m = L.marker([s.lat, s.lng], { icon: customIcon })
        .bindPopup(popupContent, { maxWidth: 260, className: 'station-popup' })
        .on('click', () => this.clickStation(s.code));

      this.stationLayer.addLayer(m);

      this.markers.push(m);
      this.markersByCode.set(s.code, m);
    });

    this.updateMarkerNameVisibility();
  }

  private fitMapToMarkers(): void {
    if (!this.map) {
      return;
    }
    const L = this.leaflet;

    if (this.markers.length > 0) {
      const group = L.featureGroup(this.markers);
      this.map.fitBounds(group.getBounds().pad(0.2));
    }
  }

  getStatusClass(status: string | null | undefined): string {
    return (status ?? 'inconnu').toLowerCase().replace('é', 'e');
  }

  getStatusLabel(status: string | null | undefined): string {
    const normalized = this.getStatusClass(status);
    if (normalized === 'ouvert') {
      return 'Ouvert';
    }
    if (normalized === 'ferme') {
      return 'Fermé';
    }
    return 'Indisponible';
  }

  get hasVisibleStations(): boolean {
    return this.filteredStations().length > 0;
  }

  updateSearchQuery(value: string): void {
    this.searchQuery.set(value);
  }

  toggleFavoritesOnlyFilter(): void {
    if (!this.isLoggedIn) {
      return;
    }

    this.favoritesOnlyFilter.update((value) => !value);
  }

  isFavorite(stationId: number | undefined): boolean {
    if (!stationId) {
      return false;
    }
    return this.favorites().includes(stationId);
  }

  getStationId(code: string): number | undefined {
    return this.stationInfoMap.get(code)?.id;
  }


  private buildStationPopup(station: StationMapData): string {
    const statusLabel = this.getStatusLabel(station.status);
    const forecastContent = this.buildStationForecastContent(station.code);

    return `
      <article class="station-popup-card" aria-label="Station ${this.escapeHtml(station.name)}">
        <h4>${this.escapeHtml(station.name)}</h4>
        <p><strong>Code:</strong> ${this.escapeHtml(station.code)}</p>
        <p><strong>Statut:</strong> ${this.escapeHtml(statusLabel)}</p>
        <p><strong>Coordonnées:</strong> ${this.escapeHtml(String(station.lat))}, ${this.escapeHtml(String(station.lng))}</p>
        <div class="station-popup-forecast">
          <div class="station-popup-forecast__title">Prédiction</div>
          ${forecastContent}
        </div>
      </article>
    `;
  }

  private loadStationForecast(code: string): void {
    if (!this.canViewPredictions()) {
      return;
    }

    if (this.stationForecastCache.has(code) || this.loadingForecastStations.has(code)) {
      return;
    }

    const forecastDate = this.getTomorrowDateString();
    this.loadingForecastStations.add(code);

    this.subscriptions.add(
      this.predictionService.getPredictionsByStationAndDate(code, forecastDate).subscribe({
        next: (predictions) => {
          this.stationForecastCache.set(code, this.normalizeForecasts(predictions).slice(0, 1));
          this.loadingForecastStations.delete(code);
          this.refreshStationPopup(code);
        },
        error: () => {
          this.stationForecastCache.set(code, []);
          this.loadingForecastStations.delete(code);
          this.refreshStationPopup(code);
        }
      })
    );
  }

  private normalizeForecasts(predictions: PredictionResponse[]): StationForecastPreview[] {
    return predictions
      .map((prediction) => {
        const date = this.parseForecastDate(prediction.date);
        return {
          dateLabel: date ? date.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' }) : 'Date inconnue',
          tempLabel: this.formatForecastTemperature(prediction.temp),
          dateSort: date ? date.getTime() : 0
        };
      })
      .sort((first, second) => first.dateSort - second.dateSort);
  }

  private parseForecastDate(value: string | null | undefined): Date | null {
    if (!value) {
      return null;
    }

    const parsed = new Date(`${value}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private formatForecastTemperature(value: number | string | null): string {
    if (value === null || value === '') {
      return 'N/A';
    }

    const numericValue = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numericValue)) {
      return 'N/A';
    }

    return `${numericValue.toFixed(1)} °C`;
  }

  private getTomorrowDateString(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = `${tomorrow.getMonth() + 1}`.padStart(2, '0');
    const day = `${tomorrow.getDate()}`.padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private buildStationForecastContent(code: string): string {
    if (!this.canViewPredictions()) {
      return `
        <div class="station-popup-forecast__locked">
          <div class="station-popup-forecast__locked-title">Accès réservé</div>
          <div class="station-popup-forecast__locked-text">Connectez-vous pour afficher la prédiction.</div>
          <a class="station-popup-forecast__login-link" href="/login">Se connecter</a>
        </div>
      `;
    }

    if (this.loadingForecastStations.has(code)) {
      return '<div class="station-popup-forecast__loading">Chargement de la prédiction...</div>';
    }

    const forecasts = this.stationForecastCache.get(code);
    if (!forecasts) {
      return '<div class="station-popup-forecast__idle">Cliquez la station pour afficher la prédiction.</div>';
    }

    if (forecasts.length === 0) {
      return '<div class="station-popup-forecast__empty">Aucune prédiction disponible.</div>';
    }

    const [tomorrowForecast] = forecasts;

    return `
      <div class="station-popup-forecast__main">
        <div class="station-popup-forecast__date">Demain</div>
        <div class="station-popup-forecast__temp">${this.escapeHtml(tomorrowForecast.tempLabel)}</div>
      </div>
    `;
  }

  private refreshStationPopup(code: string): void {
    const marker = this.markersByCode.get(code);
    if (!marker) {
      return;
    }

    const station = this.filteredStations().find((item) => item.code === code);
    if (!station) {
      return;
    }

    const popup = marker.getPopup();
    if (!popup) {
      return;
    }

    popup.setContent(this.buildStationPopup(station));
    popup.update();
  }

  private canViewPredictions(): boolean {
    return this.authService.isLoggedIn();
  }

  private updateMarkerNameVisibility(): void {
    if (!this.map) {
      return;
    }

    const canShowName = this.map.getZoom() >= Stations.MIN_ZOOM_FOR_MARKER_NAME;
    this.map.getContainer().classList.toggle('marker-name-enabled', canShowName);
  }

  get canExport(): boolean {
    return this.isLoggedIn && !this.isExportLoading && this.exportValidationError === null;
  }

  get exportValidationError(): string | null {
    if (!this.isLoggedIn) {
      return 'Connectez-vous pour exporter les stations.';
    }

    const stationCode = this.exportStationCode.trim();
    if (!stationCode) {
      return 'Sélectionnez une station à exporter.';
    }

    const station = this.stationInfoMap.get(stationCode);
    if (!station) {
      return 'La station sélectionnée est introuvable.';
    }

    if (station.endDate) {
      return 'La station sélectionnée est fermée. Export impossible.';
    }

    if (this.exportMode === 'monthly') {
      if (!Number.isInteger(this.exportMonthlyYear) || this.exportMonthlyYear < 1900 || this.exportMonthlyYear > 2100) {
        return 'Renseignez une année valide pour l\'export mensuel.';
      }

      return null;
    }

    const month = this.parseMonthInput(this.exportDailyMonth);
    if (!month) {
      return 'Renseignez un mois valide pour l\'export journalier.';
    }

    return null;
  }

  onExportModeChange(mode: ExportMode): void {
    this.exportMode = mode;

    if (mode === 'monthly') {
      this.exportMonthlyYear = new Date().getFullYear();
    } else {
      this.exportDailyMonth = this.toMonthInput(new Date());
    }

    this.clearExportFeedback();
  }

  onExportPeriodChange(): void {
    this.clearExportFeedback();
  }

  private clearExportFeedback(): void {
    this.exportErrorMessage = '';
    this.exportSuccessMessage = '';
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // api pour favoris
  private loadFavorites(): void {
    this.subscriptions.add(
      this.favoriteService.getFavoriteStationIds().subscribe({
        next: (favoriteIds) => {
          this.favorites.set(favoriteIds);
        },
        error: () => {
          this.favorites.set([]);
        }
      })
    );
  }

  private loadPredictions(): void {
    const forecastDate = this.getTomorrowDateString();

    this.subscriptions.add(
      this.predictionService.getPredictionsByDate(forecastDate).subscribe({
        next: (predictions) => {
          const predictedCodes = Array.from(new Set(predictions.map((prediction) => prediction.stationCode)));
          this.predictedStationCodes.set(predictedCodes);
        },
        error: () => {
          this.predictedStationCodes.set([]);
        }
      })
    );
  }

  toggleFavorite(stationId: number | undefined): void {
    if (!this.isLoggedIn) {
      alert('Veuillez vous connecter pour gerer les favoris.');
      return;
    }

    if (!stationId) {
      return;
    }

    const isFav = this.favorites().includes(stationId);

    if (isFav) {
      this.subscriptions.add(
        this.favoriteService.removeFavorite(stationId).subscribe(() => {
          this.favorites.update((favoriteIds) => favoriteIds.filter((id) => id !== stationId));
        })
      );
      return;
    }

    this.subscriptions.add(
      this.favoriteService.addFavorite(stationId).subscribe(() => {
        this.favorites.update((favoriteIds) => [...favoriteIds, stationId]);
      })
    );
  }

  togglePredictionsOnlyFilter(): void {
    if (!this.isLoggedIn) {
      return;
    }

    this.predictionsOnlyFilter.update((value) => !value);
  }

  // Export station
  async exportCsvForStation(stationCode: string): Promise<void> {
    this.clearExportFeedback();

    if (!this.isLoggedIn) {
      this.exportErrorMessage = 'Connectez-vous pour exporter les stations.';
      return;
    }

    const validationError = this.exportValidationError;
    if (validationError) {
      this.exportErrorMessage = validationError;
      return;
    }

    const period = this.buildExportPeriod();
    if (!period) {
      this.exportErrorMessage = 'Période d\'export invalide.';
      return;
    }

    this.isExportLoading = true;

    const params = new HttpParams()
      .set('type', this.exportMode)
      .set('startDate', period.startDate)
      .set('endDate', period.endDate)
      .set('format', 'csv');

    try {
      const response = await firstValueFrom(
        this.http.get(`${CONFIG.API_URL}/exports/stations/${encodeURIComponent(stationCode)}`, {
          ...this.authService.getAuthHeaders(),
          params,
          observe: 'response',
          responseType: 'blob'
        })
      );

      this.downloadExportFile(response, stationCode, period.startDate, period.endDate);
      this.exportSuccessMessage = `Export ${this.exportMode === 'monthly' ? 'mensuel' : 'journalier'} téléchargé avec succès.`;
    } catch (error: unknown) {
      this.exportErrorMessage = await this.resolveExportErrorMessage(error);
    } finally {
      this.isExportLoading = false;
    }
  }

  private buildExportPeriod(): { startDate: string; endDate: string } | null {
    if (this.exportMode === 'monthly') {
      if (!Number.isInteger(this.exportMonthlyYear) || this.exportMonthlyYear < 1900 || this.exportMonthlyYear > 2100) {
        return null;
      }

      const startDate = `${this.exportMonthlyYear}-01-01`;
      const endDate = `${this.exportMonthlyYear}-12-31`;

      return { startDate, endDate };
    }

    const month = this.parseMonthInput(this.exportDailyMonth);
    if (!month) {
      return null;
    }

    const startDate = new Date(month.year, month.month - 1, 1);
    const endDate = new Date(month.year, month.month, 0);

    return {
      startDate: this.toDateInput(startDate),
      endDate: this.toDateInput(endDate)
    };
  }

  private downloadExportFile(
    response: HttpResponse<Blob>,
    stationCode: string,
    startDate: string,
    endDate: string
  ): void {
    const fallbackFileName = `export_station_${stationCode}_${this.exportMode}_${startDate}_${endDate}.csv`;
    const fileName = this.extractFileName(response.headers.get('content-disposition')) ?? fallbackFileName;
    const blob = response.body ?? new Blob();

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private extractFileName(contentDisposition: string | null): string | null {
    if (!contentDisposition) {
      return null;
    }

    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
    if (utf8Match?.[1]) {
      return decodeURIComponent(utf8Match[1]);
    }

    const quotedMatch = /filename="?([^";]+)"?/i.exec(contentDisposition);
    return quotedMatch?.[1] ?? null;
  }

  private async resolveExportErrorMessage(error: unknown): Promise<string> {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Erreur serveur inattendue pendant l\'export.';
    }

    if (error.status === 401 || error.status === 403) {
      return 'Connectez-vous pour exporter les stations.';
    }

    if (error.error instanceof Blob) {
      const text = await error.error.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as { message?: string };
          if (parsed.message?.trim()) {
            return parsed.message;
          }
        } catch {
          return text;
        }
      }
    }

    if (error.error && typeof error.error === 'object' && 'message' in error.error) {
      const message = (error.error as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }

    if (error.status === 0) {
      return 'Impossible de joindre le serveur pour l\'export.';
    }

    if (error.status >= 500) {
      return 'Erreur serveur pendant la génération du fichier.';
    }

    return 'Export impossible avec la sélection actuelle.';
  }

  private parseMonthInput(value: string): { year: number; month: number } | null {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) {
      return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) {
      return null;
    }

    return { year, month };
  }

  private toDateInput(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toMonthInput(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    return `${year}-${month}`;
  }
}
