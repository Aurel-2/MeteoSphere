export interface ObservationMonthlyAvg {

  lastDate: string;

  avgTempMaxMean: number;
  avgTempMinMean: number;
  avgTempMean: number;
  avgTempAbsMax: number;
  avgTempAbsMin: number;

  avgDaysTempMax30: number;
  avgDaysTempMax35: number;
  avgDaysFrost: number;
  avgDaysHardFrost: number;

  avgPrecipTotal: number;
  avgPrecipMaxDay: number;
  avgDaysRain: number;
  avgDaysRain10mm: number;
  avgDaysRain30mm: number;

  avgWindMaxForce: number;
  avgDaysWind10: number;
  avgDaysWindStrong: number;

  avgSnowFreshTotal: number;
  avgSnowFreshMax: number;
  avgDaysSnow: number;
  avgSnowDepthMax: number;
  avgDaysSnowCover10: number;

  avgSunshineHours: number;
  avgDaysNoSunshine: number;

  avgHumidityMean: number;

  avgDaysFog: number;
  avgDaysThunderstorm: number;
  avgDaysHail: number;
}
