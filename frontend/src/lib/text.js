/** Minúsculas y sin acentos, para búsquedas tolerantes ("ensalada" encuentra "Ensaládà"). */
export const normalizeText = (text) =>
  (text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const amountFormatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
export const formatAmount = (amount) => amountFormatter.format(amount);
