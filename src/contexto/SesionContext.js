import { createContext, useContext } from 'react';

const SesionContext = createContext(null);

export function SesionProvider({ onSesionIniciada, children }) {
  // [Login] [Gestión de sesión] Función 1 - Comparte con Login el aviso para actualizar la sesión de Raiz.
  return (
    <SesionContext.Provider value={{ onSesionIniciada }}>{children}</SesionContext.Provider>
  );
}

export function useSesion() {
  // [Login] [Gestión de sesión] Contexto - Expone a Login el callback que actualiza el estado de sesión.
  return useContext(SesionContext) ?? {};
}
