import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { CONFIG } from '../../../environnement/config';
import { StationResponse } from '../../models/station-response.model';
import { AuthService } from './auth.service';

export interface FavoriteResponse {
  station?: StationResponse;
  stationId?: number;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${CONFIG.API_URL}/favorites`;

  getFavorites(): Observable<FavoriteResponse[]> {
    return this.http.get<FavoriteResponse[]>(this.baseUrl, this.auth.getAuthHeaders());
  }

  getFavoriteStationIds(): Observable<number[]> {
    return this.getFavorites().pipe(
      map((favorites) =>
        favorites
          .map((favorite) => this.getFavoriteStationId(favorite))
          .filter((id): id is number => Number.isInteger(id))
      )
    );
  }

  getFavoriteStationId(favorite: FavoriteResponse): number | undefined {
    return favorite.station?.id ?? favorite.stationId;
  }

  addFavorite(stationId: number): Observable<FavoriteResponse> {
    return this.http.post<FavoriteResponse>(`${this.baseUrl}/${stationId}`, null, this.auth.getAuthHeaders());
  }

  removeFavorite(stationId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${stationId}`, this.auth.getAuthHeaders());
  }
}