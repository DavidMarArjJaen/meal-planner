"""Traducción centralizada de errores de PostgreSQL a respuestas HTTP."""
import logging

import psycopg2
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

logger = logging.getLogger("meal_planner")

# nombre de la restricción violada -> (código HTTP, mensaje)
CONSTRAINT_ERRORS: dict[str, tuple[int, str]] = {
    "meal_plan_items_meal_id_fkey": (
        status.HTTP_400_BAD_REQUEST,
        "Uno o más 'meal_id' proporcionados no existen en la base de datos.",
    ),
    "fk_meal": (
        status.HTTP_400_BAD_REQUEST,
        "Uno o más 'meal_id' proporcionados no existen en la base de datos.",
    ),
    "meal_plan_items_plan_id_fkey": (
        status.HTTP_404_NOT_FOUND,
        "El plan indicado no existe.",
    ),
    "unique_meal_slot_per_day": (
        status.HTTP_400_BAD_REQUEST,
        "No se puede asignar el mismo tipo de comida dos veces en el mismo día del plan.",
    ),
}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(psycopg2.IntegrityError)
    async def integrity_error_handler(request: Request, exc: psycopg2.IntegrityError):
        constraint = exc.diag.constraint_name or ""
        status_code, detail = CONSTRAINT_ERRORS.get(
            constraint,
            (status.HTTP_400_BAD_REQUEST, "Los datos enviados incumplen una restricción de la base de datos."),
        )
        return JSONResponse(status_code=status_code, content={"detail": detail})

    @app.exception_handler(psycopg2.OperationalError)
    async def connection_error_handler(request: Request, exc: psycopg2.OperationalError):
        logger.error("No se pudo conectar con la base de datos", exc_info=exc)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": "La base de datos no está disponible."},
        )

    @app.exception_handler(psycopg2.Error)
    async def database_error_handler(request: Request, exc: psycopg2.Error):
        logger.error("Error de base de datos en %s %s", request.method, request.url.path, exc_info=exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Error al consultar la base de datos."},
        )
