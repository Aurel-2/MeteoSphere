import argparse
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Callable, Type
from threading import Lock

if __package__ is None and str(Path(__file__).resolve().parents[1]) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config import database, paths
from config.logger import configure_logger
from pipelines.extractors.obs.daily_extractor import DailyExtractor
from pipelines.extractors.obs.monthly_extractor import MonthlyExtractor
from pipelines.extractors.stations.station_extractor import StationExtractor
from pipelines.loaders.data_loader import DataLoader
from pipelines.transformers.obs.daily_transformer import DailyTransformer
from pipelines.transformers.obs.monthly_transformer import MonthlyTransformer
from pipelines.transformers.stations.station_transformer import StationTransformer
from pipelines.extractors.obs.realtime_extractor import RealtimeExtractor
from pipelines.transformers.obs.realtime_transformer import RealtimeTransformer

# Lock global pour éviter le parallélisme
realtime_lock = Lock()


# Orchestrateur central de l'ETL gérant l'exécution séquentielle et journalisée des différents pipelines.
# Cette classe centralise le lancement des extractions, transformations et chargements (ETL)
# pour les stations, les données quotidiennes et les données mensuelles.
class ETLOrchestrator:
    AVAILABLE_PIPELINES = ("all", "daily", "monthly", "station", "realtime")

    def __init__(self) -> None:
        self.results: dict[str, str] = {}
        self.run_id = datetime.now().strftime("%Y%m%d_%H%M%S")
        self.logger = configure_logger(f"etl_{self.run_id}")


    @classmethod
    def list_pipelines(cls) -> list[str]:
        return list(cls.AVAILABLE_PIPELINES)

    # Prépare le contexte de journalisation (extra) pour un pipeline spécifique,
    # incluant le nom du pipeline et l'identifiant de la session en cours.
    def extra(self, pipeline: str) -> dict:
        return {"pipeline": pipeline, "run_id": self.run_id}

    # Exécute de manière générique les trois étapes fondamentales de l'ETL :
    # Extraction (si une classe extracteur est fournie) : récupération des fichiers bruts.
    # Transformation : nettoyage et conversion des données au format Parquet final.
    # Chargement : insertion des données transformées dans la base de données PostgreSQL via le DataLoader.
    # Retourne True en cas de succès global du pipeline sinon False.
    def run_pipeline(self, extractor_cls: Type,
                     transformer_cls: Type, load_method: Callable,
                     pipeline_name: str, path: Path,
                     merged_path: Path | None = None) -> bool:

        self.logger.info(f"Starting {pipeline_name} pipeline", extra=self.extra(pipeline_name))
        try:

            extractor_cls(logger=self.logger).extract()
            transformer_cls(logger=self.logger).transform()
            load_method(DataLoader(database.get_connection(), logger=self.logger), path)
            self.results[pipeline_name] = "success"
            self.logger.info(f"{pipeline_name} pipeline completed", extra=self.extra(pipeline_name))
            return True
        except Exception as e:
            self.results[pipeline_name] = "failed"
            self.logger.error(f"{pipeline_name} pipeline failed", extra={**self.extra(pipeline_name), "error": str(e)})
            return False

    # Lance le pipeline spécifique aux stations météorologiques.
    # Récupère les métadonnées (nom, position, altitude, département) via l'API, les nettoie
    # et les insère dans la table 'station'. Étape critique car les observations en dépendent.
    def run_station_pipeline(self) -> bool:
        return self.run_pipeline(
            StationExtractor, StationTransformer,
            lambda loader, path: loader.load_stations(path),
            "station", paths.STATION_FINAL,
        )

    # Lance le pipeline spécifique aux observations mensuelles.
    # Traite les agrégats mensuels (températures moyennes, cumuls de pluie, jours de gel...)
    # téléchargés depuis Data Gouv, les nettoie et les charge dans 'observation_monthly'.
    def run_monthly_pipeline(self) -> bool:
        return self.run_pipeline(
            MonthlyExtractor, MonthlyTransformer,
            lambda loader, path: loader.load_monthly(path),
            "monthly", paths.OBS_MONTHLY_FINAL,
            merged_path=paths.OBS_MONTHLY_MERGED,
        )

    # Lance le pipeline spécifique aux observations quotidiennes.
    # Gère le traitement par lots des données quotidiennes volumineuses (températures, vent, précipitation)
    # pour les charger dans la table 'observation_daily' avec validation de l'existence des stations.
    def run_daily_pipeline(self) -> bool:
        return self.run_pipeline(
            DailyExtractor, DailyTransformer,
            lambda loader, path: loader.load_daily(path),
            "daily", paths.OBS_DAILY_FINAL,
            merged_path=paths.OBS_DAILY_MERGED,
        )

    def run_realtime_pipeline(self) -> bool:
        # Empêche le lancement parallèle
        with realtime_lock:
            self.logger.info("Starting realtime pipeline", extra=self.extra("realtime"))

            try:
                extractor = RealtimeExtractor(logger=self.logger)
                transformer = RealtimeTransformer(logger=self.logger)
                loader = DataLoader(database.get_connection(), logger=self.logger)

                raw = extractor.extract()

                if raw.empty:
                    self.logger.warning("No realtime data")
                    self.results["realtime"] = "success"
                    return True

                df = transformer.transform(raw)
                loader.load_realtime(df)

                self.results["realtime"] = "success"
                return True

            except Exception as e:
                self.results["realtime"] = "failed"
                import traceback
                self.logger.error("Realtime pipeline failed",
                                extra={**self.extra("realtime"), "error": str(e)})
                self.logger.error(traceback.format_exc())  # ← ajoute cette ligne
                return False


    def run_all_pipelines(self) -> bool:
        self.logger.info("Starting full ETL pipeline", extra=self.extra("all"))

        if not self.run_station_pipeline():
            self.logger.error("Aborting — ground station pipeline failed", extra=self.extra("all"))
            return False

        results = [
            self.run_monthly_pipeline(),
            self.run_daily_pipeline(),
            self.run_realtime_pipeline(),
        ]
        return all(results)


# Point d'entrée du script pour une exécution en ligne de commande.
def main() -> None:
    parser = argparse.ArgumentParser(description="ETL Orchestrator — Run weather data pipelines")
    parser.add_argument("--pipeline", choices=ETLOrchestrator.AVAILABLE_PIPELINES,
                        required=True, help="Pipeline to execute")
    parser.add_argument("--interval", type=int, default=0,
                        help="Interval in seconds to rerun the pipeline (0 = run once)")
    args = parser.parse_args()

    orchestrator = ETLOrchestrator()
    pipeline_map: dict[str, Callable[[], bool]] = {
        "all": orchestrator.run_all_pipelines,
        "monthly": orchestrator.run_monthly_pipeline,
        "daily": orchestrator.run_daily_pipeline,

        "station": orchestrator.run_station_pipeline,
        "realtime": orchestrator.run_realtime_pipeline,

    }

    try:
        if args.interval > 0:
            while True:
                start = time.time()
                success = pipeline_map[args.pipeline]()
                if not success:
                    orchestrator.logger.warning("Pipeline finished with errors")
                elapsed = time.time() - start
                sleep_time = max(0, args.interval - elapsed)
                time.sleep(sleep_time)
        else:
            sys.exit(0 if pipeline_map[args.pipeline]() else 1)

    except KeyboardInterrupt:
        print("\nExecution interrupted by user")
        sys.exit(0)
    except Exception as e:
        print(f"Fatal error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()