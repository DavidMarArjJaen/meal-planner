import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.errors import register_error_handlers
from app.routers import meals, plans

DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"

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


@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "Meal Planner",
        "message": "Servidor FastAPI funcionando correctamente",
    }
