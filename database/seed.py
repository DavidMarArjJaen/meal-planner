"""Carga el catálogo de platos de `meals_data.json` en la base de datos.

Es idempotente: si un plato ya existe (mismo nombre) se actualiza su descripción,
etiquetas e ingredientes; si no, se crea.

Uso (desde la raíz del proyecto):
    python -m database.seed
"""
import json
import sys
from pathlib import Path

# Permite también `python database/seed.py`.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import connect  # noqa: E402
from app.repositories.meals import save_meal_relations  # noqa: E402
from app.schemas import MealCreate  # noqa: E402

JSON_FILE_PATH = Path(__file__).with_name("meals_data.json")


def load_meals(filepath: Path) -> list[MealCreate]:
    """Lee el JSON y lo valida con el mismo esquema que usa la API."""
    if not filepath.exists():
        raise FileNotFoundError(f"No se encontró el archivo {filepath}")
    with open(filepath, encoding="utf-8") as f:
        return [MealCreate.model_validate(item) for item in json.load(f)]


def seed_database() -> None:
    meals = load_meals(JSON_FILE_PATH)

    conn = connect()
    try:
        with conn.cursor() as cur:
            for meal in meals:
                cur.execute("SELECT id FROM meals WHERE name = %s ORDER BY id LIMIT 1;", (meal.name,))
                row = cur.fetchone()
                if row:
                    meal_id = row["id"]
                    cur.execute("UPDATE meals SET description = %s WHERE id = %s;", (meal.description, meal_id))
                else:
                    cur.execute(
                        "INSERT INTO meals (name, description) VALUES (%s, %s) RETURNING id;",
                        (meal.name, meal.description),
                    )
                    meal_id = cur.fetchone()["id"]
                save_meal_relations(cur, meal_id, meal)
        conn.commit()
        print(f"Carga completada: {len(meals)} platos procesados.")
    except Exception as e:
        conn.rollback()
        raise RuntimeError(f"Error durante la carga inicial: {e}") from e
    finally:
        conn.close()


if __name__ == "__main__":
    seed_database()
