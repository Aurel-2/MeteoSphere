import { ObservationMonthlyAujourdHuiDansLHistoireDTO } from '../models/observation-monthly-aujourdhui-histoire.model';

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CONFIG } from '../../environnement/config';
import { ObservationMonthlyResponse } from '../models/observation-monthly-response.model';
import { MonthlyStats12Months } from '../models/observation-monthly-stats-12-months.model';
import {  ObservationMonthlyAvg } from '../models/observation-monthly-avg.model';
import { SunInfo } from '../models/sun-info.model';
import { ObservationMonthlyComparison } from '../models/observation-montly-comparison.model';
import { ObservationMonthlyEvolutionDTO } from '../models/observation-monthly-evolution.model';



@Injectable({
  providedIn: 'root'
})
export class ObservationMonthlyService {
    /**
     * Récupère les statistiques "Aujourd'hui dans l'histoire" pour une région
     */
    /**
     * Récupère les statistiques "Aujourd'hui dans l'histoire" pour une région
     * Les champs date* du DTO sont des chaînes ISO (ex: '2022-07-01').
     */
    getStatsByRegion(regionName: string): Observable<ObservationMonthlyAujourdHuiDansLHistoireDTO> {
      return this.http.get<ObservationMonthlyAujourdHuiDansLHistoireDTO>(
        `${CONFIG.API_URL}/regions/name/${regionName}/stats`
      );
    }

    /**
     * Récupère les statistiques "Aujourd'hui dans l'histoire" pour toutes les régions
     */
    getStatsAllRegions(): Observable<ObservationMonthlyAujourdHuiDansLHistoireDTO[]> {
      return this.http.get<ObservationMonthlyAujourdHuiDansLHistoireDTO[]>(
        `${CONFIG.API_URL}/regions/all-regions/stats`
      );
    }
  private readonly http = inject(HttpClient);

  getObservationsByRegionName(regionName: string): Observable<ObservationMonthlyResponse[]> {
    return this.http.get<ObservationMonthlyResponse[]>(
      `${CONFIG.API_URL}/regions/name/${regionName}/monthly/latest`
    );
  }

  /**
   * Récupère l'évolution mensuelle pour une région (toutes années/mois disponibles)
   */
  getMonthlyStatsEvolution(regionName: string): Observable<ObservationMonthlyEvolutionDTO[]> {
    return this.http.get<ObservationMonthlyEvolutionDTO[]>(
      `${CONFIG.API_URL}/regions/name/${regionName}/monthly/stats-evolution`
    );
  }


  /** Récupère la comparaison des mois les plus extrêmes (12 derniers mois vs historique) pour une région */
  getMonthComparison(regionName: string): Observable<ObservationMonthlyComparison[]> {
    return this.http.get<ObservationMonthlyComparison[]>(
      `${CONFIG.API_URL}/regions/name/${regionName}/monthly/month-comparison`
    );
  }


  /**
   * Récupère les statistiques mensuelles (max, min, avg) pour les 12 derniers mois d'une région
   */
  getMonthlyStats12Months(regionName: string): Observable<MonthlyStats12Months[]> {
    return this.http.get<MonthlyStats12Months[]>(
      `${CONFIG.API_URL}/regions/name/${regionName}/monthly/stats-12-months`
    );
  }


  /**
   * Récupère les infos solaires et régions proches pour une région donnée
   */
  getLatestSunInfoByRegion(regionName: string): Observable<SunInfo> {
    return this.http.get<SunInfo>(
      `${CONFIG.API_URL}/regions/name/${regionName}/regions/nearby-sun-info`
    );
  }


  getLatestAvgByRegion(regionName: string): Observable<ObservationMonthlyAvg> {
    return this.http.get<ObservationMonthlyAvg>(
      `${CONFIG.API_URL}/regions/name/${regionName}/monthly/latest-avg`
    );
  }
}
