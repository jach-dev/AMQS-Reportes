export const ROLES_ADMIN = ['director', 'subdirector', 'secretaria'];

export function esAdmin(rol) {
  return ROLES_ADMIN.includes(rol);
}
