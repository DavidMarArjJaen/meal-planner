import { useCallback, useState } from 'react';
import { Check, CheckCircle2, Circle, Copy, Plus, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react';
import { fetchShoppingList } from '../api/plans';
import { useActivePlan, usePlans } from '../hooks/useAppData';
import { useResource } from '../hooks/useResource';
import { formatAmount } from '../lib/text';
import { loadLocalList, saveLocalList } from '../lib/shoppingStorage';
import ErrorBanner from './ui/ErrorBanner';
import PageHeader from './ui/PageHeader';
import { cardClass, inputClass, primaryButtonClass } from './ui/styles';

const NO_ITEMS = { items: [] };

function buildShareText(planName, items) {
  const pending = items.filter((item) => !item.completed);
  const done = items.filter((item) => item.completed);
  const lines = [`🛒 Lista de la Compra - ${planName}`, ''];

  if (pending.length > 0) {
    lines.push('Pendientes:', ...pending.map((item) => `▫️ ${item.name} (${item.amount})`));
  }
  if (done.length > 0) {
    if (pending.length > 0) lines.push('');
    lines.push('Comprados:', ...done.map((item) => `✅ ${item.name} (${item.amount})`));
  }
  return lines.join('\n');
}

function ShoppingItemRow({ item, onToggle, onRemove }) {
  return (
    <li
      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
        item.completed ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-white border-slate-100 hover:border-slate-200'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={item.completed}
        className="flex items-center gap-3 cursor-pointer select-none flex-1 text-left"
      >
        {item.completed ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        ) : (
          <Circle className="w-5 h-5 text-slate-300 shrink-0" />
        )}
        <span
          className={`text-xs font-semibold capitalize ${
            item.completed ? 'line-through text-slate-400' : 'text-slate-800'
          }`}
        >
          {item.name}
        </span>
        {item.isCustom && (
          <span className="text-[10px] font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-md">Extra</span>
        )}
      </button>

      <div className="flex items-center gap-3">
        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">{item.amount}</span>
        <button
          onClick={onRemove}
          aria-label={`Quitar ${item.name}`}
          title="Quitar de la lista"
          className="text-slate-300 hover:text-rose-600 p-1 rounded-md transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}

/** Lista de un plan. Se monta con `key={plan.id}`, así cada plan arranca con su propio estado. */
function PlanShoppingList({ plans, plansLoading, plansError, activePlan, onSelectPlan }) {
  const planId = activePlan?.id;
  const fetcher = useCallback(() => (planId ? fetchShoppingList(planId) : Promise.resolve(NO_ITEMS)), [planId]);
  const { data, loading, error, reload } = useResource(fetcher, NO_ITEMS);

  const [local, setLocal] = useState(() => (planId ? loadLocalList(planId) : { custom: [], checked: [] }));
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('1');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  // Ingredientes del plan quitados a mano; solo hasta recargar la lista.
  const [hiddenIds, setHiddenIds] = useState([]);

  const updateLocal = (next) => {
    setLocal(next);
    saveLocalList(planId, next);
  };

  const items = [
    ...data.items.map((item) => ({
      id: `auto:${item.ingredient}|${item.unit}`,
      name: item.ingredient,
      amount: `${formatAmount(item.total_amount)} ${item.unit}`,
      isCustom: false,
    })),
    ...local.custom.map((item) => ({ ...item, isCustom: true })),
  ]
    .filter((item) => !hiddenIds.includes(item.id))
    .map((item) => ({ ...item, completed: local.checked.includes(item.id) }));

  const handleAddCustom = (event) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name || !planId) return;
    const item = { id: `custom-${Date.now()}`, name, amount: newAmount.trim() || '1 ud' };
    updateLocal({ ...local, custom: [...local.custom, item] });
    setNewName('');
    setNewAmount('1');
  };

  const toggleItem = (id) =>
    updateLocal({
      ...local,
      checked: local.checked.includes(id) ? local.checked.filter((c) => c !== id) : [...local.checked, id],
    });

  const removeItem = (item) => {
    if (item.isCustom) {
      updateLocal({
        custom: local.custom.filter((c) => c.id !== item.id),
        checked: local.checked.filter((c) => c !== item.id),
      });
    } else {
      setHiddenIds((current) => [...current, item.id]);
    }
  };

  const handleReload = () => {
    setHiddenIds([]);
    reload();
  };

  const handleCopy = async () => {
    setCopyError('');
    const text = buildShareText(activePlan?.name ?? 'Plan Semanal', items);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback para HTTP en red local (donde navigator.clipboard no está disponible).
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) throw new Error('execCommand copy failed');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err);
      setCopyError('No se pudo copiar automáticamente. Inténtalo de nuevo.');
    }
  };

  const isLoading = plansLoading || loading;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        icon={ShoppingBag}
        title="Lista de la Compra"
        description="Ingredientes automáticos del plan + tus artículos personalizados."
      >
        {plans.length > 0 && (
          <>
            <select
              aria-label="Plan"
              value={planId ?? ''}
              onChange={(e) => onSelectPlan(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
            >
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>

            <button
              onClick={handleReload}
              aria-label="Recargar lista"
              title="Recargar lista"
              className="p-2 text-slate-500 hover:text-emerald-600 bg-slate-50 rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          onClick={handleCopy}
          disabled={items.length === 0}
          title="Copiar lista para enviar por mensaje"
          className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
            copied
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 disabled:opacity-50'
          }`}
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
          <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
        </button>
      </PageHeader>

      <ErrorBanner message={copyError || plansError || error} />

      <div className={`${cardClass} p-5`}>
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
          Añadir artículo extra (Hogar, limpieza, otros)
        </h3>
        <form onSubmit={handleAddCustom} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            aria-label="Nombre del artículo"
            placeholder="ej. Esponja para el baño, Papel de cocina..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className={`${inputClass} flex-1`}
          />
          <input
            type="text"
            aria-label="Cantidad"
            placeholder="Cantidad (ej. 2 ud)"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            className={`${inputClass} sm:w-32`}
          />
          <button type="submit" disabled={!planId || !newName.trim()} className={primaryButtonClass}>
            <Plus className="w-4 h-4" />
            Añadir
          </button>
        </form>
      </div>

      <div className={`${cardClass} p-5`}>
        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-500">Cargando ingredientes...</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            {planId
              ? 'Este plan aún no tiene ingredientes. Añade platos con ingredientes para generar la lista.'
              : 'Crea un plan semanal para generar una lista de la compra.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <ShoppingItemRow
                key={item.id}
                item={item}
                onToggle={() => toggleItem(item.id)}
                onRemove={() => removeItem(item)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function ShoppingList() {
  const { data: plans, loading, error } = usePlans();
  const { activePlan, selectPlan } = useActivePlan(plans);

  return (
    <PlanShoppingList
      key={activePlan?.id ?? 'none'}
      plans={plans}
      plansLoading={loading}
      plansError={error}
      activePlan={activePlan}
      onSelectPlan={selectPlan}
    />
  );
}
