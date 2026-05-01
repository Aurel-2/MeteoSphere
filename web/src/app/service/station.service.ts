import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of } from 'rxjs';
import { CONFIG } from '../../environnement/config';
import { StationResponse } from '../models/station-response.model';

@Injectable({
  providedIn: 'root'
})
export class StationService {
  private cache?: StationResponse[];

  constructor(private http: HttpClient) {}

  getAllStations(): Observable<StationResponse[]> {
    if (this.cache) return of(this.cache);
    return this.http.get<StationResponse[]>(`${CONFIG.API_URL}/stations`).pipe(
      map(stations => {
        this.cache = stations;
        return stations;
      })
    );
  }

  getStationByCode(code: string): Observable<StationResponse> {
    return this.http.get<StationResponse>(`${CONFIG.API_URL}/stations/code/${code}`);
  }

  searchStationsByName(name: string): Observable<StationResponse[]> {
    return this.http.get<StationResponse[]>(`${CONFIG.API_URL}/stations/search?name=${name}`);
  }
}
