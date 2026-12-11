from fastapi import APIRouter, HTTPException, Query, status

from app.database import Db
from app.repositories import meals as repo
from app.schemas import MealCreate, MealListResponse, MealResponse, MealTag

router = APIRouter(prefix="/meals", tags=["Platos"])


def _not_found(meal_id: int) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"No se encontró ningún plato con el ID {meal_id}",
    )


@router.get("", response_model=MealListResponse)
def list_meals(
    db: Db,
    tag: MealTag | None = Query(None, description="Filtrar por una etiqueta"),
    limit: int = Query(100, ge=1, le=500, description="Número máximo de resultados (1-500)"),
):
    with db.cursor() as cur:
        meals = repo.list_meals(cur, tag, limit)
    return {
        "total_returned": len(meals),
        "filters_applied": {"tag": tag, "limit": limit},
        "meals": meals,
    }


@router.get("/{meal_id}", response_model=MealResponse)
def get_meal(meal_id: int, db: Db):
    with db.cursor() as cur:
        meal = repo.get_meal(cur, meal_id)
    if meal is None:
        raise _not_found(meal_id)
    return meal


@router.post("", response_model=MealResponse, status_code=status.HTTP_201_CREATED)
def create_meal(meal: MealCreate, db: Db):
    with db.cursor() as cur:
        meal_id = repo.create_meal(cur, meal)
        db.commit()
        return repo.get_meal(cur, meal_id)


@router.put("/{meal_id}", response_model=MealResponse)
def update_meal(meal_id: int, meal: MealCreate, db: Db):
    with db.cursor() as cur:
        if not repo.update_meal(cur, meal_id, meal):
            raise _not_found(meal_id)
        db.commit()
        return repo.get_meal(cur, meal_id)


@router.delete("/{meal_id}")
def delete_meal(meal_id: int, db: Db):
    with db.cursor() as cur:
        removed_assignments = repo.delete_meal(cur, meal_id)
        if removed_assignments is None:
            raise _not_found(meal_id)
        db.commit()
    return {
        "message": f"El plato con ID {meal_id} fue eliminado correctamente.",
        "removed_plan_assignments": removed_assignments,
    }
