/** Mois anglais (API / locale DB) → français — filet de sécurité si la chaîne n’est pas déjà localisée */
const EN_TO_FR_MONTH: ReadonlyArray<[string, string]> = [
  ['January', 'janvier'],
  ['February', 'février'],
  ['March', 'mars'],
  ['April', 'avril'],
  ['May', 'mai'],
  ['June', 'juin'],
  ['July', 'juillet'],
  ['August', 'août'],
  ['September', 'septembre'],
  ['October', 'octobre'],
  ['November', 'novembre'],
  ['December', 'décembre'],
];

/**
 * Remplace les noms de mois anglais et les dates (yyyy-mm-dd) entre parenthèses par un affichage FR.
 */
export function localizeWeatherDisplayText(value: string | null | undefined): string {
  if (value == null || value === '') {
    return '';
  }
  let out = value;
  for (const [en, fr] of EN_TO_FR_MONTH) {
    out = out.replace(new RegExp(en, 'gi'), fr);
  }
  out = out.replace(/\((\d{4})-(\d{2})-(\d{2})\)/g, '($3/$2/$1)');
  return out;
}
