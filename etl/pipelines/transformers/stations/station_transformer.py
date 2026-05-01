from pathlib import Path

import pandas as pd

from config import paths


# Transformateur des données de stations : nettoyage, conversion de types et enrichissement des alias.
# Cette étape prépare les données des stations (codes, noms, coordonnées) avant leur insertion
class StationTransformer:
    def __init__(self, logger) -> None:
        self.input_data_file = paths.STATION_MERGED
        self.output_data_file = paths.STATION_FINAL
        Path(self.output_data_file).parent.mkdir(parents=True, exist_ok=True)
        self.logger = logger

    # Convertit les colonnes de dates et normalise les codes de départements.
    # Un correctif spécifique est appliqué pour Mayotte (code 985 vers 976) pour alignement
    # avec les standards géographiques actuels de l'INSEE.
    def conversion_type(self, df: pd.DataFrame) -> pd.DataFrame:
        log_context = {"step": "conversion_type"}
        mayotte_number = len(df[df["dept_code"].astype(str) == "985"])
        if mayotte_number > 0:
            self.logger.info("Applying Mayotte dept_code fix", extra={**log_context, "fix": "985_to_976", "count": mayotte_number})

        df["start_date"] = pd.to_datetime(df["start_date"], errors="coerce")
        df["end_date"] = pd.to_datetime(df["end_date"], errors="coerce")
        df["station_code"] = df["station_code"].astype(str)
        df["dept_code"] = df["dept_code"].astype(str).replace("985", "976")
        invalid_dates = df["start_date"].isna().sum()
        if invalid_dates > 0:
            self.logger.warning("Found invalid start dates", extra={**log_context, "invalid_count": int(invalid_dates)})

        return df

    # Remplace les alias manquants par le nom officiel de la station.
    # Cela permet d'avoir toujours un nom d'affichage (alias) disponible même si l'API
    # ne fournit pas de nom court ou alternatif pour la station.
    def replace_empty_alias(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        empty_alias_count = len(df[df["alias"].isna() | (df["alias"] == "")])
        df["alias"] = df["alias"].replace("", pd.NA).fillna(df["name"])
        self.logger.info("Alias gap-filling complete", extra={"step": "alias_fix", "filled_count": empty_alias_count})
        return df

    # Orchestre la lecture, les étapes de nettoyage/conversion et l'écriture du fichier final.
    # Utilise la méthode 'pipe' de Pandas pour enchaîner proprement les transformations
    # fonctionnelles (conversion_type, replace_empty_alias).
    def transform(self):
        log_context = {"file": str(self.input_data_file)}
        self.logger.info("Starting station transformation", extra=log_context)
        try:
            raw_stations = pd.read_parquet(self.input_data_file)
            initial_count = len(raw_stations)
            clean_stations = raw_stations.pipe(self.conversion_type).pipe(self.replace_empty_alias)
            clean_stations.to_parquet(self.output_data_file, index=False)
            self.logger.info(
                "Station transformation finished",
                extra={
                    **log_context,
                    "rows_processed": initial_count,
                    "final_file": str(self.output_data_file)
                }
            )
        except Exception as e:
            self.logger.error("Station transformation failed", extra={**log_context, "error": str(e)})
            raise
