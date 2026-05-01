export interface PredictionResponse {
  id: number;
  date: string;
  temp: number | string | null;
  stationCode: string;
  stationName: string | null;
}