from datetime import date
from typing import Annotated, Literal, get_args

from pydantic import AliasChoices, BaseModel, Field, StringConstraints, field_validator

# ------------------------------------------------------------------
# VALORES PERMITIDOS (deben coincidir con los CHECK de database/schema.sql)
# ------------------------------------------------------------------
MealTag = Literal["Desayuno", "Comida/Cena", "Snack", "Ligero", "Alba", "Guarniciones"]
Day = Literal["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
MealSlot = Literal["Desayuno", "Almuerzo", "Guarniciones", "Snack", "Cena"]

MEAL_TAGS: tuple[str, ...] = get_args(MealTag)

# Sinónimos de unidades -> forma canónica, para que la lista de la compra
# pueda sumar "unidades" con "ud" o "cucharadas" con "cda".
UNIT_ALIASES = {
    "unidad": "ud",
    "unidades": "ud",
    "uds": "ud",
    "cucharada": "cda",
    "cucharadas": "cda",
    "cdas": "cda",
}

TrimmedStr = Annotated[str, StringConstraints(strip_whitespace=True)]


# ------------------------------------------------------------------
# PLATOS (MEALS)
# ------------------------------------------------------------------
class MealIngredient(BaseModel):
    name: TrimmedStr = Field(..., min_length=1, max_length=120)
    amount: float = Field(1, ge=0)
    unit: TrimmedStr = Field("ud", min_length=1, max_length=30)

    @field_validator("unit")
    @classmethod
    def normalize_unit(cls, value: str) -> str:
        value = value.lower()
        return UNIT_ALIASES.get(value, value)


class MealCreate(BaseModel):
    name: TrimmedStr = Field(..., min_length=2, max_length=120)
    description: str | None = None
    tags: list[MealTag] = Field(default_factory=list)
    ingredients: list[MealIngredient] = Field(default_factory=list)


class MealResponse(BaseModel):
    meal_id: int
    meal_name: str
    description: str | None = None
    tags: list[MealTag] = Field(default_factory=list)
    ingredients_list: str | None = None
    ingredients: list[MealIngredient] = Field(default_factory=list)


class FiltersApplied(BaseModel):
    tag: MealTag | None = None
    limit: int


class MealListResponse(BaseModel):
    total_returned: int
    filters_applied: FiltersApplied
    meals: list[MealResponse]


# ------------------------------------------------------------------
# PLANES DE COMIDA
# ------------------------------------------------------------------
class PlanItemCreate(BaseModel):
    meal_id: int
    day_of_week: Day
    meal_type: MealSlot
    servings: int = Field(1, ge=1)


class PlanCreate(BaseModel):
    name: TrimmedStr = Field(..., min_length=3, max_length=120)
    description: str | None = None
    start_date: date | None = None
    items: list[PlanItemCreate] = Field(default_factory=list)


class PlanItemResponse(PlanItemCreate):
    id: int
    plan_id: int
    meal_name: str | None = None


class PlanResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    start_date: date | None = None
    items: list[PlanItemResponse] = Field(default_factory=list)


class SlotAssignment(BaseModel):
    """Asigna (o reemplaza) el plato de un hueco concreto de un plan."""

    plan_id: int
    day_of_week: Day
    meal_type: MealSlot
    meal_id: int
    # `portions` se mantiene como alias por compatibilidad con clientes antiguos.
    servings: int = Field(1, ge=1, validation_alias=AliasChoices("servings", "portions"))


# ------------------------------------------------------------------
# LISTA DE LA COMPRA
# ------------------------------------------------------------------
class ShoppingListItem(BaseModel):
    ingredient: str
    total_amount: float
    unit: str


class ShoppingListResponse(BaseModel):
    plan_id: int
    plan_name: str
    items: list[ShoppingListItem]
