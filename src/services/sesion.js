import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_SESION = 'sesion_activa';

export async function guardarSesion(usuario) {
  const sesion = { usuario, guardadoEn: new Date().toISOString(), expira: null };
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

export async function leerSesion() {
  const guardada = await AsyncStorage.getItem(CLAVE_SESION);
  return guardada ? JSON.parse(guardada) : null;
}

export async function actualizarSesion(camposUsuario) {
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

export async function cerrarSesion() {
  await AsyncStorage.removeItem(CLAVE_SESION);
}
