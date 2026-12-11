// Valores que deben coincidir con los de la API (app/schemas.py) y la base de datos.

export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export const MEAL_SLOTS = ['Desayuno', 'Almuerzo', 'Guarniciones', 'Snack', 'Cena'];

export const MEAL_TAGS = ['Desayuno', 'Comida/Cena', 'Snack', 'Ligero', 'Alba', 'Guarniciones'];

export const UNITS = ['g', 'kg', 'ml', 'l', 'ud', 'cda'];

const TAG_LABELS = { Snack: 'Picoteo' };
export const tagLabel = (tag) => TAG_LABELS[tag] ?? tag;

// Etiquetas de plato que encajan con cada momento del día (para el plan aleatorio).
export const SLOT_TAGS = {
  Desayuno: ['Desayuno'],
  Almuerzo: ['Comida/Cena'],
  Cena: ['Comida/Cena'],
};
