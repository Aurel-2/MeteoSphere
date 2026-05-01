import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class CitySearchService {
  readonly city = signal('Paris');

  setCity(value: string): void {
    const next = value.trim();
    this.city.set(next || 'Paris');
  }
}
