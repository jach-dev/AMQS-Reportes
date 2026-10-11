import AsyncStorage from '@react-native-async-storage/async-storage';

// Valores usados cuando todavía no existen preferencias guardadas.
const PREFERENCIAS_DEFECTO = {
  notifCambioEstado: true,
  notifComentarios: true,
  filtroDefecto: 'Todos',
  ordenDefecto: 'Más recientes',
  temaOscuro: false,
};

// Función - Construye una clave de almacenamiento independiente para cada usuario.
function clavePreferencias(idUsuario) {
  return `prefs_usuario_${idUsuario}`;
}

// Función - Lee las preferencias guardadas y completa los valores que falten.
export async function leerPreferencias(idUsuario) {
  // 1. Lee las preferencias del usuario y convierte el JSON si existe.
  const guardadas = await AsyncStorage.getItem(clavePreferencias(idUsuario));
  // 2. Completa con los valores predeterminados las preferencias no guardadas.
  const parseadas = guardadas ? JSON.parse(guardadas) : {};
  return { ...PREFERENCIAS_DEFECTO, ...parseadas };
}

// Función - Combina las preferencias nuevas con las actuales y las persiste.
export async function guardarPreferencias(idUsuario, preferencias) {
  // 1. Lee los valores actuales y combina las preferencias recibidas.
  const actuales = await leerPreferencias(idUsuario);
  const nuevas = { ...actuales, ...preferencias };
  // 2. Persiste la combinación y devuelve el nuevo conjunto de preferencias.
  await AsyncStorage.setItem(clavePreferencias(idUsuario), JSON.stringify(nuevas));
  return nuevas;
}
