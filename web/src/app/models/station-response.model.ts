export interface StationResponse {
  id: number;
  name: string;
  stationCode: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  deptCode?: string;
  startDate?: string;
  endDate?: string;
}
