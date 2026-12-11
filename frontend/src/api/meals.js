import api from './client';

export const fetchMeals = async () => {
  const { data } = await api.get('/meals', { params: { limit: 500 } });
  return data.meals;
};

/** Crea el plato, o lo actualiza si se pasa `mealId`. */
export const saveMeal = (mealId, payload) =>
  mealId ? api.put(`/meals/${mealId}`, payload) : api.post('/meals', payload);

export const deleteMeal = (mealId) => api.delete(`/meals/${mealId}`);
