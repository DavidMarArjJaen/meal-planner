import api from './client';

export const fetchPlans = async () => (await api.get('/plans')).data;

export const createPlan = async (payload) => (await api.post('/plans', payload)).data;

export const deletePlan = (planId) => api.delete(`/plans/${planId}`);

/** Pone un plato en un hueco (día + momento) del plan, reemplazando el que hubiera. */
export const assignMeal = (planId, { day, slot, mealId, servings = 1 }) =>
  api.post('/weekly-plan', {
    plan_id: planId,
    day_of_week: day,
    meal_type: slot,
    meal_id: mealId,
    servings,
  });

export const removePlanItem = (itemId) => api.delete(`/weekly-plan/${itemId}`);

export const fetchShoppingList = async (planId) => (await api.get(`/plans/${planId}/shopping-list`)).data;
