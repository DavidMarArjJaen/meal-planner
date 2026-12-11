import os
from collections.abc import Iterator
from typing import Annotated

import psycopg2
from dotenv import find_dotenv, load_dotenv
from fastapi import Depends
from psycopg2.extensions import connection as Connection
from psycopg2.extras import RealDictCursor

# Carga explícita buscando .env en cualquier directorio superior
load_dotenv(find_dotenv())


def connect() -> Connection:
    """Abre una conexión nueva; los cursores devuelven filas como diccionarios."""
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        cursor_factory=RealDictCursor,
    )


def get_db() -> Iterator[Connection]:
    """Dependencia de FastAPI: una conexión por petición.

    Los endpoints llaman a `conn.commit()` cuando quieren persistir cambios.
    Si la petición termina con una excepción se hace rollback; la conexión
    siempre se cierra.
    """
    conn = connect()
    try:
        yield conn
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


Db = Annotated[Connection, Depends(get_db)]
