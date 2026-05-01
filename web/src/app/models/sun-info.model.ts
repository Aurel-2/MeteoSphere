export interface NearbyRegion {
  name: string;
  temp: number;
  tempMax?: number;
  tempMin?: number;
  feelsLike?: number;
}

export interface SunInfo {
  regionName: string;
  lastObservationDate: string;
  currentLocalTime: string;
  sunrise: string;
  sunset: string;
  sunState: string;
  nearbyRegions: NearbyRegion[];
}
