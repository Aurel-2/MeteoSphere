import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv

ROOT: Final[Path] = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

# Data directories
DATA_DIR: Final[Path] = ROOT / "data"
LOG_DIR: Final[Path] = ROOT / "logs"
MODELS_DIR: Final[Path] = ROOT / "models"

DATA_DIR.mkdir(parents=True, exist_ok=True)
LOG_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

# Specific files
DAILY_DATA_PATH: Final[Path] = DATA_DIR / "daily_data.parquet"
LGBM_MODEL_PATH: Final[Path] = MODELS_DIR / "lgbm_meteo.pkl"


