from pipelines.orchestrator import ETLOrchestrator


def run_by_name(pipeline_name: str) -> bool | None:
    pipeline_name = pipeline_name.lower()
    if pipeline_name not in ETLOrchestrator.AVAILABLE_PIPELINES:
        raise ValueError(f"Pipeline '{pipeline_name}' not available")

    orchestrator = ETLOrchestrator()

    pipeline_map = {

        "station": orchestrator.run_station_pipeline,
        "daily": orchestrator.run_daily_pipeline,
        "monthly": orchestrator.run_monthly_pipeline,
        "all": orchestrator.run_all_pipelines,
        'realtime': orchestrator.run_realtime_pipeline,

    }

    return pipeline_map[pipeline_name]()