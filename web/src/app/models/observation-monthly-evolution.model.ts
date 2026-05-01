export interface ObservationMonthlyEvolutionDTO {
  annee: number; // Année
  mois: number; // Numéro du mois
  moisNom: string; // Nom du mois
  temperaturemaxmoyenne: number; // Température maximale moyenne
  temperatureminmoyenne: number; // Température minimale moyenne
  temperaturemoyenne: number; // Température moyenne
  precipitationmoyenne: number; // Précipitation moyenne
  ventmaxmoyen: number; // Vent maximal moyen
  humiditemoyenne: number; // Humidité moyenne
  ensoleillementmoyen: number; // Ensoleillement moyen
  nbmois: number; // Nombre de mois
}
