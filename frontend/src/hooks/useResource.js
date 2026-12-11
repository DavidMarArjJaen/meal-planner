import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../api/client';

/**
 * Carga datos al montar y permite recargarlos.
 *
 * `fetcher` debe ser estable (función de módulo o `useCallback`): si cambia, se vuelve a cargar.
 * `reload()` no muestra el estado de carga (para no parpadear tras guardar) y devuelve los
 * datos nuevos, o `null` si falla (el error queda en `error`).
 */
export function useResource(fetcher, initialData) {
  const [state, setState] = useState({ data: initialData, loading: true, error: null });
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await fetcher();
      if (id === requestId.current) setState({ data, loading: false, error: null });
      return data;
    } catch (err) {
      console.error('Error al cargar datos:', err);
      if (id === requestId.current) {
        setState((current) => ({
          ...current,
          loading: false,
          error: getErrorMessage(err, 'No se pudieron cargar los datos. Comprueba la conexión.'),
        }));
      }
      return null;
    }
  }, [fetcher]);

  useEffect(() => {
    reload();
    return () => {
      // Es un contador, no un nodo del DOM: queremos su valor actual para descartar respuestas pendientes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++;
    };
  }, [reload]);

  return { ...state, reload };
}
