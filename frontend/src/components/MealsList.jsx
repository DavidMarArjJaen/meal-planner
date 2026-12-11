import { useState } from 'react';
import { Edit3, Plus, Search, Trash2, Utensils } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { deleteMeal } from '../api/meals';
import { MEAL_TAGS, tagLabel } from '../constants';
import { useMeals } from '../hooks/useAppData';
import { normalizeText } from '../lib/text';
import MealFormModal from './MealFormModal';
import ErrorBanner from './ui/ErrorBanner';
import PageHeader from './ui/PageHeader';
import { cardClass, primaryButtonClass } from './ui/styles';

const TAG_FILTERS = [{ label: 'Todas', value: null }, ...MEAL_TAGS.map((tag) => ({ label: tagLabel(tag), value: tag }))];

function MealCard({ meal, onEdit, onDelete }) {
  const { ingredients } = meal;

  return (
    <div className={`${cardClass} p-5 flex flex-col justify-between`}>
      <div>
        {meal.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {meal.tags.map((tag) => (
              <span key={tag} className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                {tagLabel(tag)}
              </span>
            ))}
          </div>
        )}

        <h3 className="font-bold text-slate-800 text-sm mb-1">{meal.meal_name}</h3>

        {meal.description && <p className="text-xs text-slate-500 line-clamp-2 mb-3">{meal.description}</p>}

        {ingredients.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 block mb-1.5 uppercase">
              Ingredientes ({ingredients.length}):
            </span>
            <div className="flex flex-wrap gap-1">
              {ingredients.map((ingredient) => (
                <span
                  key={ingredient.name}
                  className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md"
                >
                  {ingredient.name} {ingredient.amount ? `(${ingredient.amount}${ingredient.unit})` : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-1 mt-4 pt-3 border-t border-slate-50">
        <button
          onClick={onEdit}
          aria-label={`Editar ${meal.meal_name}`}
          className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg cursor-pointer"
        >
          <Edit3 className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          aria-label={`Eliminar ${meal.meal_name}`}
          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function MealsList() {
  const { data: meals, loading, error: loadError, reload } = useMeals();
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);
  // undefined = modal cerrado, null = crear plato nuevo, objeto = editar ese plato
  const [formMeal, setFormMeal] = useState(undefined);
  const [actionError, setActionError] = useState('');

  const handleSaved = async () => {
    await reload();
    setFormMeal(undefined);
  };

  const handleDelete = async (meal) => {
    if (!window.confirm('Se eliminará el plato y se quitará de los planes semanales donde esté asignado. ¿Continuar?')) return;
    setActionError('');
    try {
      await deleteMeal(meal.meal_id);
      await reload();
    } catch (err) {
      console.error('Error al eliminar el plato:', err);
      setActionError(getErrorMessage(err, 'No se pudo eliminar el plato.'));
    }
  };

  const query = normalizeText(search);
  const filteredMeals = meals.filter(
    (meal) =>
      normalizeText(meal.meal_name).includes(query) && (!selectedTag || meal.tags.includes(selectedTag)),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Utensils}
        title="Catálogo de Platos"
        description="Crea y gestiona tus recetas junto con sus ingredientes."
      >
        <button onClick={() => setFormMeal(null)} className={primaryButtonClass}>
          <Plus className="w-4 h-4" />
          Añadir Nuevo Plato
        </button>
      </PageHeader>

      <ErrorBanner message={loadError || actionError} />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="search"
            aria-label="Buscar plato"
            placeholder="Buscar plato..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
          {TAG_FILTERS.map(({ label, value }) => (
            <button
              key={label}
              onClick={() => setSelectedTag(value)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                selectedTag === value ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Cargando platos...</div>
      ) : filteredMeals.length === 0 ? (
        <div className={`${cardClass} py-12 text-center text-xs text-slate-400`}>No hay platos para mostrar.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMeals.map((meal) => (
            <MealCard
              key={meal.meal_id}
              meal={meal}
              onEdit={() => setFormMeal(meal)}
              onDelete={() => handleDelete(meal)}
            />
          ))}
        </div>
      )}

      {formMeal !== undefined && (
        <MealFormModal meal={formMeal} onClose={() => setFormMeal(undefined)} onSaved={handleSaved} />
      )}
    </div>
  );
}
