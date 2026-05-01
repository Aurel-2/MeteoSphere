from pathlib import Path

import pandas as pd
import pyarrow.parquet as pq

from config import paths

WANTED_COLS = [
    "NUM_POSTE", "AAAAMM", "TX", "TN", "TMM", "TXAB", "TNAB",
    "NBJTX30", "NBJTX35", "NBJGELEE", "NBJTN5", "RR", "RRAB", "NBJRR1", "NBJRR10",
    "NBJRR30", "FXIAB", "NBJFF10", "NBJFF16", "HNEIGEFTOT", "HNEIGEFAB", "NBJNEIG",
    "NEIGETOTAB", "NBJNEIGETOT10", "INST", "NBSIGMA0", "UMM", "NBJBROU", "NBJORAG", "NBJGREL"
]

RENAME_MAP = {
    "NUM_POSTE": "station_code",
    "AAAAMM": "date",
    "TX": "temp_max_mean",
    "TN": "temp_min_mean",
    "TMM": "temp_mean",
    "TXAB": "temp_abs_max",
    "TNAB": "temp_abs_min",
    "NBJTX30": "days_temp_max_30",
    "NBJTX35": "days_temp_max_35",
    "NBJGELEE": "days_frost",
    "NBJTN5": "days_hard_frost",
    "RR": "precip_total",
    "RRAB": "precip_max_day",
    "NBJRR1": "days_rain",
    "NBJRR10": "days_rain_10mm",
    "NBJRR30": "days_rain_30mm",
    "FXIAB": "wind_max_force",
    "NBJFF10": "days_wind_10",
    "NBJFF16": "days_wind_strong",
    "HNEIGEFTOT": "snow_fresh_total",
    "HNEIGEFAB": "snow_fresh_max",
    "NBJNEIG": "days_snow",
    "NEIGETOTAB": "snow_depth_max",
    "NBJNEIGETOT10": "days_snow_cover_10",
    "INST": "sunshine_hours",
    "NBSIGMA0": "days_no_sunshine",
    "UMM": "humidity_mean",
    "NBJBROU": "days_fog",
    "NBJORAG": "days_thunderstorm",
    "NBJGREL": "days_hail",
}

INTEGER_COLS = {
    "days_temp_max_30", "days_temp_max_35",
    "days_frost", "days_hard_frost",
    "days_rain", "days_rain_10mm", "days_rain_30mm",
    "days_wind_10", "days_wind_strong",
    "days_snow", "days_snow_cover_10",
    "sunshine_hours", "days_no_sunshine", "humidity_mean",
    "days_fog", "days_thunderstorm", "days_hail",
}


# Transformateur des données mensuelles brutes en format final nettoyé et typé (Parquet).
# Contrairement au transformer quotidien, celui-ci traite l'ensemble du fichier en une seule fois
# car le volume des données mensuelles est nettement moins important.
class MonthlyTransformer:
    def __init__(self, logger) -> None:
        self.input_data_file = paths.OBS_MONTHLY_MERGED
        self.output_data_file = paths.OBS_MONTHLY_FINAL
        Path(self.output_data_file).parent.mkdir(parents=True, exist_ok=True)
        self.logger = logger

    # Exécute la transformation complète des données mensuelles (lecture, renommage, typage et nettoyage).
    # Processus détaillé :
    # Lecture sélective des colonnes Parquet.
    # Renommage des colonnes techniques en noms lisibles.
    # Conversion des compteurs de jours (ex: NBJGELEE) en format 'Int64' (entiers autorisant les nulls).
    # Reconstruction de la date complète (ajoute le '01' au format AAAAMM) pour conversion en objet datetime.
    # Nettoyage des colonnes textes et suppression des lignes vides de valeurs météo.
    def transform(self) -> None:
        log_context = {"file": str(self.input_data_file)}
        self.logger.info("Starting transformation", extra=log_context)

        try:
            parquet_cols = pq.read_schema(self.input_data_file).names
            cols_to_read = [c for c in WANTED_COLS if c in parquet_cols]
            missing = set(WANTED_COLS) - set(cols_to_read)
            if missing:
                self.logger.warning("Some columns are missing from raw data",
                                    extra={"missing_columns": sorted(missing), "count": len(missing)}, )

            df = pd.read_parquet(self.input_data_file, columns=cols_to_read)
            initial_rows = len(df)

            df.rename(columns=RENAME_MAP, inplace=True)

            null_stats: dict[str, int] = {}
            int_cols_present = INTEGER_COLS & set(df.columns)
            for col in int_cols_present:
                df[col] = pd.to_numeric(df[col], errors="coerce").astype("Int64")
                null_stats[col] = int(df[col].isna().sum())

            if "date" in df.columns:
                df["date"] = pd.to_datetime(
                    df["date"].astype(str).str.cat(["01"] * len(df)),
                    format="%Y%m%d",
                    errors="coerce",
                )
                null_stats["date_errors"] = int(df["date"].isna().sum())

            if "station_code" in df.columns:
                df["station_code"] = df["station_code"].astype("string")

            self.logger.info("Types conversion complete", extra={"null_stats": null_stats})

            key_cols = {"station_code", "date"}
            value_cols = [c for c in df.columns if c not in key_cols]
            if value_cols:
                str_cols = df[value_cols].select_dtypes(include="object").columns
                if len(str_cols):
                    df[str_cols] = df[str_cols].apply(lambda s: s.str.strip().replace("", pd.NA))

                mask_all_null = df[value_cols].isna().all(axis=1)
                dropped = int(mask_all_null.sum())
                if dropped:
                    df = df.loc[~mask_all_null].reset_index(drop=True)
                    self.logger.warning("Rows dropped because all value columns are null",
                                        extra={"dropped_rows": dropped})

            df.to_parquet(self.output_data_file, index=False)
            self.logger.info(
                "Transformation finished successfully",
                extra={
                    **log_context,
                    "output_file": str(self.output_data_file),
                    "rows_processed": initial_rows,
                    "columns_count": len(df.columns),
                },
            )

        except Exception as e:
            self.logger.error("Transformation failed", extra={**log_context, "error": str(e)})
            raise