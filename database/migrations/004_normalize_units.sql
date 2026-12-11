-- Unifica las unidades de medida a su forma corta para que la lista de la compra
-- pueda sumar, por ejemplo, "unidades" con "ud" o "cucharadas" con "cda".
-- Es idempotente: se puede ejecutar varias veces.
UPDATE meal_ingredients
SET unit = CASE lower(trim(unit))
    WHEN 'unidad'     THEN 'ud'
    WHEN 'unidades'   THEN 'ud'
    WHEN 'uds'        THEN 'ud'
    ELSE 'cda'  -- cucharada, cucharadas, cdas
END
WHERE lower(trim(unit)) IN ('unidad', 'unidades', 'uds', 'cucharada', 'cucharadas', 'cdas');
