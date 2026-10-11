import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFERENCIAS_DEFECTO = {
  notifCambioEstado: true,
  notifComentarios: true,
  filtroDefecto: 'Todos',
  ordenDefecto: 'Más recientes',
  temaOscuro: false,
};

function clavePreferencias(idUsuario) {
  return `prefs_usuario_${idUsuario}`;
}

export async function leerPreferencias(idUsuario) {
  const guardadas = await AsyncStorage.getItem(clavePreferencias(idUsuario));
  const parseadas = guardadas ? JSON.parse(guardadas) : {};
  return { ...PREFERENCIAS_DEFECTO, ...parseadas };
}

export async function guardarPreferencias(idUsuario, preferencias) {
  const actuales = await leerPreferencias(idUsuario);
  const nuevas = { ...actuales, ...preferencias };
  await AsyncStorage.setItem(clavePreferencias(idUsuario), JSON.stringify(nuevas));
  return nuevas;
}
