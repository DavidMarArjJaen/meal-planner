import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { saveMeal } from '../api/meals';
import { MEAL_TAGS, UNITS, tagLabel } from '../constants';
import Modal from './ui/Modal';
import { ghostButtonClass, inputClass, labelClass, primaryButtonClass } from './ui/styles';

const EMPTY_DRAFT = { name: '', amount: '', unit: 'g' };

const draftToIngredient = ({ name, amount, unit }) => ({
  name: name.trim(),
  amount: parseFloat(amount) || 1,
  unit,
});

/** Añade el ingrediente; si ya hay uno igual (mismo nombre y unidad) suma las cantidades. */
const mergeIngredient = (list, ingredient) => {
  const index = list.findIndex(
    (item) => item.name.toLowerCase() === ingredient.name.toLowerCase() && item.unit === ingredient.unit,
  );
  if (index < 0) return [...list, ingredient];
  return list.map((item, i) =>
    i === index ? { ...item, amount: Number(item.amount) + ingredient.amount } : item,
  );
};

/** Formulario para crear (`meal` = null) o editar un plato. */
export default function MealFormModal({ meal, onClose, onSaved }) {
  const [name, setName] = useState(meal?.meal_name ?? '');
  const [description, setDescription] = useState(meal?.description ?? '');
  const [tags, setTags] = useState(meal?.tags ?? []);
  const [ingredients, setIngredients] = useState(meal?.ingredients ?? []);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateDraft = (field) => (event) => setDraft((current) => ({ ...current, [field]: event.target.value }));

  const toggleTag = (tag) =>
    setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]));

  const addDraftIngredient = () => {
    if (!draft.name.trim()) return;
    setIngredients((current) => mergeIngredient(current, draftToIngredient(draft)));
    setDraft(EMPTY_DRAFT);
  };

  const handleDraftKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addDraftIngredient();
    }
  };

  const removeIngredient = (index) => setIngredients((current) => current.filter((_, i) => i !== index));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;

    // Si hay un ingrediente a medio escribir, se guarda también.
    const finalIngredients = draft.name.trim()
      ? mergeIngredient(ingredients, draftToIngredient(draft))
      : ingredients;

    setSaving(true);
    setError('');
    try {
      await saveMeal(meal?.meal_id, {
        name: name.trim(),
        description: description.trim(),
        tags,
        ingredients: finalIngredients,
      });
      await onSaved();
    } catch (err) {
      console.error('Error al guardar el plato:', err);
      setError(getErrorMessage(err, 'No se pudo guardar el plato. Inténtalo de nuevo.'));
      setSaving(false);
    }
  };

  return (
    <Modal title={meal ? 'Editar Plato' : 'Crear Nuevo Plato'} size="max-w-lg" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="meal-name" className={labelClass}>
            Nombre del Plato *
          </label>
          <input
            id="meal-name"
            type="text"
            required
            placeholder="ej. Pechuga de Pollo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <fieldset>
          <legend className={`${labelClass} mb-2`}>Etiquetas</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {MEAL_TAGS.map((tag) => (
              <label key={tag} className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                  className="accent-emerald-600"
                />
                {tagLabel(tag)}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="meal-description" className={labelClass}>
            Descripción
          </label>
          <textarea
            id="meal-description"
            rows={2}
            placeholder="Detalles..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`${inputClass} resize-none`}
          />
        </div>

        <fieldset className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
          <legend className="text-xs font-bold text-slate-700 px-1">Ingredientes</legend>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Nombre del ingrediente"
              placeholder="Ingrediente (ej. Pollo)"
              value={draft.name}
              onChange={updateDraft('name')}
              onKeyDown={handleDraftKeyDown}
              className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
            <input
              type="number"
              min="0"
              step="any"
              aria-label="Cantidad"
              placeholder="Cant."
              value={draft.amount}
              onChange={updateDraft('amount')}
              onKeyDown={handleDraftKeyDown}
              className="w-20 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
            <select
              aria-label="Unidad"
              value={draft.unit}
              onChange={updateDraft('unit')}
              className="w-20 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            >
              {UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addDraftIngredient}
              className="px-3 py-1.5 bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Añadir
            </button>
          </div>

          {ingredients.length > 0 ? (
            <ul className="space-y-1.5 pt-2">
              {ingredients.map((ingredient, index) => (
                <li
                  key={`${ingredient.name}-${ingredient.unit}`}
                  className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                >
                  <span className="font-medium text-slate-700">
                    {ingredient.name} —{' '}
                    <strong className="text-emerald-600">
                      {ingredient.amount} {ingredient.unit}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeIngredient(index)}
                    aria-label={`Quitar ${ingredient.name}`}
                    className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-slate-400 italic">Sin ingredientes añadidos.</p>
          )}
        </fieldset>

        <div className="flex justify-end items-center gap-2 pt-2 border-t border-slate-100">
          {error && (
            <p role="alert" className="mr-auto text-xs text-rose-600">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className={ghostButtonClass}>
            Cancelar
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? 'Guardando…' : meal ? 'Guardar Cambios' : 'Crear Plato'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
