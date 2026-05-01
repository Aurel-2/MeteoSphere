import { Injectable } from '@angular/core';
import { RegionService } from '../../service/region.service';
import { Region } from '../../models/region.model';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class RegionSearchService {
  constructor(private regionService: RegionService) {}

  searchRegionByName(name: string): Observable<Region | undefined> {
    return this.regionService.getAllRegions().pipe(
      map((regions) => regions.find(r => r.name.toLowerCase() === name.toLowerCase()))
    );
  }
}
