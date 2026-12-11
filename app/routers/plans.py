from fastapi import APIRouter, HTTPException, status

from app.database import Db
from app.repositories import plans as repo
from app.schemas import PlanCreate, PlanResponse, ShoppingListResponse, SlotAssignment

router = APIRouter(tags=["Planes"])


def _plan_not_found(plan_id: int) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"No se encontró ningún plan con el ID {plan_id}",
    )


# --- Planes ---------------------------------------------------------

@router.get("/plans", response_model=list[PlanResponse])
def list_plans(db: Db):
    with db.cursor() as cur:
        return repo.list_plans(cur)


@router.get("/plans/{plan_id}", response_model=PlanResponse)
def get_plan(plan_id: int, db: Db):
    with db.cursor() as cur:
        plan = repo.get_plan(cur, plan_id)
    if plan is None:
        raise _plan_not_found(plan_id)
    return plan


@router.post("/plans", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
def create_plan(plan: PlanCreate, db: Db):
    with db.cursor() as cur:
        plan_id = repo.create_plan(cur, plan)
        db.commit()
        return repo.get_plan(cur, plan_id)


@router.put("/plans/{plan_id}", response_model=PlanResponse)
def update_plan(plan_id: int, plan: PlanCreate, db: Db):
    with db.cursor() as cur:
        if not repo.update_plan(cur, plan_id, plan):
            raise _plan_not_found(plan_id)
        db.commit()
        return repo.get_plan(cur, plan_id)


@router.delete("/plans/{plan_id}")
def delete_plan(plan_id: int, db: Db):
    with db.cursor() as cur:
        if not repo.delete_plan(cur, plan_id):
            raise _plan_not_found(plan_id)
        db.commit()
    return {"message": f"El plan con ID {plan_id} y todos sus elementos asociados han sido eliminados correctamente."}


@router.get("/plans/{plan_id}/shopping-list", response_model=ShoppingListResponse)
def get_shopping_list(plan_id: int, db: Db):
    """Consolida y suma los ingredientes de los platos asignados a un plan."""
    with db.cursor() as cur:
        shopping_list = repo.get_shopping_list(cur, plan_id)
    if shopping_list is None:
        raise _plan_not_found(plan_id)
    return shopping_list


# --- Huecos individuales del plan semanal ---------------------------

@router.post("/weekly-plan")
def assign_meal_to_slot(assignment: SlotAssignment, db: Db):
    """Asigna un plato a un hueco (día + momento) y reemplaza el anterior si ya estaba ocupado."""
    with db.cursor() as cur:
        item_id = repo.assign_slot(
            cur,
            assignment.plan_id,
            assignment.day_of_week,
            assignment.meal_type,
            assignment.meal_id,
            assignment.servings,
        )
        db.commit()
    return {"message": "Guardado con éxito", "id": item_id, "plan_id": assignment.plan_id}


@router.delete("/weekly-plan/{item_id}")
def remove_plan_item(item_id: int, db: Db):
    with db.cursor() as cur:
        if not repo.delete_item(cur, item_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item no encontrado en el plan")
        db.commit()
    return {"message": "Plato eliminado del plan correctamente", "id": item_id}
