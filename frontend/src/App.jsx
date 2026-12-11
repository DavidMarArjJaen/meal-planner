import { useState } from 'react';
import { CalendarDays, Home, ShoppingBasket, Utensils } from 'lucide-react';
import HomePage from './components/HomePage';
import MealsList from './components/MealsList';
import ShoppingList from './components/ShoppingList';
import WeeklyPlan from './components/WeeklyPlan';

const NAVIGATION = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'plan', label: 'Plan semanal', icon: CalendarDays },
  { id: 'meals', label: 'Platos', icon: Utensils },
  { id: 'shopping', label: 'Lista de la compra', icon: ShoppingBasket },
];

function App() {
  const [activeTab, setActiveTab] = useState('home');

  return (
    <div className="min-h-screen bg-[#f4f7f2] text-[#23372f]">
      <header className="sticky top-0 z-10 border-b border-[#e2e9e1] bg-[#f9fbf7]/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <button onClick={() => setActiveTab('home')} className="flex items-center gap-3 text-left cursor-pointer">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#1d483b] text-lime-200">
              <Utensils className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-serif text-lg leading-5 text-[#20382e]">Daviloncho</span>
              <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-[#829087]">
                Planificador de comidas
              </span>
            </span>
          </button>

          <nav className="flex max-w-full gap-1 overflow-x-auto" aria-label="Navegación principal">
            {NAVIGATION.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition cursor-pointer sm:px-4 sm:text-sm ${
                  activeTab === id
                    ? 'bg-[#1d483b] text-white shadow-sm'
                    : 'text-[#66766d] hover:bg-[#e8eee7] hover:text-[#20382e]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === 'home' && <HomePage onNavigate={setActiveTab} />}
        {activeTab === 'plan' && <WeeklyPlan />}
        {activeTab === 'meals' && <MealsList />}
        {activeTab === 'shopping' && <ShoppingList />}
      </main>
    </div>
  );
}

export default App;
