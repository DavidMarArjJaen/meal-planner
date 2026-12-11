import { useEffect, useId } from 'react';
import { X } from 'lucide-react';

/** Diálogo modal: se cierra con Escape, con la X o al pulsar fuera. */
export default function Modal({ title, onClose, size = 'max-w-md', children }) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`bg-white rounded-2xl p-6 w-full ${size} shadow-xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 id={titleId} className="text-base font-bold text-slate-800">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
