import { createContext, useContext } from 'react';

const SesionContext = createContext(null);

export function SesionProvider({ onSesionIniciada, children }) {
  return (
    <SesionContext.Provider value={{ onSesionIniciada }}>{children}</SesionContext.Provider>
  );
}

export function useSesion() {
  return useContext(SesionContext) ?? {};
}
