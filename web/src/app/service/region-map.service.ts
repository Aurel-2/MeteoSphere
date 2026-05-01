import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import * as L from 'leaflet';

import { Department } from '../models/department.model';
import { ObservationMonthlyResponse } from '../models/observation-monthly-response.model';
import { RegionMapData, StationMapData } from '../models/region-map-data.model';
import { Region } from '../models/region.model';
import { StationResponse } from '../models/station-response.model';
import { DepartmentService } from './department.service';
import { ObservationMonthlyService } from './observation-monthly.service';
import { RegionService } from './region.service';
import { StationService } from './station.service';

@Injectable({
  providedIn: 'root'
})
export class RegionMapService {
  private readonly observationMonthlyService = inject(ObservationMonthlyService);
  private readonly stationService = inject(StationService);
  private readonly departmentService = inject(DepartmentService);
  private readonly regionService = inject(RegionService);

  // Caches en mémoire pour éviter de recharger à chaque appel.
  private stationsCache?: Map<string, StationResponse>;
  private departmentsCache?: Map<string, Department>;
  private regionsCache?: Region[];

  private readonly regionBounds: { [key: string]: L.LatLngBoundsExpression } = {
    'Île-de-France': [[48.1, 1.5], [49.3, 3.6]],
    'Hauts-de-France': [[49.3, 1.5], [51.1, 4.4]],
    'Normandie': [[48.3, -1.9], [50.1, 1.8]],
    'Bretagne': [[47.0, -5.3], [48.9, -1.0]],
    'Pays de la Loire': [[46.3, -2.5], [48.5, 0.9]],
    'Centre-Val de Loire': [[46.2, 0.2], [48.7, 3.4]],
    'Grand Est': [[47.3, 4.4], [49.9, 8.3]],
    'Bourgogne-Franche-Comté': [[46.2, 3.2], [48.3, 7.3]],
    'Nouvelle-Aquitaine': [[43.3, -1.8], [47.1, 2.2]],
    'Occitanie': [[42.3, -0.4], [45.3, 4.4]],
    'Auvergne-Rhône-Alpes': [[44.0, 2.0], [46.9, 7.8]],
    'Provence-Alpes-Côte d\'Azur': [[43.0, 4.4], [45.2, 7.7]],
    'Corse': [[41.3, 8.5], [43.1, 9.6]],
    'Guadeloupe': [[15.8, -61.9], [16.6, -60.9]],
    'Martinique': [[14.4, -61.4], [15.0, -60.8]],
    'Guyane': [[2.1, -54.8], [5.9, -51.4]],
    'La Réunion': [[-21.4, 55.1], [-20.8, 55.9]],
    'Mayotte': [[-13.1, 45.0], [-12.4, 45.4]]
  };

  /**
   * Construit les données carte par région en chargant les données avec le cache
   */
  getAllRegionsWithStations(): Observable<RegionMapData[]> {
    return forkJoin({
      stations: this.getAllStations(),
      departments: this.getAllDepartments(),
      regions: this.getAllRegions()
    }).pipe(
      switchMap(({ regions }) => {
        const regionObservables = regions.map((region) =>
          this.observationMonthlyService.getObservationsByRegionName(region.name).pipe(
            map((observations) => this.transformToRegionMapData(region, observations)),
            // Tolérance aux erreurs: une région en échec n'empêche pas la carte globale de se charger.
            catchError(() => of(this.transformToRegionMapData(region, [])))
          )
        );
        return forkJoin(regionObservables);
      })
    );
  }

  // Récupère la liste des régions avec mise en cache simple.
  private getAllRegions(): Observable<Region[]> {
    if (this.regionsCache) {
      return of(this.regionsCache);
    }

    return this.regionService.getAllRegions().pipe(
      map((regions) => {
        this.regionsCache = regions;
        return regions;
      })
    );
  }

  // Récupère les stations et indexe par code station pour accès rapide.
  private getAllStations(): Observable<StationResponse[]> {
    if (this.stationsCache) {
      return of(Array.from(this.stationsCache.values()));
    }

    return this.stationService.getAllStations().pipe(
      map((stations) => {
        this.stationsCache = new Map(stations.map((station) => [station.stationCode, station]));
        return stations;
      })
    );
  }

  private getAllDepartments(): Observable<Department[]> {
    if (this.departmentsCache) {
      return of(Array.from(this.departmentsCache.values()));
    }

    return this.departmentService.getAllDepartments().pipe(
      map((departments) => {
        this.departmentsCache = new Map(departments.map((department) => [department.deptCode, department]));
        return departments;
      })
    );
  }

  /**
   * Transforme une région + ses observations en structure par la carte:
   */
  private transformToRegionMapData(region: Region, observations: ObservationMonthlyResponse[]): RegionMapData {
    const regionStations = Array.from(this.stationsCache?.values() ?? []).filter((station) => {
      const department = station.deptCode ? this.departmentsCache?.get(station.deptCode) : null;
      return department?.regionName === region.name || department?.regionId === region.id;
    });


    const observationMap = new Map<string, ObservationMonthlyResponse>();
    observations.forEach((observation) => {
      if (!observationMap.has(observation.stationCode)) {
        observationMap.set(observation.stationCode, observation);
      }
    });

    const stations: StationMapData[] = regionStations
      .map((stationInfo) => {
        const latestObs = observationMap.get(stationInfo.stationCode);

        if (typeof stationInfo.latitude !== 'number' || typeof stationInfo.longitude !== 'number') {
          return null;
        }

        return {
          id: `${region.id}-${stationInfo.stationCode}`,
          name: stationInfo.name,
          code: stationInfo.stationCode,
          lat: Number(stationInfo.latitude),
          lng: Number(stationInfo.longitude),
          status: this.getStationStatus(stationInfo),
          current: latestObs
            ? {
                temp: latestObs.tempMean ? `${latestObs.tempMean.toFixed(1)}°` : 'N/A',
                condition: this.getConditionFromData(latestObs),
                wind: latestObs.windMaxForce ? `${latestObs.windMaxForce.toFixed(0)} km/h` : 'N/A',
                humidity: latestObs.humidityMean ? `${latestObs.humidityMean}%` : 'N/A'
              }
            : {
                temp: 'N/A',
                condition: 'Inconnu',
                wind: 'N/A',
                humidity: 'N/A'
              },
          forecast: {
            day: 'J+1',
                temp: latestObs?.tempMaxMean ? `${latestObs.tempMaxMean.toFixed(1)}°` : 'N/A',
                condition: 'À venir'
          }
        };
      })
      .filter((station): station is StationMapData => station !== null);

    return {
      id: region.id?.toString() || region.name.toLowerCase().replace(/\s+/g, '-'),
      name: region.name,
      bounds: this.regionBounds[region.name] || [[45, 0], [50, 5]],
      stations
    };
  }

  private getConditionFromData(observation: ObservationMonthlyResponse): string {
    if (observation.daysRain && observation.daysRain > 15) return 'Pluvieux';
    if (observation.sunshineHours && observation.sunshineHours > 200) return 'Ensoleillé';
    if (observation.daysSnow && observation.daysSnow > 5) return 'Neigeux';
    if (observation.daysThunderstorm && observation.daysThunderstorm > 3) return 'Orageux';
    return 'Variable';
  }

  private getStationStatus(station: StationResponse): 'Ouvert' | 'Fermé' {
    return station.endDate ? 'Fermé' : 'Ouvert';
  }
}


