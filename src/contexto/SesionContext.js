import { createContext, useContext } from 'react';

// Contexto que comparte la acción de iniciar sesión con sus pantallas hijas.
const SesionContext = createContext(null);

// Función - Provee la función que comunica una sesión iniciada.
export function SesionProvider({ onSesionIniciada, children }) {
  return (
    <SesionContext.Provider value={{ onSesionIniciada }}>{children}</SesionContext.Provider>
  );
}

// Función - Devuelve el contexto de sesión o un objeto vacío si no hay proveedor.
export function useSesion() {
  return useContext(SesionContext) ?? {};
}
