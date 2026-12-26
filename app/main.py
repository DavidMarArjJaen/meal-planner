import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.errors import register_error_handlers
from app.routers import meals, plans

DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
FRONTEND_INDEX = FRONTEND_DIST / "index.html"

app = FastAPI(
    title="Meal Planner API",
    description="API para gestionar platos, etiquetas, ingredientes y planes semanales.",
    version="0.2.0",
)

# Orígenes permitidos (separados por comas) configurables con CORS_ORIGINS en el .env
cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(meals.router)
app.include_router(plans.router)


@app.get("/health", tags=["Estado"])
def health_check():
    return {
        "status": "online",
        "app": "Meal Planner",
        "message": "Servidor FastAPI funcionando correctamente",
    }


# Si existe el build de producción del frontend (`frontend/dist`), FastAPI lo sirve
# en el mismo puerto (útil para acceso en red local sin levantar Vite ni tocar CORS).
if FRONTEND_INDEX.is_file():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/favicon.svg", include_in_schema=False)
    def serve_favicon():
        return FileResponse(FRONTEND_DIST / "favicon.svg")

    @app.get("/", include_in_schema=False)
    def serve_frontend():
        return FileResponse(FRONTEND_INDEX)
else:
    @app.get("/", tags=["Estado"])
    def read_root():
        return health_check()
