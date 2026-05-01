import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CONFIG } from '../../environnement/config';
import { Region } from '../models/region.model';

@Injectable({
  providedIn: 'root'
})
export class RegionService {

  constructor(private http: HttpClient) {}

  getAllRegions(): Observable<Region[]> {
    return this.http.get<Region[]>(`${CONFIG.API_URL}/regions`);
  }

  getRegionByName(name: string): Observable<Region> {
    return this.http.get<Region>(`${CONFIG.API_URL}/regions/name/${name}`);
  }

  getRegionById(id: number): Observable<Region> {
    return this.http.get<Region>(`${CONFIG.API_URL}/regions/${id}`);
  }
}
