import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CONFIG } from '../../environnement/config';
import { PredictionResponse } from '../models/prediction-response.dto';
import { AuthService } from '../core/services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class PredictionService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${CONFIG.API_URL}/predictions`;

  getAllPredictions(): Observable<PredictionResponse[]> {
    return this.http.get<PredictionResponse[]>(this.baseUrl, this.auth.getAuthHeaders());
  }

  getPredictionsByStation(stationCode: string): Observable<PredictionResponse[]> {
    return this.http.get<PredictionResponse[]>(
      `${this.baseUrl}/station/${encodeURIComponent(stationCode)}`,
      this.auth.getAuthHeaders()
    );
  }

  getPredictionsByDate(date: string): Observable<PredictionResponse[]> {
    return this.http.get<PredictionResponse[]>(
      `${this.baseUrl}/date/${encodeURIComponent(date)}`,
      this.auth.getAuthHeaders()
    );
  }

  getPredictionsByStationAndDate(stationCode: string, date: string): Observable<PredictionResponse[]> {
    return this.http.get<PredictionResponse[]>(
      `${this.baseUrl}/station/${encodeURIComponent(stationCode)}/date/${encodeURIComponent(date)}`,
      this.auth.getAuthHeaders()
    );
  }
}