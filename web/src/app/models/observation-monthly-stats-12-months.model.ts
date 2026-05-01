export interface MonthlyStats12Months {
  indicateur: string;
  /** Libellé avec date (ex. "30.5 °C (août 2025)") — chaîne côté API */
  max: string;
  min: string;
  moyenne: number;
}
