import argparse
import datetime as dt
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

try:
    from scripts.training import add_lags, add_rolling, prepare_features
except ImportError:
    from training import add_lags, add_rolling, prepare_features

from config.database import get_connection
from config.logger import configure_logger
from config.paths import LGBM_MODEL_PATH


logger = configure_logger("prediction")

BASE_COLS = [
    "temp_mean",
    "temp_max",
    "temp_min",
    "humidity_mean",
    "humidity_max",
    "humidity_min",
    "wind_speed_mean",
    "wind_gust_max",
    "precip_total",
]
DEFAULT_LOOKBACK_DAYS = 14
LAG_PERIODS = [1, 7]
ROLLING_WINDOW = 7


def get_data(reference_date: dt.date, lookback_days: int) -> pd.DataFrame:
    start_date = reference_date - dt.timedelta(days=lookback_days)
    query = """
         SELECT station_code, date, temp_mean, temp_max, temp_min,
             humidity_mean, humidity_max, humidity_min,
             wind_speed_mean, wind_gust_max, precip_total
        FROM observation_daily
        WHERE date BETWEEN %s AND %s
        ORDER BY station_code, date
    """
    df = pd.read_sql(query, get_connection(), params=(start_date, reference_date))
    logger.info("Retrieved %s rows between %s and %s", len(df), start_date, reference_date)
    return df


def load_model(model_path: str | Path = LGBM_MODEL_PATH):
    artifacts = joblib.load(model_path)
    if not isinstance(artifacts, dict) or "model" not in artifacts or "features" not in artifacts:
        raise ValueError(f"Invalid model artifact at {model_path}")

    return artifacts["model"], artifacts["features"], artifacts.get("station_code_categories")


def build_features(data: pd.DataFrame, station_categories=None) -> pd.DataFrame:
    prepared = prepare_features(data, station_categories=station_categories)
    prepared = add_lags(prepared, BASE_COLS, LAG_PERIODS)
    prepared = add_rolling(prepared, BASE_COLS, ROLLING_WINDOW)
    return prepared


def save_data_db(station_codes, prediction_values, forecast_date: dt.date) -> int:
    database = get_connection()
    result = pd.DataFrame(
        {
            "station_code": station_codes,
            "temp_pred": np.asarray(prediction_values),
            "date": forecast_date,
        }
    )

    result.to_sql("temp_predict", database, if_exists="append", index=False)
    return len(result)


def predict_daily(run_date: dt.date | None = None, lookback_days: int = DEFAULT_LOOKBACK_DAYS, model_path: str | Path = LGBM_MODEL_PATH) -> int:
    run_date = run_date or dt.date.today()
    reference_date = run_date - dt.timedelta(days=1)
    forecast_date = run_date + dt.timedelta(days=1)

    data = get_data(reference_date, lookback_days)
    if data.empty:
        logger.warning("No data available up to %s", reference_date)
        return 0

    model, features, station_categories = load_model(model_path)
    raw_data = data.copy()
    raw_data["date"] = pd.to_datetime(raw_data["date"])
    prepared = build_features(raw_data, station_categories=station_categories)

    anchor_mask = raw_data["date"].dt.normalize() == pd.Timestamp(reference_date)
    anchor_rows = prepared[anchor_mask].copy()
    if anchor_rows.empty:
        latest_dates = raw_data.groupby("station_code")["date"].transform("max")
        anchor_mask = raw_data["date"] == latest_dates
        anchor_rows = prepared[anchor_mask].copy()
        logger.warning("No rows found for %s, using latest available date per station", reference_date)

    if anchor_rows.empty:
        raise ValueError("No rows available after feature engineering.")

    missing_features = [feature for feature in features if feature not in anchor_rows.columns]
    if missing_features:
        raise ValueError(f"Missing model features in prediction frame: {', '.join(missing_features)}")

    predictions = model.predict(anchor_rows[features])
    count = save_data_db(raw_data.loc[anchor_mask, "station_code"].to_numpy(), predictions, forecast_date)
    logger.info("Saved %s predictions for %s", count, forecast_date)
    return count


def parse_run_date(raw_value: str) -> dt.date:
    return dt.date.fromisoformat(raw_value)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate the daily temperature forecast.")
    parser.add_argument("--run-date", type=parse_run_date, default=None, help="Date of the run, defaults to today.")
    parser.add_argument("--lookback-days", type=int, default=DEFAULT_LOOKBACK_DAYS, help="History window used to rebuild the features.")
    parser.add_argument("--model-path", type=Path, default=LGBM_MODEL_PATH, help="Path to the saved LightGBM artifact.")
    args = parser.parse_args()

    predict_daily(run_date=args.run_date, lookback_days=args.lookback_days, model_path=args.model_path)


if __name__ == "__main__":
    main()