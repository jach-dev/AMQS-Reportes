import { Alert, Platform } from 'react-native';
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

import { abrirBaseDatos } from '../db/db';
import { abrirAjustesApp } from '../utils/permisos';
import { leerPreferencias } from './preferencias';
import { leerSesion } from './sesion';

// [Notificaciones] Configuración - Canal de Android y textos base de cada aviso.
const CANAL_AVISOS = 'avisos';

const TEXTOS = {
  estado: (titulo, estado) => ({
    titulo: 'Estado actualizado',
    mensaje: `"${titulo}" ahora está "${estado}".`,
  }),
  comentario: (titulo) => ({
    titulo: 'Nuevo comentario',
    mensaje: `Se agregó un comentario en "${titulo}".`,
  }),
};

// [Notificaciones] Función 1 - Muestra las notificaciones también con la app abierta.
export function configurarManejadorNotificaciones() {
  if (Platform.OS === 'web') return;

  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// [Notificaciones] Función 2 - Crea el canal de Android usado por los avisos locales.
export async function prepararCanalNotificaciones() {
  if (Platform.OS !== 'android') {
    return false;
  }

  try {
    await setNotificationChannelAsync(CANAL_AVISOS, {
      name: 'Avisos de incidencias',
      description: 'Cambios de estado y comentarios en tus incidencias.',
      importance: AndroidImportance.HIGH,
      lightColor: '#CBA81C',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      showBadge: true,
    });
    return true;
  } catch (error) {
    // [Notificaciones] Expo Go - No expone el proveedor interno del canal; se usa el canal de respaldo.
    if (__DEV__) console.warn('No se pudo preparar el canal de notificaciones:', error);
    return false;
  }
}

// [Notificaciones] Función 3 - Consulta el permiso del sistema sin mostrar diálogos.
export async function consultarPermisoNotificaciones() {
  if (Platform.OS === 'web') {
    return { granted: false, canAskAgain: false };
  }

  try {
    const actual = await getPermissionsAsync();
    return {
      granted: Boolean(actual.granted),
      canAskAgain: actual.canAskAgain !== false,
    };
  } catch (error) {
    if (__DEV__) console.warn('No se pudo consultar el permiso de notificaciones:', error);
    return { granted: false, canAskAgain: false };
  }
}

// [Notificaciones] Función 4 - Avisa que los avisos están desactivados y ofrece abrir los ajustes.
function avisarNotificacionesDesactivadas() {
  if (Platform.OS === 'web') return;

  Alert.alert(
    'Notificaciones desactivadas',
    'No se mostrarán avisos de incidencias en este dispositivo. Puedes activarlas cuando quieras desde los ajustes del sistema.',
    [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Abrir ajustes', onPress: abrirAjustesApp },
    ],
  );
}

// [Notificaciones] Función 5 - Comprueba el permiso y lo solicita si el sistema lo permite.
export async function asegurarPermisoNotificaciones() {
  if (Platform.OS === 'web') return false;

  const actual = await consultarPermisoNotificaciones();
  if (actual.granted) return true;

  if (actual.canAskAgain) {
    try {
      const solicitado = await requestPermissionsAsync();
      if (solicitado.granted) return true;
    } catch (error) {
      if (__DEV__) console.warn('No se pudo solicitar el permiso de notificaciones:', error);
    }
  }

  // [Notificaciones] Sin permiso - Se repite en cada apertura, incluso si Android ya no permite preguntar.
  avisarNotificacionesDesactivadas();
  return false;
}

// [Notificaciones] Helper - Muestra el aviso en el dispositivo sólo si el destinatario es quien está logueado.
async function emitirAvisoLocal({ usuarioId, tipo, incidenciaId, titulo, mensaje }) {
  if (Platform.OS === 'web') return;

  try {
    const sesion = await leerSesion();
    if (sesion?.usuario?.id !== usuarioId) return;

    const permiso = await consultarPermisoNotificaciones();
    if (!permiso.granted) return;

    await scheduleNotificationAsync({
      content: {
        title: titulo,
        body: mensaje,
        data: { tipo, incidenciaId },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
        channelId: CANAL_AVISOS,
      },
    });
  } catch (error) {
    // [Notificaciones] El aviso visible es best-effort: la fila en la bandeja ya quedó guardada.
    if (__DEV__) console.warn('No se pudo mostrar el aviso local:', error);
  }
}

// [Notificaciones] Función 6 - Inserta un aviso en el centro de notificaciones.
export async function crearNotificacion({
  usuarioId,
  tipo,
  origen = 'real',
  incidenciaId = null,
  titulo,
  mensaje,
}) {
  const db = await abrirBaseDatos();
  const fechaCreacion = new Date().toISOString();

  const resultado = await db.runAsync(
    `INSERT INTO notificaciones (usuario_id, tipo, origen, incidencia_id, titulo, mensaje, leida, fecha_creacion)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [usuarioId, tipo, origen, incidenciaId, titulo, mensaje, fechaCreacion],
  );

  await emitirAvisoLocal({ usuarioId, tipo, incidenciaId, titulo, mensaje });

  return resultado.lastInsertRowId;
}

// [Notificaciones] Función 7 - Devuelve los avisos del usuario, del más reciente al más antiguo.
export async function listarNotificaciones(usuarioId) {
  const db = await abrirBaseDatos();
  return db.getAllAsync(
    `SELECT id, usuario_id, tipo, origen, incidencia_id, titulo, mensaje, leida, fecha_creacion
     FROM notificaciones
     WHERE usuario_id = ?
     ORDER BY datetime(fecha_creacion) DESC, id DESC`,
    [usuarioId],
  );
}

// [Notificaciones] Función 8 - Cuenta los avisos pendientes de leer para la campana.
export async function contarNoLeidas(usuarioId) {
  if (!usuarioId) return 0;

  const db = await abrirBaseDatos();
  const fila = await db.getFirstAsync(
    'SELECT COUNT(*) AS c FROM notificaciones WHERE usuario_id = ? AND leida = 0',
    [usuarioId],
  );

  return fila?.c || 0;
}

// [Notificaciones] Función 9 - Marca un aviso como leído.
export async function marcarNotificacionLeida(idNotificacion) {
  const db = await abrirBaseDatos();
  await db.runAsync('UPDATE notificaciones SET leida = 1 WHERE id = ?', [idNotificacion]);
  return { ok: true };
}

// [Notificaciones] Función 10 - Marca todos los avisos del usuario como leídos.
export async function marcarTodasLeidas(usuarioId) {
  const db = await abrirBaseDatos();
  await db.runAsync('UPDATE notificaciones SET leida = 1 WHERE usuario_id = ?', [usuarioId]);
  return { ok: true };
}

// [Notificaciones] Función 11 - Avisa al reportante cuando otra persona cambia el estado de su incidencia.
export async function notificarCambioEstado({ incidencia, idActor, nuevoEstado }) {
  if (!incidencia) return;

  const { titulo, mensaje } = TEXTOS.estado(incidencia.titulo || 'Incidencia', nuevoEstado);
  const idReportante = incidencia.id_reportante;

  // [Notificaciones] Regla - Quien hace el cambio nunca recibe el aviso.
  if (!idReportante || idReportante === idActor) return;

  const preferencias = await leerPreferencias(idReportante).catch(() => null);
  if (!preferencias?.notifLocales || !preferencias.notifCambioEstado) return;

  return crearNotificacion({
    usuarioId: idReportante,
    tipo: 'estado',
    origen: 'real',
    incidenciaId: incidencia.id,
    titulo,
    mensaje,
  });
}

// [Notificaciones] Función 12 - Avisa al reportante cuando otra persona comenta su incidencia.
export async function notificarComentario({ incidencia, idActor }) {
  if (!incidencia) return;

  const { titulo, mensaje } = TEXTOS.comentario(incidencia.titulo || 'Incidencia');
  const idReportante = incidencia.id_reportante;

  // [Notificaciones] Regla - Quien escribe nunca recibe el aviso.
  if (!idReportante || idReportante === idActor) return;

  const preferencias = await leerPreferencias(idReportante).catch(() => null);
  if (!preferencias?.notifLocales || !preferencias.notifComentarios) return;

  return crearNotificacion({
    usuarioId: idReportante,
    tipo: 'comentario',
    origen: 'real',
    incidenciaId: incidencia.id,
    titulo,
    mensaje,
  });
}
