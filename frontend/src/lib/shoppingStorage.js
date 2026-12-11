// Parte de la lista de la compra que solo vive en el navegador: artículos extra
// añadidos a mano y marcas de "comprado", guardados por plan.

const keyFor = (planId) => `shopping_list_${planId}`;
const legacyKeyFor = (planId) => `custom_shopping_items_${planId}`;

const parse = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

/** Devuelve `{ custom: [{id, name, amount}], checked: [id] }`. */
export function loadLocalList(planId) {
  const saved = parse(localStorage.getItem(keyFor(planId)), null);
  if (saved) return { custom: saved.custom ?? [], checked: saved.checked ?? [] };

  // Formato anterior: solo guardaba los artículos extra.
  const legacy = parse(localStorage.getItem(legacyKeyFor(planId)), []);
  return { custom: legacy.map(({ id, name, amount }) => ({ id, name, amount })), checked: [] };
}

export function saveLocalList(planId, list) {
  localStorage.setItem(keyFor(planId), JSON.stringify(list));
}
