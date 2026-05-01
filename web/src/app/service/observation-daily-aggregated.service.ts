
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { ObservationDailyAggregatedDTO, PaginatedResponse } from '../models/observation-daily-aggregated.dto';
import { CONFIG } from '../../environnement/config'; // Correction du chemin d'import

@Injectable({ providedIn: 'root' })
export class ObservationDailyAggregatedService {
  private readonly apiUrl = `${CONFIG.API_URL}/regions/name`;

  constructor(private http: HttpClient) {}

  getDailyAggregated(regionName: string, page = 0, size = 31) {
    const normalizedRegionName = regionName?.trim() ?? '';

    if (!normalizedRegionName) {
      return of([]);
    }

    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get(
      `${this.apiUrl}/${encodeURIComponent(normalizedRegionName)}/daily/aggregated`,
      { params }
    );
  }
}
