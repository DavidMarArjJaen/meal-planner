import { cardClass } from './styles';

/** Cabecera de página: icono + título + descripción a la izquierda, acciones (`children`) a la derecha. */
export default function PageHeader({ icon: Icon, title, description, children }) {
  return (
    <div className={`${cardClass} p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
      <div>
        <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
          <Icon className="w-6 h-6 text-emerald-600" />
          {title}
        </h2>
        <p className="text-xs text-slate-500 mt-1">{description}</p>
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}
