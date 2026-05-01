
export interface ObservationDailyAggregatedDTO {
  day: string; // LocalDate sous forme de string ISO (ex: '2024-03-28')
  tempMean: number | null;
  tempMin: number | null;
  tempMax: number | null;
  precipTotal: number | null;
  windSpeedMean: number | null;
  windGustMax: number | null;
  humidityMean: number | null;
  humidityMin: number | null;
  humidityMax: number | null;
  hasSnow: boolean | null;
  hasFog: boolean | null;
  hasThunderstorm: boolean | null;
  hasHail: boolean | null;
  hasFrost: boolean | null;
  hasSnowCover: boolean | null;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
