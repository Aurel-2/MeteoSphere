from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from config import paths

WANTED_COLS = [
    "NUM_POSTE", "AAAAMMJJ", "TM", "TX", "TN", "RR", "FFM", "FXI",
    "UM", "UN", "UX", "INST", "UV_INDICEX", "HNEIGEF", "NEIGETOTX",
    "NEIG", "BROU", "ORAG", "GRELE", "GELEE", "VERGLAS", "SOLNEIGE"
]

RENAME_MAP = {
    "NUM_POSTE": "station_code",
    "AAAAMMJJ": "date",
    "TM": "temp_mean",
    "TX": "temp_max",
    "TN": "temp_min",
    "RR": "precip_total",
    "FFM": "wind_speed_mean",
    "FXI": "wind_gust_max",
    "UM": "humidity_mean",
    "UN": "humidity_min",
    "UX": "humidity_max",
    "NEIG": "has_snow",
    "BROU": "has_fog",
    "ORAG": "has_thunderstorm",
    "GRELE": "has_hail",
    "GELEE": "has_frost",
    "SOLNEIGE": "has_snow_cover",
}

NUMERIC_COLS = {"temp_mean", "temp_min", "temp_max", "precip_total", "wind_speed_mean", "wind_gust_max"}
INTEGER_COLS = {"humidity_mean", "humidity_min", "humidity_max"}
BOOLEAN_COLS = {"has_snow", "has_fog", "has_thunderstorm", "has_hail", "has_frost", "has_snow_cover"}

BATCH_SIZE = 100_000


# Transformateur des données quotidiennes brutes en format final nettoyé et typé (Parquet).
# Cette classe gère le renommage des colonnes techniques en noms explicites, la conversion des types
# (float, int, bool) et le filtrage des lignes invalides ou vides.

class DailyTransformer:
    def __init__(self, logger) -> None:
        self.input_data_file = paths.OBS_DAILY_MERGED
        self.output_data_file = paths.OBS_DAILY_FINAL
        Path(self.output_data_file).parent.mkdir(parents=True, exist_ok=True)
        self.logger = logger

    # Orchestre la transformation des données par lots (batches) pour optimiser l'utilisation de la mémoire.
    # Lit le fichier Parquet d'entrée, traite chaque lot via 'process_chunk' et écrit le résultat
    # progressivement dans le fichier de sortie final.
    def transform(self) -> None:
        log_context = {"file": str(self.input_data_file)}
        self.logger.info("Starting transformation", extra=log_context)

        try:
            parquet_schema = pq.read_schema(self.input_data_file)
            cols_to_read = [c for c in WANTED_COLS if c in parquet_schema.names]
            missing = set(WANTED_COLS) - set(cols_to_read)
            if missing:
                self.logger.warning("Some columns are missing from raw data",
                                    extra={"missing_columns": sorted(missing), "count": len(missing)})

            pf = pq.ParquetFile(self.input_data_file)
            writer = None
            initial_rows = 0
            output_rows = 0

            for batch in pf.iter_batches(batch_size=BATCH_SIZE, columns=cols_to_read):
                df = batch.to_pandas()
                del batch

                initial_rows += len(df)
                df = self.process_chunk(df)
                output_rows += len(df)

                table = pa.Table.from_pandas(df, preserve_index=False)
                del df

                if writer is None:
                    writer = pq.ParquetWriter(self.output_data_file, table.schema)
                writer.write_table(table)
                del table

            if writer:
                writer.close()

            self.logger.info(
                "Transformation finished successfully",
                extra={
                    **log_context,
                    "output_file": str(self.output_data_file),
                    "rows_processed": initial_rows,
                    "rows_output": output_rows,
                },
            )

        except Exception as e:
            self.logger.error("Transformation failed", extra={**log_context, "error": str(e)})
            raise

    # Applique les règles de nettoyage, de renommage et de conversion de types sur un bloc de données.
    # Processus détaillé :
    # Renommage des colonnes selon RENAME_MAP.
    # Conversion numérique (float32) pour les mesures météo.
    # Conversion en entiers signés (Int32/Int8) pour l'humidité et les indicateurs booléens.
    # Conversion de la colonne 'date' et suppression des lignes sans date valide.
    # Nettoyage des chaînes de caractères (strip) et suppression des lignes où toutes les valeurs sont nulles.
    def process_chunk(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.rename(columns=RENAME_MAP)
        null_stats: dict[str, int] = {}

        for col in NUMERIC_COLS & set(df.columns):
            s = pd.to_numeric(df[col], errors="coerce")
            df[col] = s.round(1).astype("float32")
            null_stats[col] = int(df[col].isna().sum())
            del s

        for col in INTEGER_COLS & set(df.columns):
            s = pd.to_numeric(df[col], errors="coerce")
            df[col] = s.astype("Int32")
            null_stats[col] = int(df[col].isna().sum())
            del s

        for col in BOOLEAN_COLS & set(df.columns):
            s = pd.to_numeric(df[col], errors="coerce")
            df[col] = s.map({1: 1, 0: 0}).astype("Int8")
            null_stats[col] = int(df[col].isna().sum())
            del s

        if "date" in df.columns:
            df["date"] = pd.to_datetime(df["date"], errors="coerce")
            missing_dates = int(df["date"].isna().sum())
            if missing_dates > 0:
                self.logger.warning("Rows dropped due to missing date", extra={"dropped_rows": missing_dates})
            df = df[df["date"].notna()]
            null_stats["date_errors"] = missing_dates

        if "station_code" in df.columns:
            df["station_code"] = df["station_code"].astype("string").str.strip()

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
                self.logger.warning("Rows dropped because all value columns are null", extra={"dropped_rows": dropped})

        return df.reset_index(drop=True)
