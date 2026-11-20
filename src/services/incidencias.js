import { Directory, File, Paths } from 'expo-file-system';
import * as Crypto from 'expo-crypto';

import { abrirBaseDatos } from '../db/db';
import { esAdmin } from './roles';
import { notificarCambioEstado } from './notificaciones';

function generarNombreFoto(uriOrigen = '') {
  const limpio = String(uriOrigen).split('?')[0];
  const punto = limpio.lastIndexOf('.');
  const extension = punto >= 0 && limpio.length - punto <= 6 ? limpio.slice(punto) : '.jpg';
  return `incidencia_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${extension}`;
}

async function copiarFoto(uriOrigen) {
  try {
    // Las fotos se guardan en documentos (no en caché) para que sigan disponibles en el detalle.
    const directorio = new Directory(Paths.document, 'incidencias_fotos');
    await directorio.create({ idempotent: true, intermediates: true });
    const destino = new File(directorio, generarNombreFoto(uriOrigen));
    const origen = new File(uriOrigen);
    await origen.copy(destino);
    return destino.uri;
  } catch (error) {
    if (__DEV__) console.error('Error al copiar foto de incidencia:', error);
    return uriOrigen;
  }
}

function generarNombreAudio(uriOrigen = '') {
  const limpio = String(uriOrigen).split('?')[0];
  const punto = limpio.lastIndexOf('.');
  const extension = punto >= 0 && limpio.length - punto <= 6 ? limpio.slice(punto) : '.m4a';
  return `incidencia_audio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${extension}`;
}

async function copiarAudio(uriOrigen) {
  try {
    // El audio se guarda en documentos (no en cache) para que siga disponible en el detalle.
    const directorio = new Directory(Paths.document, 'incidencias_audio');
    if (!directorio.exists) {
      directorio.create();
    }
    const destino = new File(directorio, generarNombreAudio(uriOrigen));
    const origen = new File(uriOrigen);
    await origen.copy(destino);
    return destino.uri;
  } catch (error) {
    if (__DEV__) console.error('Error al copiar audio de incidencia:', error);
    return uriOrigen;
  }
}

export async function crearIncidencia({
  titulo,
  descripcion,
  categoria,
  prioridad,
  ubicacionTexto = null,
  lat = null,
  lng = null,
  fotos = [],
  audioUri = null,
  idReportante,
}) {
  const db = await abrirBaseDatos();
  const tituloLimpio = (titulo || '').trim();

  const fechaCreacion = new Date().toISOString();
  const audioGuardado = audioUri ? await copiarAudio(audioUri) : null;

  const resultado = await db.runAsync(
    `INSERT INTO incidencias (titulo, descripcion, categoria, prioridad, estado, id_reportante, ubicacion_texto, lat, lng, audio_uri, fecha_creacion)
     VALUES (?, ?, ?, ?, 'Pendiente', ?, ?, ?, ?, ?, ?)`,
    [tituloLimpio, descripcion.trim(), categoria, prioridad || null, idReportante, ubicacionTexto, lat, lng, audioGuardado, fechaCreacion],
  );

  const incidenciaId = resultado.lastInsertRowId;

  await db.runAsync(
    `INSERT INTO incidencia_historial (incidencia_id, estado, fecha, id_actor)
     VALUES (?, 'Pendiente', ?, ?)`,
    [incidenciaId, fechaCreacion, idReportante],
  );

  if (Array.isArray(fotos) && fotos.length > 0) {
    for (const foto of fotos) {
      if (!foto) continue;
      const uriCopiada = await copiarFoto(foto);
      await db.runAsync(
        `INSERT INTO incidencia_fotos (incidencia_id, uri_foto) VALUES (?, ?)`,
        [incidenciaId, uriCopiada],
      );
    }
  }

  return { ok: true, id: incidenciaId };
}

