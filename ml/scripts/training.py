import numpy as np
import pandas as pd
import lightgbm as lgb
import joblib

from config.logger import configure_logger
from config.paths import DAILY_DATA_PATH, LGBM_MODEL_PATH

logger = configure_logger("training")


def prepare_features(df: pd.DataFrame, station_categories=None) -> pd.DataFrame:
    logger.debug("Preparing features...")
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values(['station_code', 'date']).reset_index(drop=True)

    df['day'] = df['date'].dt.day
    df['month'] = df['date'].dt.month
    df['year'] = df['date'].dt.year

    df['weekday'] = df['date'].dt.weekday
    df['dayofyear'] = df['date'].dt.dayofyear
    df['weekofyear'] = df['date'].dt.isocalendar().week.astype('int16')

    if station_categories is None:
        df['station_code'] = df['station_code'].astype('category')
        station_categories = list(df['station_code'].cat.categories)
    else:
        df['station_code'] = pd.Categorical(df['station_code'], categories=station_categories)

    df.attrs['station_code_categories'] = station_categories
    df['station_code'] = df['station_code'].cat.codes.astype('int32')

    df['sin_doy'] = np.sin(2 * np.pi * df['dayofyear'] / 365)
    df['cos_doy'] = np.cos(2 * np.pi * df['dayofyear'] / 365)

    logger.debug(f"Features prepared. Shape: {df.shape}")
    return df


def add_lags(data: pd.DataFrame, cols: list[str], lags: list[int]) -> pd.DataFrame:
    logger.debug(f"Adding lags: {lags} for columns: {cols}")
    for c in cols:
        for lag in lags:
            data[f"{c}_lag_{lag}"] = data.groupby('station_code', observed=False)[c].shift(lag)
    return data


def add_rolling(data: pd.DataFrame, cols: list[str], window: int) -> pd.DataFrame:
    logger.debug(f"Adding rolling window of {window} for columns: {cols}")
    for c in cols:
        data[f"{c}_rolling_{window}"] = (
            data.groupby('station_code', observed=False)[c]
            .transform(lambda series: series.shift(1).rolling(window).mean())
        )
    return data


def train_model(device, train_data, valid_data):
    logger.info(f"Training LightGBM model on {device.upper()}...")

    params = {
        'objective': 'regression',
        'boosting_type': 'gbdt',
        'metric': 'rmse',
        'device_type': device,
        'learning_rate': 0.03,
        'num_leaves': 100,
        'max_depth': -1,
        'feature_fraction': 0.8,
        'bagging_fraction': 0.7,
        'bagging_freq': 5,
        'min_data_in_leaf': 20,
        'lambda_l1': 0.1,
        'lambda_l2': 0.1,
        'verbosity': -1,
        'n_jobs': -1
    }

    if device == "gpu": params.update({'max_bin': 255,'subsample_for_bin': 200000 })

    model = lgb.train(
        params,
        train_data,
        num_boost_round=2500,
        valid_sets=[train_data, valid_data],
        valid_names=['train', 'valid'],
        callbacks=[ lgb.early_stopping(stopping_rounds=100), lgb.log_evaluation(period=100)]
    )

    return model

if __name__ == "__main__":
    logger.info("Starting training pipeline...")

    try:
        # Load data
        logger.info(f"Loading data from {DAILY_DATA_PATH}...")
        df = pd.read_parquet(DAILY_DATA_PATH)
        logger.info(f"Loaded {len(df)} rows.")

        base_cols = [
            "temp_mean", "temp_max", "temp_min",
            "humidity_mean", "humidity_max", "humidity_min",
            "wind_speed_mean", "wind_gust_max", "precip_total"
        ]

        # Feature engineering
        df = prepare_features(df)
        station_code_categories = df.attrs.get('station_code_categories', [])
        df = add_lags(df, base_cols, [1, 7])
        df = add_rolling(df, base_cols, 7)

        # Target (J+1)
        df['target_temp'] = df.groupby('station_code', observed=False)['temp_mean'].shift(-1)

        # Cleaning
        initial_len = len(df)

        df = df.dropna().reset_index(drop=True)

        logger.info(
            f"Dropped rows with NaN. Remaining: {len(df)} "
            f"(Dropped {initial_len - len(df)})"
        )

        # Train / Test split
        split_date = df['date'].max() - pd.DateOffset(years=4)
        logger.info(f"Splitting data at {split_date}")

        train_df = df[df['date'] < split_date]
        test_df = df[df['date'] >= split_date]

        if train_df.empty or test_df.empty:
            raise ValueError("Not enough data to train the model")

        logger.info(f"Train size: {len(train_df)}, Test size: {len(test_df)}")

        # Features
        exclude_cols = ['date', 'target_temp']
        features = [c for c in df.columns if c not in exclude_cols]

        # LightGBM datasets
        lgbtrain = lgb.Dataset(train_df[features], label=train_df['target_temp'])
        lgbtest = lgb.Dataset(test_df[features], label=test_df['target_temp'])

        # Training
        try:
            model = train_model("gpu", lgbtrain, lgbtest)
        except Exception as e:
            logger.warning(f"GPU training failed: {e}")
            model = train_model("cpu", lgbtrain, lgbtest)

        # Summary
        final_rmse = model.best_score['valid']['rmse']
        logger.info(f"Training completed. Best RMSE: {final_rmse}")

        # Save model
        artifacts = {'model': model,'features': features}
        if station_code_categories:
            artifacts['station_code_categories'] = station_code_categories

        logger.info(f"Saving model to {LGBM_MODEL_PATH}...")
        joblib.dump(artifacts, LGBM_MODEL_PATH)
        logger.info(f"Training pipeline finished successfully with RMSE {final_rmse} .")

    except Exception as e:
        logger.error("Error during training pipeline", exc_info=True)
        raise