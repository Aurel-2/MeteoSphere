import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CONFIG } from '../../environnement/config';

export interface RealtimeStationDTO {
  stationCode: string;
  stationName: string | null;
  latitude: number | null;
  longitude: number | null;
  observationTime: string;
  temp: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windGust: number | null;
  windDirection: number | null;
  pressure: number | null;
  precipIntensity: number | null;
}

export interface ObservationRealtime {
  id: number;
  stationCode: string;
  observationTime: string;
  temp: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windGust: number | null;
  windDirection: number | null;
  pressure: number | null;
  precipIntensity: number | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private http = inject(HttpClient);
  private baseUrl = `${CONFIG.API_URL}/realtime`;

  getLatestMap(): Observable<RealtimeStationDTO[]> {
    return this.http.get<RealtimeStationDTO[]>(`${this.baseUrl}/latest-map`);
  }

  getStationHistory(stationCode: string): Observable<ObservationRealtime[]> {
    return this.http.get<ObservationRealtime[]>(`${this.baseUrl}/${stationCode}/history`);
  }
}