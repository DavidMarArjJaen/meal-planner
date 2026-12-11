// El plan "activo" se comparte entre el inicio, el plan semanal y la lista de la compra.
const KEY = 'activeShoppingPlanId';

export const getActivePlanId = () => {
  const id = Number(localStorage.getItem(KEY));
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const setActivePlanId = (planId) => localStorage.setItem(KEY, String(planId));
