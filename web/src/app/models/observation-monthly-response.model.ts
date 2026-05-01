export interface ObservationMonthlyResponse {
  id: number;
  date: string; // Format: YYYY-MM

  tempMaxMean: number;
  tempMinMean: number;
  tempMean: number;
  tempAbsMax: number;
  tempAbsMin: number;

  daysTempMax30: number;
  daysTempMax35: number;
  daysFrost: number;
  daysHardFrost: number;

  precipTotal: number;
  precipMaxDay: number;
  daysRain: number;
  daysRain10mm: number;
  daysRain30mm: number;

  windMaxForce: number;
  daysWind10: number;
  daysWindStrong: number;

  snowFreshTotal: number;
  snowFreshMax: number;
  daysSnow: number;
  snowDepthMax: number;
  daysSnowCover10: number;

  sunshineHours: number;
  daysNoSunshine: number;

  humidityMean: number;

  daysFog: number;
  daysThunderstorm: number;
  daysHail: number;

  stationCode: string;
  stationName: string;
}
