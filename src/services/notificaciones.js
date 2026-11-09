import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { abrirBaseDatos } from '../db/db';
import { abrirAjustesApp } from '../utils/permisos';
import { leerPreferencias } from './preferencias';

// [Notificaciones] Configuración - Canal de Android y textos base de cada aviso.
const CANAL_AVISOS = 'avisos';

// [Notificaciones] Estado - Indica si el canal personalizado se pudo crear en este entorno.
let canalDisponible = false;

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

  Notifications.setNotificationHandler({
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
    canalDisponible = false;
    return false;
  }

  try {
    await Notifications.setNotificationChannelAsync(CANAL_AVISOS, {
      name: 'Avisos de incidencias',
      description: 'Cambios de estado y comentarios en tus incidencias.',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#CBA81C',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      showBadge: true,
    });
    canalDisponible = true;
    return true;
  } catch (error) {
    // [Notificaciones] Expo Go - No expone el proveedor interno del canal; se usa el canal de respaldo.
    canalDisponible = false;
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
    const actual = await Notifications.getPermissionsAsync();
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
      const solicitado = await Notifications.requestPermissionsAsync();
      if (solicitado.granted) return true;
    } catch (error) {
      if (__DEV__) console.warn('No se pudo solicitar el permiso de notificaciones:', error);
    }
  }

  // [Notificaciones] Sin permiso - Se repite en cada apertura, incluso si Android ya no permite preguntar.
  avisarNotificacionesDesactivadas();
  return false;
}

// [Notificaciones] Función 6 - Programa una notificación local en este dispositivo.
export async function programarNotificacionLocal({
  titulo,
  mensaje,
  segundos = 1,
  data = {},
}) {
  if (Platform.OS === 'web') return null;

  const espera = Math.max(1, Math.round(Number(segundos) || 1));
  const trigger = {
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds: espera,
  };

  // [Notificaciones] Canal - Solo se indica si existe; en Expo Go se usa el canal de respaldo.
  if (canalDisponible) {
    trigger.channelId = CANAL_AVISOS;
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: titulo,
      body: mensaje,
      sound: true,
      data,
    },
    trigger,
  });
}

// [Notificaciones] Función 7 - Inserta un aviso en el centro de notificaciones.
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

  return resultado.lastInsertRowId;
}

// [Notificaciones] Función 8 - Devuelve los avisos del usuario, del más reciente al más antiguo.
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

// [Notificaciones] Función 9 - Cuenta los avisos pendientes de leer para la campana.
export async function contarNoLeidas(usuarioId) {
  if (!usuarioId) return 0;

  const db = await abrirBaseDatos();
  const fila = await db.getFirstAsync(
    'SELECT COUNT(*) AS c FROM notificaciones WHERE usuario_id = ? AND leida = 0',
    [usuarioId],
  );

  return fila?.c || 0;
}

// [Notificaciones] Función 10 - Marca un aviso como leído.
export async function marcarNotificacionLeida(idNotificacion) {
  const db = await abrirBaseDatos();
  await db.runAsync('UPDATE notificaciones SET leida = 1 WHERE id = ?', [idNotificacion]);
  return { ok: true };
}

// [Notificaciones] Función 11 - Marca todos los avisos del usuario como leídos.
export async function marcarTodasLeidas(usuarioId) {
  const db = await abrirBaseDatos();
  await db.runAsync('UPDATE notificaciones SET leida = 1 WHERE usuario_id = ?', [usuarioId]);
  return { ok: true };
}

// [Notificaciones] Función 12 - Registra en el centro y muestra un aviso local para el actor.
async function registrarAvisoLocalDeActor({
  usuarioId,
  tipo,
  clavePreferencia,
  incidenciaId,
  titulo,
  mensaje,
}) {
  const preferencias = await leerPreferencias(usuarioId);
  if (!preferencias.notifLocales || !preferencias[clavePreferencia]) return null;

  await crearNotificacion({
    usuarioId,
    tipo,
    origen: 'local',
    incidenciaId,
    titulo,
    mensaje,
  });

  // [Notificaciones] Permiso - Solo se programa el aviso del sistema si está concedido; nunca se cambia la preferencia.
  const permiso = await consultarPermisoNotificaciones();
  if (!permiso.granted) return null;

  return programarNotificacionLocal({
    titulo,
    mensaje,
    segundos: 1,
    data: incidenciaId ? { incidenciaId } : {},
  });
}

// [Notificaciones] Función 13 - Avisa al reportante cuando cambia el estado de su incidencia.
export async function notificarCambioEstado({ incidencia, idActor, nuevoEstado }) {
  if (!incidencia) return;

  const { titulo, mensaje } = TEXTOS.estado(incidencia.titulo || 'Incidencia', nuevoEstado);
  const idReportante = incidencia.id_reportante;

  if (idReportante && idReportante !== idActor) {
    const preferencias = await leerPreferencias(idReportante).catch(() => null);
    if (preferencias?.notifCambioEstado) {
      await crearNotificacion({
        usuarioId: idReportante,
        tipo: 'estado',
        origen: 'real',
        incidenciaId: incidencia.id,
        titulo,
        mensaje,
      });
    }
  }

  if (idActor) {
    await registrarAvisoLocalDeActor({
      usuarioId: idActor,
      tipo: 'estado',
      clavePreferencia: 'notifCambioEstado',
      incidenciaId: incidencia.id,
      titulo,
      mensaje,
    });
  }
}

// [Notificaciones] Función 14 - Avisa al reportante cuando agregan un comentario a su incidencia.
export async function notificarComentario({ incidencia, idActor }) {
  if (!incidencia) return;

  const { titulo, mensaje } = TEXTOS.comentario(incidencia.titulo || 'Incidencia');
  const idReportante = incidencia.id_reportante;

  if (idReportante && idReportante !== idActor) {
    const preferencias = await leerPreferencias(idReportante).catch(() => null);
    if (preferencias?.notifComentarios) {
      await crearNotificacion({
        usuarioId: idReportante,
        tipo: 'comentario',
        origen: 'real',
        incidenciaId: incidencia.id,
        titulo,
        mensaje,
      });
    }
  }

  if (idActor) {
    await registrarAvisoLocalDeActor({
      usuarioId: idActor,
      tipo: 'comentario',
      clavePreferencia: 'notifComentarios',
      incidenciaId: incidencia.id,
      titulo,
      mensaje,
    });
  }
}
