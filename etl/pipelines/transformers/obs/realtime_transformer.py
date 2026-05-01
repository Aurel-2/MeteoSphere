from datetime import datetime, timezone
import pandas as pd
from sqlalchemy import create_engine, text
from config import database
import traceback
import logging
import numpy as np

EXPECTED_COLUMNS = [
    "temp",
    "humidity",
    "wind_speed",
    "wind_gust",
    "wind_direction",
    "pressure",
    "precip_intensity",
]

# Mapping colonnes API Météo France -> colonnes internes
API_COLUMN_MAPPING = {
    "geo_id_insee": "station_code",
    "t": "temp",
    "u": "humidity",
    "ff": "wind_speed",
    "fxi10": "wind_gust",
    "dd": "wind_direction",
    "pres": "pressure",
    "rr_per": "precip_intensity",
}

class RealtimeTransformer:
    def __init__(self, logger=None):
        self.logger = logger or logging.getLogger(__name__)
        self.engine = create_engine(database.get_connection())

    # -------------------------
    # DB HELPERS
    # -------------------------
    def get_max_time(self) -> pd.Timestamp | None:
        try:
            with self.engine.connect() as conn:
                result = conn.execute(
                    text("SELECT MAX(observation_time) FROM observation_realtime")
                )
                raw = result.scalar()
            if raw is None:
                return None
            max_time = pd.Timestamp(str(raw))
            if max_time.tzinfo is None:
                max_time = max_time.tz_localize("UTC")
            else:
                max_time = max_time.tz_convert("UTC")
            max_time = max_time.as_unit("us")
            return max_time
        except Exception as e:
            self.logger.error(
                f"Failed to fetch max time: {e}\n{traceback.format_exc()}"
            )
            return None

    # -------------------------
    # TRANSFORM
    # -------------------------
    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        if df.empty:
            self.logger.warning("Empty dataframe received in transform")
            return df

        try:
            # 1. Renommage colonnes API -> colonnes internes
            df = df.rename(columns=API_COLUMN_MAPPING)
            # Supprimer les colonnes dupliquées après rename
            df = df.loc[:, ~df.columns.duplicated()]
            self.logger.info(f"Columns after rename: {list(df.columns)}")

            # 2. Conversion température Kelvin -> Celsius
            if "temp" in df.columns:
                df["temp"] = pd.to_numeric(df["temp"], errors="coerce") - 273.15

            # 3. Colonnes manquantes -> NaN
            missing_cols = [col for col in EXPECTED_COLUMNS if col not in df.columns]
            for col in missing_cols:
                self.logger.warning(f"Missing column detected: {col}")
                df[col] = np.nan

            # 4. Cast numérique
            for col in EXPECTED_COLUMNS:
                if col != "temp":  # déjà traité
                    df[col] = pd.to_numeric(df[col], errors="coerce")

            # 5. Datetime — UTC, résolution microseconde forcée
            if "reference_time" not in df.columns:
                raise ValueError("reference_time column missing in API response")
            df["observation_time"] = pd.to_datetime(
                df["reference_time"], errors="coerce", utc=True
            ).dt.as_unit("us")

            # created_at timezone-aware
            df["created_at"] = pd.Timestamp.now(tz="UTC")

            # 6. Nettoyage lignes invalides
            before = len(df)
            df = df.dropna(subset=["station_code", "observation_time"])
            after = len(df)
            if before != after:
                self.logger.warning(f"Dropped {before - after} invalid rows")

            # 7. Filtre incrémental
            max_time = self.get_max_time()
            self.logger.info(f"Incremental filter — max_time in DB: {max_time}")
            if max_time is not None:
                assert max_time.tzinfo is not None, "max_time is tz-naive — should never happen"
                mask = df["observation_time"] > max_time
                df = df[mask]

            # 8. Supprimer doublons
            df = df.drop_duplicates(subset=["station_code", "observation_time"])
            self.logger.info(f"{len(df)} rows after incremental filter")

            # 9. Data quality score
            df["data_quality"] = df[EXPECTED_COLUMNS].notna().sum(axis=1)

            return df

        except Exception as e:
            self.logger.error(
                f"Realtime transform failed: {e}\n{traceback.format_exc()}"
            )
            raise
