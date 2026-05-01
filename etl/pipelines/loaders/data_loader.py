from io import StringIO
from uuid import uuid4

import pandas as pd
import pyarrow.parquet as pq
from sqlalchemy import create_engine, text

BATCH_SIZE = 300_000


# Gère le chargement des données Parquet dans la base de données PostgreSQL.
# Utilise la commande COPY de PostgreSQL pour des performances d'insertion massives
# et valide l'intégrité référentielle en filtrant les stations inconnues.
class DataLoader:
    def __init__(self, connection_string, logger):
        self.engine = create_engine(connection_string)
        self.logger = logger

    # Charge les données des stations dans la table correspondante.
    def load_stations(self, file_path):
        self.logger.info(f"Loading station data: {file_path}", extra={"table": "station"})
        columns = ["station_code", "name", "alias", "latitude", "longitude", "altitude", "start_date", "end_date",
                   "dept_code"]
        self.load_file(file_path, "station", columns)

    # Charge les données d'observations mensuelles.
    def load_monthly(self, file_path):
        self.logger.info(f"Loading monthly data: {file_path}", extra={"table": "observation_monthly"})
        columns = [
            "station_code", "date",
            "temp_max_mean", "temp_min_mean", "temp_mean",
            "temp_abs_max", "temp_abs_min", "days_temp_max_30", "days_temp_max_35",
            "days_frost", "days_hard_frost", "precip_total", "precip_max_day",
            "days_rain", "days_rain_10mm", "days_rain_30mm", "wind_max_force",
            "days_wind_10", "days_wind_strong", "snow_fresh_total", "snow_fresh_max",
            "days_snow", "snow_depth_max", "days_snow_cover_10", "sunshine_hours",
            "days_no_sunshine", "humidity_mean", "days_fog", "days_thunderstorm", "days_hail",
        ]
        self.load_obs(file_path, "observation_monthly", columns)

    # Charge les données d'observations quotidiennes par lots (chunks).
    def load_daily(self, file_path):
        self.logger.info(f"Loading daily data: {file_path}", extra={"table": "observation_daily"})
        columns = [
            "station_code", "date",
            "temp_mean", "temp_max", "temp_min",
            "precip_total", "wind_speed_mean", "wind_gust_max",
            "humidity_mean", "humidity_max", "humidity_min",
            "has_snow", "has_fog", "has_thunderstorm",
            "has_hail", "has_frost", "has_snow_cover"
        ]
        self.load_obs_chunked(file_path, "observation_daily", columns)

    # Méthode pour charger des observations après filtrage des stations.
    # Récupère d'abord les stations valides en base puis supprime les observations
    # dont le code station n'existe pas pour éviter les erreurs de clé étrangère.
    def load_obs(self, file_path, table_name, columns):
        df = pd.read_parquet(file_path)
        valid_stations = self.get_valid_stations()
        initial_count = len(df)
        df = df[df["station_code"].isin(valid_stations)]

        ignored = initial_count - len(df)
        if ignored:
            self.logger.warning(f"{ignored} lines ignored (invalid station)",
                                extra={"table": table_name, "ignored_rows": ignored}, )

        self.load_dataframe(df, table_name, columns)

    # Charge les fichiers d'observations par lots pour éviter de saturer la RAM.
    def load_obs_chunked(self, file_path, table_name, columns):
        valid_stations = self.get_valid_stations()
        pf = pq.ParquetFile(file_path)

        total_initial = 0
        total_ignored = 0
        total_inserted = 0
        total_skipped_existing = 0
        total_collapsed_duplicates = 0

        for batch in pf.iter_batches(batch_size=BATCH_SIZE, columns=columns):
            df = batch.to_pandas()
            del batch

            initial_count = len(df)
            total_initial += initial_count

            df = df[df["station_code"].isin(valid_stations)]
            ignored = initial_count - len(df)
            total_ignored += ignored

            if df.empty:
                del df
                continue

            insert_stats = self.insert_dataframe(df, table_name, columns)
            if isinstance(insert_stats, dict):
                total_inserted += insert_stats.get("inserted_rows", 0)
                total_skipped_existing += insert_stats.get("conflict_skipped_rows", 0)
                total_collapsed_duplicates += insert_stats.get("input_duplicate_rows", 0)
            else:
                total_inserted += len(df)
            del df

        if total_ignored:
            self.logger.warning(f"{total_ignored} lines ignored (invalid station)",
                                extra={"table": table_name, "ignored_rows": total_ignored}, )

        if total_collapsed_duplicates:
            self.logger.warning(
                f"{total_collapsed_duplicates} duplicate input lines collapsed before insert",
                extra={"table": table_name, "collapsed_duplicate_rows": total_collapsed_duplicates},
            )

        if total_skipped_existing:
            self.logger.info(
                f"{total_skipped_existing} lines skipped (already present)",
                extra={"table": table_name, "skipped_existing_rows": total_skipped_existing},
            )

        self.logger.info(
            "load_obs_chunked complete",
            extra={
                "table": table_name,
                "rows_read": total_initial,
                "rows_inserted": total_inserted,
                "rows_skipped_existing": total_skipped_existing,
                "rows_collapsed_duplicates": total_collapsed_duplicates,
            },
        )

    # Récupère l'ensemble des codes de stations déjà présents en base pour validation lors du chargement.
    def get_valid_stations(self):
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text("SELECT station_code FROM station"))
                return set(row[0] for row in result)
        except Exception as e:
            self.logger.error(f"Failed to fetch valid stations: {e}", extra={"step": "validation"})
            return set()

    # Lit un fichier Parquet et insère son contenu dans une table.
    def load_file(self, file_path, table_name, columns):
        df = pd.read_parquet(file_path)
        self.load_dataframe(df, table_name, columns)

    # Valide la présence des colonnes requises avant de procéder à l'insertion.
    def load_dataframe(self, df, table_name, columns):
        log_context = {"table": table_name, "row_count": len(df)}

        if df.empty:
            msg = f"No data to insert into {table_name}"
            self.logger.error(msg, extra=log_context)
            raise ValueError(msg)

        missing_cols = [col for col in columns if col not in df.columns]
        if missing_cols:
            msg = f"Missing columns {missing_cols} for table {table_name}"
            self.logger.error(msg, extra={"table": table_name, "missing_columns": missing_cols})
            raise ValueError(msg)

        df = df[columns]
        return self.insert_dataframe(df, table_name, columns)

    def get_conflict_columns(self, table_name):

        conflict_map = {
            "station": ["station_code"],
            "observation_monthly": ["station_code", "date"],
            "observation_daily": ["station_code", "date"],
        }
        return conflict_map.get(table_name)

    def copy_into_table(self, cursor, df, table_name, columns):
        buffer = StringIO()
        df.to_csv(buffer, index=False, header=False, sep="\t", na_rep="\\N")
        buffer.seek(0)
        columns_str = ", ".join(columns)
        sql = f"COPY {table_name} ({columns_str}) FROM STDIN WITH (FORMAT TEXT, DELIMITER '\t', NULL '\\N')"
        cursor.copy_expert(sql, buffer)

    def upsert_dataframe(self, cursor, df, table_name, columns, conflict_columns):
        temp_table = f"tmp_{table_name}_{uuid4().hex[:8]}"
        dedup_table = f"{temp_table}_dedup"
        columns_str = ", ".join(columns)
        conflict_str = ", ".join(conflict_columns)

        cursor.execute(
            f"""
            CREATE TEMP TABLE {temp_table} ON COMMIT DROP AS
            SELECT {columns_str}
            FROM {table_name}
            WHERE FALSE
            """
        )
        self.copy_into_table(cursor, df, temp_table, columns)

        cursor.execute(
            f"""
            CREATE TEMP TABLE {dedup_table} ON COMMIT DROP AS
            SELECT DISTINCT ON ({conflict_str}) {columns_str}
            FROM {temp_table}
            ORDER BY {conflict_str}, ctid DESC
            """
        )

        cursor.execute(f"SELECT COUNT(*) FROM {dedup_table}")
        unique_rows = cursor.fetchone()[0] or 0

        cursor.execute(
            f"""
            INSERT INTO {table_name} ({columns_str})
            SELECT {columns_str}
            FROM {dedup_table}
            ON CONFLICT ({conflict_str}) DO NOTHING
            """
        )
        inserted_rows = max(0, cursor.rowcount)

        input_duplicate_rows = max(0, len(df) - unique_rows)
        conflict_skipped_rows = max(0, unique_rows - inserted_rows)
        return {
            "inserted_rows": inserted_rows,
            "updated_rows": 0,
            "conflict_skipped_rows": conflict_skipped_rows,
            "input_duplicate_rows": input_duplicate_rows,
        }

    # Réalise l'insertion massive (bulk insert) ultra-rapide.
    # Processus détaillé :
    # Conversion du DataFrame en flux CSV (StringIO) avec séparateur Tab et format NULL PostgreSQL (\N).
    # Utilisation de la méthode 'copy_expert' sur le curseur natif Psycopg2.
    # Exécution de la commande SQL 'COPY FROM STDIN' qui bypass le parseur SQL.
    def insert_dataframe(self, df, table_name, columns):
        log_context = {"table": table_name, "row_count": len(df)}
        self.logger.info(f"Inserting rows into {table_name}", extra=log_context)
        conn = self.engine.raw_connection()
        try:
            cursor = conn.cursor()
            conflict_columns = self.get_conflict_columns(table_name)

            if conflict_columns:
                insert_stats = self.upsert_dataframe(cursor, df, table_name, columns, conflict_columns)
            else:
                self.copy_into_table(cursor, df, table_name, columns)
                insert_stats = {
                    "inserted_rows": len(df),
                    "updated_rows": 0,
                    "conflict_skipped_rows": 0,
                    "input_duplicate_rows": 0,
                }

            if conn.notices:
                for notice in conn.notices:
                    self.logger.warning(f"DB notice: {notice.strip()}", extra=log_context)
                conn.notices.clear()
            conn.commit()

            if insert_stats["conflict_skipped_rows"] > 0:
                self.logger.info(
                    f"{insert_stats['conflict_skipped_rows']} existing rows skipped",
                    extra={"table": table_name, "skipped_existing_rows": insert_stats["conflict_skipped_rows"]},
                )

            if insert_stats["input_duplicate_rows"] > 0:
                self.logger.warning(
                    f"{insert_stats['input_duplicate_rows']} duplicate input rows collapsed before insert",
                    extra={"table": table_name, "collapsed_duplicate_rows": insert_stats["input_duplicate_rows"]},
                )

            self.logger.info(
                "Successfully inserted data",
                extra={
                    **log_context,
                    "rows_inserted": insert_stats["inserted_rows"],
                    "rows_updated": 0,
                    "rows_skipped_existing": insert_stats["conflict_skipped_rows"],
                },
            )
            return insert_stats
        except Exception as e:
            conn.rollback()
            self.logger.error(f"Database error on {table_name}: {e}", extra=log_context)
            raise
        finally:
            conn.close()

    def load_realtime(self, df):
        table_name = "observation_realtime"

        columns = [
            "station_code", "observation_time", "temp", "humidity",
            "wind_speed", "wind_gust", "wind_direction",
            "pressure", "precip_intensity", "created_at"
        ]

        log_context = {"table": table_name, "row_count": len(df)}

        if df.empty:
            self.logger.warning("No realtime data", extra=log_context)
            return

        # ✅ filtre correct
        valid_stations = self.get_valid_stations()
        df = df[df["station_code"].isin(valid_stations)]

        # ✅ sécurité colonnes
        missing = [c for c in columns if c not in df.columns]
        if missing:
            raise ValueError(f"Missing columns in realtime: {missing}")

        df = df[columns]

        buffer = StringIO()
        df.to_csv(buffer, index=False, header=False, sep="\t", na_rep="\\N")
        buffer.seek(0)

        conn = self.engine.raw_connection()
        try:
            cursor = conn.cursor()

            sql = f"""
            COPY {table_name} ({', '.join(columns)})
            FROM STDIN
            WITH (FORMAT TEXT, DELIMITER '\t', NULL '\\N')
            """

            cursor.copy_expert(sql, buffer)
            conn.commit()

            self.logger.info("Realtime inserted", extra=log_context)

        except Exception as e:
            conn.rollback()
            self.logger.error(f"Realtime error: {e}", extra=log_context)
            raise
        finally:
            conn.close()
