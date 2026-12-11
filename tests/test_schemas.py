import json
import unittest
from pathlib import Path

from pydantic import ValidationError

from app.schemas import MealCreate, MealIngredient, PlanCreate, PlanItemCreate, SlotAssignment

MEALS_JSON = Path(__file__).resolve().parent.parent / "database" / "meals_data.json"


class MealIngredientTests(unittest.TestCase):
    def test_units_are_normalized(self):
        cases = {"unidades": "ud", "Unidad": "ud", "cucharadas": "cda", "CDA": "cda", "g": "g", " ml ": "ml"}
        for raw, expected in cases.items():
            with self.subTest(raw=raw):
                self.assertEqual(MealIngredient(name="x", amount=1, unit=raw).unit, expected)

    def test_name_is_trimmed_and_cannot_be_empty(self):
        self.assertEqual(MealIngredient(name="  Pan  ").name, "Pan")
        with self.assertRaises(ValidationError):
            MealIngredient(name="   ")

    def test_negative_amount_is_rejected(self):
        with self.assertRaises(ValidationError):
            MealIngredient(name="Pan", amount=-1)


class MealCreateTests(unittest.TestCase):
    def test_unknown_tag_is_rejected(self):
        with self.assertRaises(ValidationError):
            MealCreate(name="Tortilla", tags=["Inventada"])

    def test_catalog_file_is_valid(self):
        """Todo el catálogo semilla cumple el esquema que exige la API."""
        meals = json.loads(MEALS_JSON.read_text(encoding="utf-8"))
        for item in meals:
            with self.subTest(meal=item["name"]):
                MealCreate.model_validate(item)


class PlanSchemaTests(unittest.TestCase):
    def test_invalid_day_or_slot_is_rejected(self):
        with self.assertRaises(ValidationError):
            PlanItemCreate(meal_id=1, day_of_week="Funday", meal_type="Cena")
        with self.assertRaises(ValidationError):
            PlanItemCreate(meal_id=1, day_of_week="Lunes", meal_type="Merienda")

    def test_servings_default_and_minimum(self):
        self.assertEqual(PlanItemCreate(meal_id=1, day_of_week="Lunes", meal_type="Cena").servings, 1)
        with self.assertRaises(ValidationError):
            PlanItemCreate(meal_id=1, day_of_week="Lunes", meal_type="Cena", servings=0)

    def test_plan_name_minimum_length(self):
        with self.assertRaises(ValidationError):
            PlanCreate(name="ab")

    def test_slot_assignment_accepts_legacy_portions_alias(self):
        data = {"plan_id": 1, "day_of_week": "Lunes", "meal_type": "Cena", "meal_id": 2}
        self.assertEqual(SlotAssignment(**data, portions=3).servings, 3)
        self.assertEqual(SlotAssignment(**data, servings=2).servings, 2)
        self.assertEqual(SlotAssignment(**data).servings, 1)


if __name__ == "__main__":
    unittest.main()
