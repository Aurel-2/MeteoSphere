
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ObservationDailyStatsEvolutionDTO } from '../models/observation-daily-stats-evolution.dto';
import { CONFIG } from '../../environnement/config';

@Injectable({ providedIn: 'root' })
export class ObservationDailyStatsService {
  private apiUrl = CONFIG.API_URL + '/regions';

  constructor(private http: HttpClient) {}

  getDailyStats(regionName: string, page = 0, size = 31): Observable<ObservationDailyStatsEvolutionDTO[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<any>(`${this.apiUrl}/name/${regionName}/daily/stats`, { params })
      .pipe(
        map(res => res.content as ObservationDailyStatsEvolutionDTO[])
      );
  }
}
