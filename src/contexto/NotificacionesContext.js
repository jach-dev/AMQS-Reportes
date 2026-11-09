import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { contarNoLeidas, marcarTodasLeidas } from '../services/notificaciones';

// [Notificaciones] Contexto - Comparte el contador de avisos sin leer con la campana y las pantallas.
const NotificacionesContext = createContext(null);

export function NotificacionesProvider({ usuarioId, children }) {
  const [noLeidas, setNoLeidas] = useState(0);

  // [Notificaciones] Función 1 - Recalcula el contador desde la base local.
  const refrescar = useCallback(async () => {
    if (!usuarioId) {
      setNoLeidas(0);
      return;
    }

    try {
      setNoLeidas(await contarNoLeidas(usuarioId));
    } catch (error) {
      if (__DEV__) console.error('Error al contar notificaciones:', error);
    }
  }, [usuarioId]);

  // [Notificaciones] useEffect - Carga el contador al iniciar sesión y cuando la app vuelve a primer plano.
  useEffect(() => {
    refrescar();
  }, [refrescar]);

  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') refrescar();
    });

    return () => suscripcion.remove();
  }, [refrescar]);

  // [Notificaciones] Función 2 - Marca todos los avisos como leídos y limpia la campana.
  const marcarTodas = useCallback(async () => {
    if (!usuarioId) return;

    try {
      await marcarTodasLeidas(usuarioId);
      setNoLeidas(0);
    } catch (error) {
      if (__DEV__) console.error('Error al marcar notificaciones:', error);
    }
  }, [usuarioId]);

  return (
    <NotificacionesContext.Provider value={{ noLeidas, refrescar, marcarTodas }}>
      {children}
    </NotificacionesContext.Provider>
  );
}

export function useNotificaciones() {
  // [Notificaciones] Hook - Devuelve valores neutros si la pantalla se usa fuera del proveedor.
  return useContext(NotificacionesContext) ?? {
    noLeidas: 0,
    refrescar: async () => {},
    marcarTodas: async () => {},
  };
}
