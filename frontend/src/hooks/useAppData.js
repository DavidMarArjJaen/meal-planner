import { useCallback, useState } from 'react';
import { fetchMeals } from '../api/meals';
import { fetchPlans } from '../api/plans';
import { getActivePlanId, setActivePlanId } from '../lib/activePlan';
import { useResource } from './useResource';

const NO_ITEMS = [];

/** Catálogo de platos: `{ data: meals, loading, error, reload }`. */
export const useMeals = () => useResource(fetchMeals, NO_ITEMS);

/** Planes guardados: `{ data: plans, loading, error, reload }`. */
export const usePlans = () => useResource(fetchPlans, NO_ITEMS);

/**
 * Plan activo entre `plans`: el elegido por el usuario, si no el guardado de la vez anterior,
 * si no el primero. Si el plan desaparece (p. ej. se borra) cae solo al siguiente.
 */
export function useActivePlan(plans) {
  const [selectedId, setSelectedId] = useState(getActivePlanId);

  const activePlan =
    plans.find((plan) => plan.id === selectedId) ??
    plans.find((plan) => plan.id === getActivePlanId()) ??
    plans[0] ??
    null;

  const selectPlan = useCallback((planId) => {
    const id = Number(planId);
    setActivePlanId(id);
    setSelectedId(id);
  }, []);

  return { activePlan, selectPlan };
}
