import * as L from 'leaflet';

export interface RegionMapData {
  id: string;
  name: string;
  bounds: L.LatLngBoundsExpression;
  stations: StationMapData[];
}

export interface StationMapData {
  id: string;
  name: string;
  code: string;
  regionName?: string;
  lat: number;
  lng: number;
  metrics?: {
    temp: number | null;
    humidity: number | null;
    precip: number | null;
    sunshine: number | null;
    rain: number | null;
    wind: number | null;
  };
  current: {
    temp: string;
    condition: string;
    wind: string;
    humidity: string;
    precip: string;
    sunshine: string;
    rain: string;
  };
  forecast: {
    day: string;
    temp: string;
    condition: string;
  };
  status: 'Ouvert' | 'Fermé';
}
