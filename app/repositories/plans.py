"""Acceso a datos de planes semanales, sus huecos y la lista de la compra."""
from app.schemas import PlanCreate, PlanItemCreate

_PLANS_QUERY = """
    SELECT
        p.id AS plan_id,
        p.name AS plan_name,
        p.description AS plan_description,
        p.start_date,
        pi.id AS item_id,
        pi.meal_id,
        m.name AS meal_name,
        pi.day_of_week,
        pi.meal_type,
        COALESCE(pi.servings, 1) AS servings
    FROM meal_plans p
    LEFT JOIN meal_plan_items pi ON pi.plan_id = p.id
    LEFT JOIN meals m ON m.id = pi.meal_id
    {where}
    ORDER BY p.id DESC, pi.id ASC;
"""


def list_plans(cur) -> list[dict]:
    cur.execute(_PLANS_QUERY.format(where=""))
    return _group_plans(cur.fetchall())


def get_plan(cur, plan_id: int) -> dict | None:
    cur.execute(_PLANS_QUERY.format(where="WHERE p.id = %s"), (plan_id,))
    plans = _group_plans(cur.fetchall())
    return plans[0] if plans else None


def _group_plans(rows: list[dict]) -> list[dict]:
    """Agrupa las filas (plan x item) en una lista de planes con sus items."""
    plans: dict[int, dict] = {}
    for row in rows:
        plan = plans.setdefault(
            row["plan_id"],
            {
                "id": row["plan_id"],
                "name": row["plan_name"],
                "description": row["plan_description"],
                "start_date": row["start_date"],
                "items": [],
            },
        )
        if row["item_id"] is not None:
            plan["items"].append(
                {
                    "id": row["item_id"],
                    "plan_id": row["plan_id"],
                    "meal_id": row["meal_id"],
                    "meal_name": row["meal_name"],
                    "day_of_week": row["day_of_week"],
                    "meal_type": row["meal_type"],
                    "servings": row["servings"],
                }
            )
    return list(plans.values())


def create_plan(cur, plan: PlanCreate) -> int:
    cur.execute(
        """
        INSERT INTO meal_plans (name, description, start_date)
        VALUES (%s, %s, COALESCE(%s, CURRENT_DATE))
        RETURNING id;
        """,
        (plan.name, plan.description, plan.start_date),
    )
    plan_id = cur.fetchone()["id"]
    _insert_items(cur, plan_id, plan.items)
    return plan_id


def update_plan(cur, plan_id: int, plan: PlanCreate) -> bool:
    """Actualiza la cabecera y reemplaza todos los items. False si el plan no existe."""
    cur.execute(
        """
        UPDATE meal_plans
        SET name = %s, description = %s, start_date = COALESCE(%s, start_date)
        WHERE id = %s
        RETURNING id;
        """,
        (plan.name, plan.description, plan.start_date, plan_id),
    )
    if cur.fetchone() is None:
        return False
    cur.execute("DELETE FROM meal_plan_items WHERE plan_id = %s;", (plan_id,))
    _insert_items(cur, plan_id, plan.items)
    return True


def delete_plan(cur, plan_id: int) -> bool:
    cur.execute("DELETE FROM meal_plans WHERE id = %s RETURNING id;", (plan_id,))
    return cur.fetchone() is not None


def _insert_items(cur, plan_id: int, items: list[PlanItemCreate]) -> None:
    cur.executemany(
        """
        INSERT INTO meal_plan_items (plan_id, meal_id, day_of_week, meal_type, servings)
        VALUES (%s, %s, %s, %s, %s);
        """,
        [(plan_id, i.meal_id, i.day_of_week, i.meal_type, i.servings) for i in items],
    )


def assign_slot(cur, plan_id: int, day_of_week: str, meal_type: str, meal_id: int, servings: int) -> int:
    """Pone un plato en un hueco del plan, reemplazando el que hubiera. Devuelve el id del item."""
    cur.execute(
        """
        INSERT INTO meal_plan_items (plan_id, day_of_week, meal_type, meal_id, servings)
        VALUES (%s, %s, %s, %s, %s)
        ON CONFLICT (plan_id, day_of_week, meal_type)
        DO UPDATE SET meal_id = EXCLUDED.meal_id, servings = EXCLUDED.servings
        RETURNING id;
        """,
        (plan_id, day_of_week, meal_type, meal_id, servings),
    )
    return cur.fetchone()["id"]


def delete_item(cur, item_id: int) -> bool:
    cur.execute("DELETE FROM meal_plan_items WHERE id = %s RETURNING id;", (item_id,))
    return cur.fetchone() is not None


def get_shopping_list(cur, plan_id: int) -> dict | None:
    """Suma los ingredientes (por nombre y unidad) de todos los platos del plan."""
    cur.execute("SELECT id, name FROM meal_plans WHERE id = %s;", (plan_id,))
    plan = cur.fetchone()
    if plan is None:
        return None

    cur.execute(
        """
        SELECT
            i.name AS ingredient,
            ROUND(SUM(mi.amount * COALESCE(mpi.servings, 1))::numeric, 2) AS total_amount,
            mi.unit
        FROM meal_plan_items mpi
        JOIN meal_ingredients mi ON mi.meal_id = mpi.meal_id
        JOIN ingredients i ON i.id = mi.ingredient_id
        WHERE mpi.plan_id = %s
        GROUP BY i.name, mi.unit
        ORDER BY i.name ASC;
        """,
        (plan_id,),
    )
    return {"plan_id": plan["id"], "plan_name": plan["name"], "items": cur.fetchall()}