export async function listarIncidencias({ estado = 'Todos', busqueda = '' } = {}) {
  const db = await abrirBaseDatos();
  let sql = `
    SELECT i.id, i.titulo, i.descripcion, i.categoria, i.prioridad, i.estado, i.fecha_creacion,
           u.nombre_completo AS reportante_nombre, u.usuario AS reportante_usuario
    FROM incidencias i
    JOIN usuarios u ON u.id = i.id_reportante
  `;
  const condiciones = [];
  const params = [];

  if (estado && estado !== 'Todos') {
    condiciones.push('i.estado = ?');
    params.push(estado);
  }

  if (busqueda && busqueda.trim()) {
    condiciones.push('(i.titulo LIKE ? OR i.descripcion LIKE ? OR i.categoria LIKE ?)');
    const term = `%${busqueda.trim()}%`;
    params.push(term, term, term);
  }

  if (condiciones.length > 0) {
    sql += ' WHERE ' + condiciones.join(' AND ');
  }
  sql += ' ORDER BY datetime(i.fecha_creacion) DESC';

  const filas = await db.getAllAsync(sql, params);
  return filas;
}

export async function obtenerIncidencia(id) {
  const db = await abrirBaseDatos();
  const incidencia = await db.getFirstAsync(
    `SELECT i.*, u.nombre_completo AS reportante_nombre, u.usuario AS reportante_usuario, u.correo AS reportante_correo
     FROM incidencias i
     JOIN usuarios u ON u.id = i.id_reportante
     WHERE i.id = ?`,
    [id],
  );

  if (!incidencia) return null;

  const fotos = await db.getAllAsync(
    `SELECT id, uri_foto, fecha_creacion FROM incidencia_fotos WHERE incidencia_id = ? ORDER BY id ASC`,
    [id],
  );

  return { ...incidencia, fotos };
}

export async function cambiarEstado(idIncidencia, nuevoEstado, rolActor, idActor = null) {
  if (!esAdmin(rolActor)) {
    throw new Error('SIN_PERMISO');
  }

  const estadosValidos = ['Pendiente', 'En Proceso', 'Resuelta'];
  if (!estadosValidos.includes(nuevoEstado)) {
    throw new Error('ESTADO_INVALIDO');
  }

  const db = await abrirBaseDatos();
  const fechaActualizacion = new Date().toISOString();

  const incidencia = await db.getFirstAsync(
    'SELECT id, titulo, id_reportante, estado FROM incidencias WHERE id = ?',
    [idIncidencia],
  );

  if (incidencia?.estado === nuevoEstado) {
    return { ok: true, sinCambios: true };
  }

  await db.runAsync(
    `UPDATE incidencias SET estado = ?, fecha_actualizacion = ? WHERE id = ?`,
    [nuevoEstado, fechaActualizacion, idIncidencia],
  );

  await db.runAsync(
    `INSERT INTO incidencia_historial (incidencia_id, estado, fecha, id_actor)
     VALUES (?, ?, ?, ?)`,
    [idIncidencia, nuevoEstado, fechaActualizacion, idActor],
  );

  if (incidencia) {
    // [Notificaciones] Aviso best-effort: un fallo al notificar no revierte el cambio de estado.
    try {
      await notificarCambioEstado({ incidencia, idActor, nuevoEstado });
    } catch (error) {
      if (__DEV__) console.error('Error al notificar el cambio de estado:', error);
    }
  }

  return { ok: true };
}

export async function obtenerConteos() {
  const db = await abrirBaseDatos();
  const total = await db.getFirstAsync('SELECT COUNT(*) AS c FROM incidencias');
  const pendientes = await db.getFirstAsync("SELECT COUNT(*) AS c FROM incidencias WHERE estado = 'Pendiente'");
  const enProceso = await db.getFirstAsync("SELECT COUNT(*) AS c FROM incidencias WHERE estado = 'En Proceso'");
  const resueltas = await db.getFirstAsync("SELECT COUNT(*) AS c FROM incidencias WHERE estado = 'Resuelta'");

  return {
    total: total?.c || 0,
    pendientes: pendientes?.c || 0,
    enProceso: enProceso?.c || 0,
    resueltas: resueltas?.c || 0,
  };
}

export async function obtenerRecientes(limite = 5) {
  const db = await abrirBaseDatos();
  const filas = await db.getAllAsync(
    `SELECT i.id, i.titulo, i.categoria, i.estado, i.fecha_creacion
     FROM incidencias i
     ORDER BY datetime(i.fecha_creacion) DESC
     LIMIT ?`,
    [limite],
  );
  return filas;
}
