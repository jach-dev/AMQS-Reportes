import AsyncStorage from '@react-native-async-storage/async-storage';

// [Usuario / Perfil] Preferencias - Valores iniciales cuando el usuario aún no guardó opciones.
const PREFERENCIAS_DEFECTO = {
  notifCambioEstado: true,
  notifComentarios: true,
  filtroDefecto: 'Todos',
  ordenDefecto: 'Más recientes',
  temaOscuro: false,
};

// [Usuario / Perfil] Función 1 - Separa las preferencias locales usando el ID de cada usuario.
function clavePreferencias(idUsuario) {
  return `prefs_usuario_${idUsuario}`;
}

// [Usuario / Perfil] Función 2 - Lee y combina las preferencias persistidas con los valores iniciales.
export async function leerPreferencias(idUsuario) {
  // [Usuario / Perfil] AsyncStorage - Espera la lectura y convierte los datos guardados desde JSON.
  const guardadas = await AsyncStorage.getItem(clavePreferencias(idUsuario));
  const parseadas = guardadas ? JSON.parse(guardadas) : {};
  return { ...PREFERENCIAS_DEFECTO, ...parseadas };
}

// [Usuario / Perfil] Función 3 - Combina los cambios y los guarda localmente para ese usuario.
export async function guardarPreferencias(idUsuario, preferencias) {
  // [Usuario / Perfil] Async/Await - Lee las opciones actuales y espera persistir el resultado combinado.
  const actuales = await leerPreferencias(idUsuario);
  const nuevas = { ...actuales, ...preferencias };
  await AsyncStorage.setItem(clavePreferencias(idUsuario), JSON.stringify(nuevas));
  return nuevas;
}
