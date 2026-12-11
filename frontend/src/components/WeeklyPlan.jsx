import { useState } from 'react';
import { Calendar, FolderPlus, Plus, Shuffle, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { assignMeal, createPlan, deletePlan, removePlanItem } from '../api/plans';
import { DAYS, MEAL_SLOTS, SLOT_TAGS } from '../constants';
import { useActivePlan, useMeals, usePlans } from '../hooks/useAppData';
import { setActivePlanId } from '../lib/activePlan';
import ErrorBanner from './ui/ErrorBanner';
import Modal from './ui/Modal';
import PageHeader from './ui/PageHeader';
import { cardClass, ghostButtonClass, inputClass, labelClass, primaryButtonClass } from './ui/styles';

const RANDOM_PLAN_SLOTS = ['Desayuno', 'Almuerzo', 'Cena'];

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

/** Un plato al azar para cada momento de cada día, usando las etiquetas que encajan con el momento. */
function buildRandomPlanItems(meals) {
  return DAYS.flatMap((day) =>
    RANDOM_PLAN_SLOTS.map((slot) => {
      const matching = meals.filter((meal) => SLOT_TAGS[slot].some((tag) => meal.tags.includes(tag)));
      const meal = pickRandom(matching.length > 0 ? matching : meals);
      return { meal_id: meal.meal_id, day_of_week: day, meal_type: slot, servings: 1 };
    }),
  );
}

function NewPlanModal({ error, onClose, onCreate }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (name.trim()) onCreate({ name: name.trim(), description: description.trim(), items: [] });
  };

  return (
    <Modal title="Crear Nuevo Plan Semanal" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="plan-name" className={labelClass}>
            Nombre del Plan
          </label>
          <input
            id="plan-name"
            type="text"
            required
            minLength={3}
            placeholder="ej. Definición - Semana 1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="plan-description" className={labelClass}>
            Descripción
          </label>
          <input
            id="plan-description"
            type="text"
            placeholder="ej. Plan bajo en carbohidratos"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </div>
        <ErrorBanner message={error} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={ghostButtonClass}>
            Cancelar
          </button>
          <button type="submit" className={primaryButtonClass}>
            Crear Plan
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AssignMealForm({ meals, planId, onAssigned, onError }) {
  const [day, setDay] = useState(DAYS[0]);
  const [slot, setSlot] = useState('Almuerzo');
  const [mealId, setMealId] = useState('');
  const [adding, setAdding] = useState(false);

  // Mientras el usuario no elija nada, se propone el primer plato del catálogo.
  const effectiveMealId = mealId || String(meals[0]?.meal_id ?? '');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setAdding(true);
    onError('');
    try {
      await assignMeal(planId, { day, slot, mealId: Number(effectiveMealId) });
      await onAssigned();
    } catch (err) {
      console.error('Error al agregar plato:', err);
      onError(getErrorMessage(err, 'Error al guardar el plato en el plan.'));
    } finally {
      setAdding(false);
    }
  };

  const selectClass = `${inputClass} cursor-pointer`;

  return (
    <div className={`${cardClass} p-5`}>
      <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
        <Plus className="w-4 h-4 text-emerald-600" />
        Añadir Plato al Plan
      </h3>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label htmlFor="assign-day" className={`${labelClass} text-[11px] font-bold`}>
            Día
          </label>
          <select id="assign-day" value={day} onChange={(e) => setDay(e.target.value)} className={selectClass}>
            {DAYS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="assign-slot" className={`${labelClass} text-[11px] font-bold`}>
            Momento
          </label>
          <select id="assign-slot" value={slot} onChange={(e) => setSlot(e.target.value)} className={selectClass}>
            {MEAL_SLOTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="assign-meal" className={`${labelClass} text-[11px] font-bold`}>
            Plato del Catálogo
          </label>
          <select
            id="assign-meal"
            value={effectiveMealId}
            onChange={(e) => setMealId(e.target.value)}
            className={selectClass}
          >
            {meals.length === 0 ? (
              <option value="">No hay platos en el catálogo</option>
            ) : (
              meals.map((meal) => (
                <option key={meal.meal_id} value={meal.meal_id}>
                  {meal.meal_name}
                </option>
              ))
            )}
          </select>
        </div>

        <button type="submit" disabled={adding || meals.length === 0} className={`${primaryButtonClass} w-full h-[38px]`}>
          <Plus className="w-4 h-4" />
          {adding ? 'Añadiendo...' : 'Añadir al Plan'}
        </button>
      </form>
    </div>
  );
}

function DayColumn({ day, items, onRemove }) {
  return (
    <div className={`${cardClass} p-4 flex flex-col min-h-[220px]`}>
      <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-100 mb-3">
        {day}
      </h4>

      <div className="space-y-2 flex-1">
        {items.length === 0 ? (
          <div className="text-[11px] text-slate-400 text-center py-6 italic">Sin platos</div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs flex items-start justify-between gap-1 hover:border-slate-200 transition-colors"
            >
              <div>
                <span className="text-[9px] font-bold uppercase text-emerald-600 block">{item.meal_type}</span>
                <span className="font-semibold text-slate-800 line-clamp-2">{item.meal_name}</span>
              </div>
              <button
                onClick={() => onRemove(item.id)}
                aria-label={`Quitar ${item.meal_name} del plan`}
                title="Eliminar del plan"
                className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function WeeklyPlan() {
  const { data: meals, loading: loadingMeals, error: mealsError } = useMeals();
  const { data: plans, loading: loadingPlans, error: plansError, reload: reloadPlans } = usePlans();
  const { activePlan, selectPlan } = useActivePlan(plans);

  const [showNewPlanModal, setShowNewPlanModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [actionError, setActionError] = useState('');

  /** Ejecuta una acción que modifica planes, la recarga y muestra el error si falla. */
  const runAction = async (action, fallbackMessage) => {
    setActionError('');
    try {
      await action();
      return true;
    } catch (err) {
      console.error(fallbackMessage, err);
      setActionError(getErrorMessage(err, fallbackMessage));
      return false;
    }
  };

  const createAndSelect = (payload, fallbackMessage) =>
    runAction(async () => {
      const plan = await createPlan(payload);
      // Se guarda como activo antes de recargar, así aparece seleccionado en cuanto llega la lista.
      setActivePlanId(plan.id);
      await reloadPlans();
      selectPlan(plan.id);
    }, fallbackMessage);

  const handleCreatePlan = async (payload) => {
    if (await createAndSelect(payload, 'No se pudo crear el plan.')) setShowNewPlanModal(false);
  };

  const handleGenerateRandomPlan = async () => {
    setGenerating(true);
    const today = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
    await createAndSelect(
      {
        name: `Plan Aleatorio (${today})`,
        description: 'Generado automáticamente de forma aleatoria',
        items: buildRandomPlanItems(meals),
      },
      'No se pudo generar el plan aleatorio.',
    );
    setGenerating(false);
  };

  const handleDeletePlan = async () => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este plan completo?')) return;
    await runAction(async () => {
      await deletePlan(activePlan.id);
      await reloadPlans();
    }, 'No se pudo eliminar el plan.');
  };

  const handleRemoveItem = (itemId) =>
    runAction(async () => {
      await removePlanItem(itemId);
      await reloadPlans();
    }, 'No se pudo quitar el plato del plan.');

  const itemsOfDay = (day) =>
    (activePlan?.items ?? [])
      .filter((item) => item.day_of_week === day)
      .sort((a, b) => MEAL_SLOTS.indexOf(a.meal_type) - MEAL_SLOTS.indexOf(b.meal_type));

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Calendar}
        title="Planificador Semanal"
        description="Gestiona tus planes semanales y asigna comidas a cada día."
      >
        {plans.length > 0 && (
          <select
            aria-label="Plan activo"
            value={activePlan?.id ?? ''}
            onChange={(e) => selectPlan(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
          >
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        )}

        <button
          onClick={() => {
            setActionError('');
            setShowNewPlanModal(true);
          }}
          aria-label="Crear nuevo plan"
          title="Crear nuevo plan"
          className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-colors cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
        </button>

        <button
          onClick={handleGenerateRandomPlan}
          disabled={generating || meals.length === 0}
          title="Crear un plan semanal completo al azar"
          className="px-3 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Shuffle className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Generando...' : 'Plan Aleatorio'}</span>
        </button>

        {activePlan && (
          <button
            onClick={handleDeletePlan}
            aria-label="Eliminar plan actual"
            title="Eliminar plan actual"
            className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </PageHeader>

      {!showNewPlanModal && <ErrorBanner message={actionError || plansError || mealsError} />}

      {showNewPlanModal && (
        <NewPlanModal error={actionError} onClose={() => setShowNewPlanModal(false)} onCreate={handleCreatePlan} />
      )}

      {activePlan && (
        <AssignMealForm
          meals={meals}
          planId={activePlan.id}
          onAssigned={reloadPlans}
          onError={setActionError}
        />
      )}

      {loadingPlans || loadingMeals ? (
        <div className="py-12 text-center text-slate-500 text-sm">Cargando plan semanal...</div>
      ) : !activePlan ? (
        <div className={`${cardClass} p-8 text-center text-slate-500 text-xs`}>
          No hay ningún plan seleccionado. Crea uno nuevo con el botón superior.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
          {DAYS.map((day) => (
            <DayColumn key={day} day={day} items={itemsOfDay(day)} onRemove={handleRemoveItem} />
          ))}
        </div>
      )}
    </div>
  );
}
