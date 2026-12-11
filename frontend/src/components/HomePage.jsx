import { ArrowRight, CalendarDays, ChefHat, ShoppingBasket } from 'lucide-react';
import { useActivePlan, useMeals, usePlans } from '../hooks/useAppData';
import ErrorBanner from './ui/ErrorBanner';

const HERO_IMAGE_URL =
  'https://static.vecteezy.com/system/resources/thumbnails/069/376/060/small/woman-chopping-fresh-colorful-bell-peppers-and-onions-on-a-wooden-cutting-board-in-a-bright-kitchen-photo.jpeg';

const QUICK_ACTIONS = [
  {
    tab: 'plan',
    icon: CalendarDays,
    title: 'Organizar la semana',
    subtitle: ({ plans }) => `${plans.length} planes guardados`,
    iconClass: 'bg-[#e3eee5] text-[#255946] group-hover:bg-lime-200',
  },
  {
    tab: 'meals',
    icon: ChefHat,
    title: 'Abrir mis platos',
    subtitle: ({ meals }) => `${meals.length} recetas en el catálogo`,
    iconClass: 'bg-[#f8e9dd] text-[#ac5c33] group-hover:bg-[#f4d7c3]',
  },
  {
    tab: 'shopping',
    icon: ShoppingBasket,
    title: 'Preparar la compra',
    subtitle: () => 'Ingredientes de tu plan activo',
    iconClass: 'bg-[#f4edcf] text-[#816d2c] group-hover:bg-[#eee2a9]',
  },
];

const linkButtonClass =
  'inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white cursor-pointer';

function formatToday() {
  const today = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  return today.charAt(0).toUpperCase() + today.slice(1);
}

function ActivePlanSummary({ loading, plan, onNavigate }) {
  if (loading) return <p className="mt-3 text-sm text-white/70">Cargando tu semana...</p>;

  if (!plan) {
    return (
      <>
        <h3 className="mt-3 font-serif text-2xl">Una semana por estrenar</h3>
        <button onClick={() => onNavigate('plan')} className={`mt-4 ${linkButtonClass}`}>
          Crear un plan <ArrowRight className="h-4 w-4" />
        </button>
      </>
    );
  }

  return (
    <>
      <h3 className="mt-3 font-serif text-2xl">{plan.name}</h3>
      <p className="mt-2 text-sm text-white/75">{plan.items.length} platos organizados esta semana</p>
      <button onClick={() => onNavigate('plan')} className={`mt-5 ${linkButtonClass}`}>
        Continuar plan <ArrowRight className="h-4 w-4" />
      </button>
    </>
  );
}

export default function HomePage({ onNavigate }) {
  const { data: meals, loading: loadingMeals, error: mealsError } = useMeals();
  const { data: plans, loading: loadingPlans, error: plansError } = usePlans();
  const { activePlan } = useActivePlan(plans);

  const loading = loadingMeals || loadingPlans;
  const error = (mealsError || plansError) && 'No se pudieron cargar todos los datos. Comprueba la conexión.';
  const recentMeals = meals.slice(0, 3);

  return (
    <div className="space-y-10 pb-10">
      <section className="relative isolate min-h-[390px] overflow-hidden rounded-[28px] bg-[#153b32] text-white shadow-xl shadow-emerald-950/10">
        <img
          src={HERO_IMAGE_URL}
          alt="Mujer cortando pimientos y cebollas en una cocina luminosa"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-[#102a25]/70" />
        <div className="grid min-h-[390px] items-center gap-10 px-6 py-9 sm:px-10 lg:grid-cols-[1.3fr_0.7fr] lg:px-14">
          <div className="max-w-2xl">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-lime-200">
              {formatToday()} <span className="mx-2 text-white/50">/</span> DAVILONCHO
            </p>
            <h2 className="max-w-xl font-serif text-4xl leading-tight sm:text-5xl">
              Lo fácil sabe <span className="text-lime-200">mejor.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/80 sm:text-base">
              Tus platos, tu plan y la compra de la semana, en un mismo sitio.
            </p>
            <button
              onClick={() => onNavigate('plan')}
              className="mt-7 inline-flex items-center gap-3 rounded-full bg-lime-300 px-5 py-3 text-sm font-bold text-[#17382f] transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-200 cursor-pointer"
            >
              Ir al plan semanal
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="max-w-sm border-l border-white/30 pl-5 lg:justify-self-end">
            <div className="flex items-center gap-2 text-lime-200">
              <CalendarDays className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]">Plan activo</span>
            </div>
            <ActivePlanSummary loading={loadingPlans} plan={activePlan} onNavigate={onNavigate} />
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} />}

      <section className="grid gap-8 border-b border-[#dce5db] pb-8 sm:grid-cols-3">
        {QUICK_ACTIONS.map(({ tab, icon: Icon, title, subtitle, iconClass }) => (
          <button
            key={tab}
            onClick={() => onNavigate(tab)}
            className="group flex items-center gap-4 text-left cursor-pointer"
          >
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition ${iconClass}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-[#23372f]">{title}</span>
              <span className="mt-1 block text-xs text-[#718078]">{subtitle({ plans, meals })}</span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 text-[#8b9a91] transition group-hover:translate-x-1 group-hover:text-[#255946]" />
          </button>
        ))}
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a6a44]">Del recetario</p>
            <h2 className="mt-1 font-serif text-3xl text-[#23372f]">Ideas para estos días</h2>
          </div>
          <button
            onClick={() => onNavigate('meals')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#255946] hover:text-[#17382f] cursor-pointer"
          >
            Ver todos <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-sm text-[#718078]">Cargando platos...</p>
        ) : recentMeals.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentMeals.map((meal) => (
              <button
                key={meal.meal_id}
                onClick={() => onNavigate('meals')}
                className="group border-t border-[#cdd8ce] py-4 text-left transition hover:border-[#255946] cursor-pointer"
              >
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {meal.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="text-[10px] font-bold uppercase tracking-wide text-[#547363]">
                      {tag}
                    </span>
                  ))}
                </div>
                <h3 className="font-serif text-xl text-[#23372f] group-hover:text-[#255946]">{meal.meal_name}</h3>
                {meal.description && (
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#718078]">{meal.description}</p>
                )}
              </button>
            ))}
          </div>
        ) : (
          <p className="py-8 text-sm text-[#718078]">Todavía no hay platos en el catálogo.</p>
        )}
      </section>
    </div>
  );
}
