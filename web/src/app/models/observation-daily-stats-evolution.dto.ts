export interface ObservationDailyStatsEvolutionDTO {
  day: string; // ISO date string
  tempMean: number;
  maxTempDay: number;
  minTempDay: number;
  recordMax: number;
  recordMin: number;
  precipTotal: number;
  windSpeedMean: number;
  windGustMax: number;
  humidityMean: number;
  isRecordHot: boolean;
  isRecordCold: boolean;
}
