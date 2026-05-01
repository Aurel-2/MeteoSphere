import asyncio

from fastapi import APIRouter

from api.runner.historical_runner import run_by_name
from pipelines.orchestrator import ETLOrchestrator

historical_router = APIRouter()


@historical_router.get("/historic/list_pipelines")
async def list_pipelines():
    return {"runner": ETLOrchestrator.AVAILABLE_PIPELINES}


@historical_router.post("/historic/{pipeline_name}")
async def run_pipeline(pipeline_name: str):
    try:
        success = await asyncio.to_thread(run_by_name, pipeline_name)
        return {"pipeline": pipeline_name, "success": success}
    except Exception as e:
        return {"pipeline": pipeline_name, "success": False, "error": str(e)}
