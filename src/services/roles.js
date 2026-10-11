// Roles que pueden acceder a las funciones administrativas.
export const ROLES_ADMIN = ['director', 'subdirector', 'secretaria'];

// Función - Indica si el rol recibido tiene permisos de administración.
export function esAdmin(rol) {
  // 1. Comprueba si el rol está incluido en la lista administrativa.
  return ROLES_ADMIN.includes(rol);
}
