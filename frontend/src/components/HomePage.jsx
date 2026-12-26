import { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  Clock,
  ShoppingBasket,
  Shuffle,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { fetchShoppingList } from '../api/plans';
import heroKitchen from '../assets/hero-kitchen.jpg';
import { DAYS, MEAL_SLOTS, MEAL_TAGS, tagLabel } from '../constants';
import { useActivePlan, useMeals, usePlans } from '../hooks/useAppData';
import { useResource } from '../hooks/useResource';
import { loadLocalList } from '../lib/shoppingStorage';
import ErrorBanner from './ui/ErrorBanner';

const NO_SHOPPING = { items: [] };

const DAY_SHORT = {
  Lunes: 'L',
  Martes: 'M',
  Miércoles: 'X',
  Jueves: 'J',
  Viernes: 'V',
  Sábado: 'S',
  Domingo: 'D',
};

const SLOT_BADGE_STYLE = {
  Desayuno: 'bg-amber-50 text-amber-700 border-amber-200/70',
  Almuerzo: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  Guarniciones: 'bg-lime-50 text-lime-700 border-lime-200/70',
  Snack: 'bg-orange-50 text-orange-700 border-orange-200/70',
  Cena: 'bg-teal-50 text-teal-800 border-teal-200/70',
};

function getTodayInfo() {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 13 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
  const dateRaw = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  // Date.getDay(): 0 = Domingo, 1 = Lunes ... 6 = Sábado -> índice en DAYS (Lunes..Domingo)
  const dayIndex = (now.getDay() + 6) % 7;
  return {
    greeting,
    dateLabel: dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1),
    todayName: DAYS[dayIndex],
  };
}

/** Ordenación determinista para "Mezclar" sugerencias sin usar Math.random en render. */
function mixOrder(id, seed) {
  let x = ((id + 1) * 2654435761) ^ ((seed + 1) * 1597334677);
  x = Math.imul(x ^ (x >>> 15), 2246822507);
  return (x ^ (x >>> 13)) >>> 0;
}

