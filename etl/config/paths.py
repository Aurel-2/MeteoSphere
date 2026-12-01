import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv

ROOT: Final[Path] = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

# Data directories
BASE_DIR: Final[Path] = ROOT / "data"
LOG_DIR: Final[Path] = ROOT / "logs"
RAW_DIR: Final[Path] = BASE_DIR / "raw"
STAGING_DIR: Final[Path] = BASE_DIR / "staging"
CLEAN_DIR: Final[Path] = BASE_DIR / "clean"

for d in (BASE_DIR, RAW_DIR, STAGING_DIR, CLEAN_DIR, LOG_DIR):
    d.mkdir(parents=True, exist_ok=True)

# Départements
DEPARTMENT: Final[Path] = RAW_DIR / "department.geojson"

# Stations
STATION_ID: Final[Path] = RAW_DIR / "stations" / "station_id.json"
STATION_MERGED: Final[Path] = STAGING_DIR / "station_merged.parquet"
STATION_FINAL: Final[Path] = CLEAN_DIR / "station_clean.parquet"

# Observations
OBS_MONTHLY_MERGED: Final[Path] = STAGING_DIR / "obs_monthly_merged.parquet"
OBS_MONTHLY_FINAL: Final[Path] = CLEAN_DIR / "obs_monthly_clean.parquet"
OBS_DAILY_MERGED = STAGING_DIR / "obs_daily_merged.parquet"  # dossier
OBS_DAILY_FINAL: Final[Path] = CLEAN_DIR / "obs_daily_clean.parquet"

# API Configuration
API_KEY: Final[str] = os.environ["API_KEY"]
API_GROUND_LIST: Final[str] = "https://public-api.meteofrance.fr/public/DPClim/v1/liste-stations/quotidienne"
API_GROUND_INFO: Final[str] = "https://public-api.meteofrance.fr/public/DPClim/v1/information-station"
API_RESOURCES_DATAGOUV: Final[str] = "https://tabular-api.data.gouv.fr/api/resources/"
API_MONTHLY: Final[str] = "https://www.data.gouv.fr/api/1/datasets/donnees-climatologiques-de-base-mensuelles/"
API_DAILY: Final[str] = "https://www.data.gouv.fr/api/1/datasets/donnees-climatologiques-de-base-quotidiennes/"
