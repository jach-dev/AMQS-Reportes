import AsyncStorage from '@react-native-async-storage/async-storage';

// Clave donde AsyncStorage conserva la sesión actual.
const CLAVE_SESION = 'sesion_activa';

// Función - Guarda los datos del usuario para restaurar la sesión al abrir la app.
export async function guardarSesion(usuario) {
  // 1. Construye la sesión y la persiste como JSON en AsyncStorage.
  const sesion = { usuario, guardadoEn: new Date().toISOString(), expira: null };
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

// Función - Lee y convierte la sesión persistida, o devuelve null si no existe.
export async function leerSesion() {
  // 1. Lee la clave y convierte el JSON guardado, si existe.
  const guardada = await AsyncStorage.getItem(CLAVE_SESION);
  return guardada ? JSON.parse(guardada) : null;
}

// Función - Actualiza los datos del usuario dentro de la sesión guardada.
export async function actualizarSesion(camposUsuario) {
  // 1. Lee la sesión actual; si no existe, no hay nada que actualizar.
  const actual = await leerSesion();
  if (!actual) return null;
  // 2. Combina los datos, actualiza la fecha y persiste la sesión.
  const sesion = {
    ...actual,
    usuario: { ...actual.usuario, ...camposUsuario },
    guardadoEn: new Date().toISOString(),
    expira: null,
  };
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

// Función - Elimina la sesión guardada para cerrar el acceso en este dispositivo.
export async function cerrarSesion() {
  // 1. Elimina de AsyncStorage la clave que contiene la sesión.
  await AsyncStorage.removeItem(CLAVE_SESION);
}
