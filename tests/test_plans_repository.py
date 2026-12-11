import unittest

from app.repositories.plans import _group_plans


def row(plan_id, item_id=None, **overrides):
    base = {
        "plan_id": plan_id,
        "plan_name": f"Plan {plan_id}",
        "plan_description": None,
        "start_date": None,
        "item_id": item_id,
        "meal_id": 10 if item_id else None,
        "meal_name": "Lentejas" if item_id else None,
        "day_of_week": "Lunes" if item_id else None,
        "meal_type": "Cena" if item_id else None,
        "servings": 1 if item_id else None,
    }
    return {**base, **overrides}


class GroupPlansTests(unittest.TestCase):
    def test_empty_plan_has_no_items(self):
        plans = _group_plans([row(1)])
        self.assertEqual(len(plans), 1)
        self.assertEqual(plans[0]["items"], [])

    def test_rows_are_grouped_by_plan_keeping_order(self):
        plans = _group_plans([row(2, 21), row(2, 22), row(1, 11), row(1)])
        self.assertEqual([p["id"] for p in plans], [2, 1])
        self.assertEqual([i["id"] for i in plans[0]["items"]], [21, 22])
        self.assertEqual([i["id"] for i in plans[1]["items"]], [11])

    def test_item_fields_are_mapped(self):
        item = _group_plans([row(1, 5, servings=3)])[0]["items"][0]
        self.assertEqual(
            item,
            {
                "id": 5,
                "plan_id": 1,
                "meal_id": 10,
                "meal_name": "Lentejas",
                "day_of_week": "Lunes",
                "meal_type": "Cena",
                "servings": 3,
            },
        )


if __name__ == "__main__":
    unittest.main()
