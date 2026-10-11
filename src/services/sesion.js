import AsyncStorage from '@react-native-async-storage/async-storage';

// [Gestión de sesión] AsyncStorage - Clave local donde se conserva la sesión activa.
const CLAVE_SESION = 'sesion_activa';

// [Login] [Gestión de sesión] Función 1 - Crea y persiste los datos de la sesión autenticada.
export async function guardarSesion(usuario) {
  const sesion = { usuario, guardadoEn: new Date().toISOString(), expira: null };
  // [Login] [Gestión de sesión] Async/Await - Guarda la sesión serializada y espera a que AsyncStorage termine.
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

// [Gestión de sesión] [Gestión de usuarios] Función 2 - Recupera la sesión local para validarla o comprobar permisos.
export async function leerSesion() {
  // [Gestión de sesión] Async/Await - Espera la lectura y convierte el JSON; si no existe, devuelve null.
  const guardada = await AsyncStorage.getItem(CLAVE_SESION);
  return guardada ? JSON.parse(guardada) : null;
}

// [Gestión de sesión] [Usuario / Perfil] Función 3 - Actualiza en AsyncStorage los datos de usuario que cambiaron.
export async function actualizarSesion(camposUsuario) {
  // [Gestión de sesión] Async/Await - Lee la sesión actual y espera el guardado de la sesión actualizada.
  const actual = await leerSesion();
  if (!actual) return null;
  const sesion = {
    ...actual,
    usuario: { ...actual.usuario, ...camposUsuario },
    guardadoEn: new Date().toISOString(),
    expira: null,
  };
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

// [Gestión de sesión] Función 4 - Elimina la sesión local al cerrar la cuenta.
export async function cerrarSesion() {
  // [Gestión de sesión] Async/Await - Espera que AsyncStorage quite la sesión guardada.
  await AsyncStorage.removeItem(CLAVE_SESION);
}
