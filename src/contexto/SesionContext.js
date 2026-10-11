import { createContext, useContext } from 'react';

const SesionContext = createContext(null);

export function SesionProvider({ onSesionIniciada, children }) {
  // [Login] Función 5 - Comparte el callback que notifica a Raiz que el login fue válido.
  return (
    <SesionContext.Provider value={{ onSesionIniciada }}>{children}</SesionContext.Provider>
  );
}

export function useSesion() {
  // [Login] Contexto - Devuelve a Login el callback compartido por SesionProvider.
  return useContext(SesionContext) ?? {};
}
