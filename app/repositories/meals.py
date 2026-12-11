"""Acceso a datos de platos (meals), sus etiquetas e ingredientes."""
from app.schemas import MealCreate


def list_meals(cur, tag: str | None, limit: int) -> list[dict]:
    query = "SELECT * FROM v_meals_app"
    params: list = []
    if tag:
        query += " WHERE %s = ANY(tags)"
        params.append(tag)
    query += " ORDER BY meal_id DESC LIMIT %s"
    params.append(limit)
    cur.execute(query, params)
    return cur.fetchall()


def get_meal(cur, meal_id: int) -> dict | None:
    cur.execute("SELECT * FROM v_meals_app WHERE meal_id = %s;", (meal_id,))
    return cur.fetchone()


def create_meal(cur, meal: MealCreate) -> int:
    cur.execute(
        "INSERT INTO meals (name, description) VALUES (%s, %s) RETURNING id;",
        (meal.name, meal.description),
    )
    meal_id = cur.fetchone()["id"]
    save_meal_relations(cur, meal_id, meal)
    return meal_id


def update_meal(cur, meal_id: int, meal: MealCreate) -> bool:
    cur.execute(
        "UPDATE meals SET name = %s, description = %s WHERE id = %s RETURNING id;",
        (meal.name, meal.description, meal_id),
    )
    if cur.fetchone() is None:
        return False
    save_meal_relations(cur, meal_id, meal)
    return True


def delete_meal(cur, meal_id: int) -> int | None:
    """Borra el plato y sus asignaciones a planes.

    Devuelve cuántas asignaciones se quitaron, o None si el plato no existe.
    """
    cur.execute("DELETE FROM meal_plan_items WHERE meal_id = %s;", (meal_id,))
    removed_assignments = cur.rowcount
    cur.execute("DELETE FROM meals WHERE id = %s RETURNING id;", (meal_id,))
    if cur.fetchone() is None:
        return None
    return removed_assignments


def save_meal_relations(cur, meal_id: int, meal: MealCreate) -> None:
    """Sustituye las etiquetas y los ingredientes del plato por los de `meal`.

    También lo usa `database/seed.py`, así la carga inicial y la API comparten lógica.
    """
    cur.execute("DELETE FROM meal_tags WHERE meal_id = %s;", (meal_id,))
    cur.execute("DELETE FROM meal_ingredients WHERE meal_id = %s;", (meal_id,))

    tags = sorted(set(meal.tags))
    if tags:
        cur.execute(
            "INSERT INTO tags (name) SELECT unnest(%s::text[]) ON CONFLICT (name) DO NOTHING;",
            (tags,),
        )
        cur.execute(
            "INSERT INTO meal_tags (meal_id, tag_id) SELECT %s, id FROM tags WHERE name = ANY(%s);",
            (meal_id, tags),
        )

    # Si un ingrediente se repite en el mismo plato, gana el último.
    ingredients = {ingredient.name: ingredient for ingredient in meal.ingredients}
    for ingredient in ingredients.values():
        cur.execute(
            """
            INSERT INTO ingredients (name) VALUES (%s)
            ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id;
            """,
            (ingredient.name,),
        )
        ingredient_id = cur.fetchone()["id"]
        cur.execute(
            "INSERT INTO meal_ingredients (meal_id, ingredient_id, amount, unit) VALUES (%s, %s, %s, %s);",
            (meal_id, ingredient_id, ingredient.amount, ingredient.unit),
        )