function HeroSection({ greeting, dateLabel, plans, activePlan, loadingPlans, onSelectPlan, onNavigate }) {
  const items = activePlan?.items ?? [];
  const coveredDays = new Set(items.map((item) => item.day_of_week)).size;
  const coveragePct = Math.round((coveredDays / DAYS.length) * 100);

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-[#102a23] text-white shadow-xl shadow-emerald-950/15">
      <img
        src={heroKitchen}
        alt="Mesa de cocina mediterránea con verduras asadas, aceite de oliva y pan"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center scale-[1.01]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0d241e]/95 via-[#12332a]/80 to-[#12332a]/40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b1f1a]/75 via-transparent to-transparent" />

      <div className="grid items-center gap-8 px-6 py-9 sm:px-10 lg:grid-cols-[1.25fr_0.75fr] lg:px-14 lg:py-12">
        <div className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime-200 backdrop-blur-sm">
            <Clock className="h-3.5 w-3.5" />
            <span>{dateLabel}</span>
          </div>

          <h1 className="max-w-xl font-serif text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            {greeting}. <span className="text-lime-200">Lo fácil sabe mejor.</span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-white/80 sm:text-base">
            Organiza tus comidas de la semana en minutos y genera tu lista de la compra al instante.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('plan')}
              className="inline-flex items-center gap-2.5 rounded-full bg-lime-300 px-5 py-3 text-sm font-bold text-[#14332a] shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-lime-200 cursor-pointer"
            >
              Ir al plan semanal
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('shopping')}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
            >
              <ShoppingBasket className="h-4 w-4 text-lime-200" />
              Ver compra
            </button>
          </div>
        </div>

        {/* Tarjeta flotante del plan activo */}
        <div className="rounded-2xl border border-white/20 bg-[#0f2b24]/70 p-5 backdrop-blur-md shadow-lg lg:justify-self-end lg:w-full lg:max-w-sm">
          <div className="flex items-center justify-between gap-2 text-lime-200">
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]">
              <CalendarDays className="h-4 w-4" />
              Plan activo
            </span>
            {plans.length > 1 && (
              <select
                aria-label="Cambiar plan activo"
                value={activePlan?.id ?? ''}
                onChange={(e) => onSelectPlan(e.target.value)}
                className="max-w-[160px] truncate rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-semibold text-white outline-none hover:bg-white/20 cursor-pointer"
              >
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id} className="text-slate-900">
                    {plan.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {loadingPlans ? (
            <p className="mt-4 text-sm text-white/70">Cargando tu semana...</p>
          ) : activePlan ? (
            <>
              <h2 className="mt-3 font-serif text-2xl leading-snug text-white">{activePlan.name}</h2>
              {activePlan.description && (
                <p className="mt-1 line-clamp-1 text-xs text-white/65">{activePlan.description}</p>
              )}

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-white/80">
                  <span>{coveredDays} de 7 días planificados</span>
                  <span className="font-bold text-lime-200">{items.length} platos</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-lime-300 transition-all duration-500"
                    style={{ width: `${coveragePct}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => onNavigate('plan')}
                className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-lime-200 transition hover:text-white cursor-pointer"
              >
                Abrir planificador <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <h2 className="mt-3 font-serif text-2xl">Una semana por estrenar</h2>
              <p className="mt-1.5 text-xs text-white/70">
                Crea tu primer plan manual o genera uno aleatorio en un clic.
              </p>
              <button
                onClick={() => onNavigate('plan')}
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-lime-200 hover:text-white cursor-pointer"
              >
                Crear un plan <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function DayMenuPanel({ activePlan, todayName, selectedDay, onSelectDay, onNavigate }) {
  const allItems = activePlan?.items ?? [];
  const dayItems = allItems
    .filter((item) => item.day_of_week === selectedDay)
    .sort((a, b) => MEAL_SLOTS.indexOf(a.meal_type) - MEAL_SLOTS.indexOf(b.meal_type));

  const isToday = selectedDay === todayName;

  return (
    <div className="rounded-3xl border border-[#dce5db] bg-white p-6 shadow-xs flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#547363]">
            {isToday ? 'Menú de hoy' : `Menú del ${selectedDay.toLowerCase()}`}
          </p>
          <h2 className="mt-0.5 font-serif text-2xl text-[#1e352c]">
            {selectedDay}
            {isToday && (
              <span className="ml-2.5 align-middle rounded-full bg-emerald-100 px-2.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Hoy
              </span>
            )}
          </h2>
        </div>

        <button
          onClick={() => onNavigate('plan')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#255946] hover:text-[#153b32] cursor-pointer"
        >
          Editar semana <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Selector rápido de día de la semana */}
      <div className="mt-4 grid grid-cols-7 gap-1.5" role="tablist" aria-label="Días de la semana">
        {DAYS.map((day) => {
          const count = allItems.filter((item) => item.day_of_week === day).length;
          const active = day === selectedDay;
          return (
            <button
              key={day}
              role="tab"
              aria-selected={active}
              title={`${day} (${count} platos)`}
              onClick={() => onSelectDay(day)}
              className={`flex flex-col items-center justify-center rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#1d483b] text-white shadow-sm'
                  : 'bg-[#f4f7f2] text-[#4c6158] hover:bg-[#e5eee6]'
              }`}
            >
              <span>{DAY_SHORT[day]}</span>
              <span
                className={`mt-1 h-1.5 w-1.5 rounded-full ${
                  count > 0 ? (active ? 'bg-lime-300' : 'bg-emerald-500') : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Platos del día seleccionado */}
      <div key={selectedDay} className="animate-fade-in mt-5 flex-1">
        {!activePlan ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#cdd8ce] bg-[#f8faf7] p-6 text-center">
            <UtensilsCrossed className="h-6 w-6 text-[#8b9a91]" />
            <p className="mt-2 text-xs font-medium text-[#5c6e65]">Aún no tienes un plan activo.</p>
            <button
              onClick={() => onNavigate('plan')}
              className="mt-3 rounded-full bg-[#1d483b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#14332a] cursor-pointer"
            >
              Crear primer plan
            </button>
          </div>
        ) : dayItems.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#cdd8ce] bg-[#f8faf7] p-6 text-center">
            <p className="text-xs font-medium text-[#5c6e65]">
              Sin platos asignados para el {selectedDay.toLowerCase()}.
            </p>
            <button
              onClick={() => onNavigate('plan')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e3eee5] px-4 py-1.5 text-xs font-semibold text-[#1d483b] hover:bg-lime-200 cursor-pointer"
            >
              Añadir platos <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {dayItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#e6ede6] bg-[#f9fbf8] px-4 py-3 transition hover:border-[#b9ccb9]"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      SLOT_BADGE_STYLE[item.meal_type] ?? 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {item.meal_type}
                  </span>
                  <p className="mt-1 truncate text-sm font-semibold text-[#1e352c]">{item.meal_name}</p>
                </div>
                {item.servings > 1 && (
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#547363] border border-[#dce5db]">
                    ×{item.servings}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ShoppingSnapshotCard({ activePlan, onNavigate }) {
  const planId = activePlan?.id;
  const fetcher = useCallback(
    () => (planId ? fetchShoppingList(planId) : Promise.resolve(NO_SHOPPING)),
    [planId],
  );
  const { data, loading } = useResource(fetcher, NO_SHOPPING);

  const summary = useMemo(() => {
    if (!planId) return { total: 0, done: 0, pendingPreview: [] };
    const local = loadLocalList(planId);
    const autoItems = data.items.map((item) => ({
      id: `auto:${item.ingredient}|${item.unit}`,
      name: item.ingredient,
    }));
    const all = [...autoItems, ...local.custom];
    const done = all.filter((item) => local.checked.includes(item.id)).length;
    const pendingPreview = all.filter((item) => !local.checked.includes(item.id)).slice(0, 4);
    return { total: all.length, done, pendingPreview };
  }, [planId, data]);

  const pct = summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;

  return (
    <div className="rounded-3xl border border-[#dce5db] bg-white p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f4edcf] text-[#816d2c]">
            <ShoppingBasket className="h-5 w-5" />
          </span>
          {summary.total > 0 && (
            <span className="rounded-full bg-[#f4f7f2] px-2.5 py-1 text-[11px] font-bold text-[#255946]">
              {pct}% listo
            </span>
          )}
        </div>

        <h3 className="mt-4 font-serif text-xl text-[#1e352c]">Lista de la compra</h3>

        {loading && planId ? (
          <p className="mt-2 text-xs text-[#718078]">Calculando ingredientes...</p>
        ) : summary.total === 0 ? (
          <p className="mt-2 text-xs leading-5 text-[#718078]">
            Añade platos con ingredientes a tu plan para generar la compra automáticamente.
          </p>
        ) : (
          <>
            <p className="mt-1 text-xs text-[#718078]">
              {summary.done} de {summary.total} artículos marcados
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#eef2ec]">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>

            {summary.pendingPreview.length > 0 ? (
              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b9a91]">Pendientes</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {summary.pendingPreview.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg bg-[#f4f7f2] px-2.5 py-1 text-[11px] font-medium capitalize text-[#2c4239]"
                    >
                      {item.name}
                    </span>
                  ))}
                  {summary.total - summary.done > summary.pendingPreview.length && (
                    <span className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#718078]">
                      +{summary.total - summary.done - summary.pendingPreview.length} más
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                ¡Toda la compra hecha!
              </p>
            )}
          </>
        )}
      </div>

      <button
        onClick={() => onNavigate('shopping')}
        className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#255946] hover:text-[#153b32] cursor-pointer"
      >
        Ir a la lista completa <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function InspirationSection({ meals, loading, onNavigate }) {
  const [activeTag, setActiveTag] = useState(null);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const filtered = useMemo(
    () => (activeTag ? meals.filter((meal) => meal.tags.includes(activeTag)) : meals),
    [meals, activeTag],
  );

  const featured = useMemo(() => {
    if (shuffleSeed === 0) return filtered.slice(0, 3);
    return [...filtered]
      .sort((a, b) => mixOrder(a.meal_id, shuffleSeed) - mixOrder(b.meal_id, shuffleSeed))
      .slice(0, 3);
  }, [filtered, shuffleSeed]);

  const availableTags = useMemo(
    () => MEAL_TAGS.filter((tag) => meals.some((meal) => meal.tags.includes(tag))),
    [meals],
  );

  return (
    <section className="rounded-3xl border border-[#dce5db] bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a6a44]">
            <Sparkles className="h-3.5 w-3.5" />
            Inspiración del recetario
          </p>
          <h2 className="mt-1 font-serif text-3xl text-[#1e352c]">¿Qué te apetece cocinar?</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShuffleSeed((s) => s + 1)}
            disabled={filtered.length <= 3}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cdd8ce] bg-[#f4f7f2] px-3.5 py-2 text-xs font-bold text-[#1d483b] transition hover:bg-[#e3eee5] disabled:opacity-40 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Sorpréndeme
          </button>
          <button
            onClick={() => onNavigate('meals')}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#255946] hover:bg-[#f4f7f2] cursor-pointer"
          >
            Ver catálogo ({meals.length}) <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {availableTags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            onClick={() => {
              setActiveTag(null);
              setShuffleSeed(0);
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              activeTag === null
                ? 'bg-[#1d483b] text-white'
                : 'bg-[#f4f7f2] text-[#556a60] hover:bg-[#e3eee5]'
            }`}
          >
            Todos
          </button>
          {availableTags.map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setActiveTag(tag);
                setShuffleSeed(0);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                activeTag === tag
                  ? 'bg-[#1d483b] text-white'
                  : 'bg-[#f4f7f2] text-[#556a60] hover:bg-[#e3eee5]'
              }`}
            >
              {tagLabel(tag)}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-[#718078]">Cargando recetas...</p>
      ) : featured.length > 0 ? (
        <div key={`${activeTag ?? 'all'}-${shuffleSeed}`} className="animate-fade-in mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((meal) => (
            <button
              key={meal.meal_id}
              onClick={() => onNavigate('meals')}
              className="group flex flex-col justify-between rounded-2xl border border-[#e3ebe3] bg-[#f9fbf8] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#255946]/40 hover:bg-white hover:shadow-md hover:shadow-emerald-950/5 cursor-pointer"
            >
              <div>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {meal.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#e3eee5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#255946]"
                    >
                      {tagLabel(tag)}
                    </span>
                  ))}
                </div>
                <h3 className="font-serif text-xl leading-snug text-[#1e352c] group-hover:text-[#255946]">
                  {meal.meal_name}
                </h3>
                {meal.description && (
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#667870]">{meal.description}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#e8efe8] pt-3 text-[11px] font-semibold text-[#718078]">
                <span>
                  {meal.ingredients.length > 0
                    ? `${meal.ingredients.length} ingredientes`
                    : 'Sin ingredientes aún'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#8b9a91] transition group-hover:translate-x-1 group-hover:text-[#255946]" />
              </div>
            </button>
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-[#718078]">Todavía no hay platos con esta etiqueta.</p>
      )}
    </section>
  );
}

export default function HomePage({ onNavigate }) {
  const { data: meals, loading: loadingMeals, error: mealsError } = useMeals();
  const { data: plans, loading: loadingPlans, error: plansError } = usePlans();
  const { activePlan, selectPlan } = useActivePlan(plans);

  const { greeting, dateLabel, todayName } = useMemo(() => getTodayInfo(), []);
  const [selectedDay, setSelectedDay] = useState(todayName);

  const error = (mealsError || plansError) && 'No se pudieron cargar todos los datos. Comprueba la conexión.';

  return (
    <div className="space-y-8 pb-10">
      <HeroSection
        greeting={greeting}
        dateLabel={dateLabel}
        plans={plans}
        activePlan={activePlan}
        loadingPlans={loadingPlans}
        onSelectPlan={selectPlan}
        onNavigate={onNavigate}
      />

      {error && <ErrorBanner message={error} />}

      {/* Bento principal: Menú del día + Compra + Estadísticas rápidas */}
      <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <DayMenuPanel
          activePlan={activePlan}
          todayName={todayName}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onNavigate={onNavigate}
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
          <ShoppingSnapshotCard activePlan={activePlan} onNavigate={onNavigate} />

          {/* Tarjeta rápida del recetario */}
          <button
            onClick={() => onNavigate('meals')}
            className="group flex items-center justify-between gap-4 rounded-3xl border border-[#dce5db] bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#255946]/40 cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#f8e9dd] text-[#ac5c33] transition group-hover:bg-[#f4d7c3]">
                <ChefHat className="h-5 w-5" />
              </span>
              <div>
                <span className="block font-serif text-lg text-[#1e352c]">Tu recetario</span>
                <span className="mt-0.5 block text-xs text-[#718078]">
                  {meals.length} platos · {plans.length} planes guardados
                </span>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#8b9a91] transition group-hover:translate-x-1 group-hover:text-[#255946]" />
          </button>
        </div>
      </section>

      <InspirationSection meals={meals} loading={loadingMeals} onNavigate={onNavigate} />
    </div>
  );
}
