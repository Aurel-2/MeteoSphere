from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from starlette.responses import JSONResponse

from api.routes.historical_router import historical_router

app = FastAPI(
    title="API des runner",
    root_path="/etl",
    docs_url=None,  
    redoc_url=None,  
)

# --- Middleware CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    message = errors[0].get("msg", "Invalid Request")
    return JSONResponse(status_code=422, content={"message": message})

@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui():
    return get_swagger_ui_html(
        openapi_url="/etl/openapi.json",
        title="API des runner",
        swagger_ui_parameters={
            "withCredentials": True,
            "persistAuthorization": True,
        },
    )

@app.get("/redoc", include_in_schema=False)
async def custom_redoc():
    return get_redoc_html(
        openapi_url="/etl/openapi.json",
        title="API des runner",
    )

@app.get("/")
async def root():
    return {"message": "It works"}

# --- Routers ---
app.include_router(historical_router)