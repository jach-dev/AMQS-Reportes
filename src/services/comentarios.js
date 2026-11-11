import { abrirBaseDatos } from '../db/db';
import { esAdmin } from './roles';
import { notificarComentario } from './notificaciones';

const LIMITE_CONTENIDO = 500;

const SELECT_COMENTARIO = `
  SELECT c.id, c.incidencia_id, c.id_usuario, c.contenido, c.fecha_creacion,
         u.nombre_completo AS autor_nombre, u.usuario AS autor_usuario,
         u.foto_perfil AS autor_foto
  FROM incidencia_comentarios c
  JOIN usuarios u ON u.id = c.id_usuario
`;

export async function listarComentarios(idIncidencia) {
  const db = await abrirBaseDatos();
  return db.getAllAsync(
    `${SELECT_COMENTARIO}
     WHERE c.incidencia_id = ?
     ORDER BY datetime(c.fecha_creacion) DESC, c.id DESC`,
    [idIncidencia],
  );
}

export async function crearComentario({ idIncidencia, idUsuario, contenido }) {
  const texto = String(contenido || '').trim();

  if (!texto) {
    throw new Error('COMENTARIO_VACIO');
  }

  if (texto.length > LIMITE_CONTENIDO) {
    throw new Error('COMENTARIO_LARGO');
  }

  const db = await abrirBaseDatos();
  const fechaCreacion = new Date().toISOString();

  const resultado = await db.runAsync(
    `INSERT INTO incidencia_comentarios (incidencia_id, id_usuario, contenido, fecha_creacion)
     VALUES (?, ?, ?, ?)`,
    [idIncidencia, idUsuario, texto, fechaCreacion],
  );

  const incidencia = await db.getFirstAsync(
    'SELECT id, titulo, id_reportante FROM incidencias WHERE id = ?',
    [idIncidencia],
  );

  if (incidencia) {
    // [Notificaciones] Aviso best-effort: un fallo al notificar no revierte el comentario.
    try {
      await notificarComentario({ incidencia, idActor: idUsuario });
    } catch (error) {
      if (__DEV__) console.error('Error al notificar el comentario:', error);
    }
  }

  return db.getFirstAsync(
    `${SELECT_COMENTARIO} WHERE c.id = ?`,
    [resultado.lastInsertRowId],
  );
}

export async function eliminarComentario({ idComentario, idUsuario, rolActor }) {
  const db = await abrirBaseDatos();
  const comentario = await db.getFirstAsync(
    'SELECT id_usuario FROM incidencia_comentarios WHERE id = ?',
    [idComentario],
  );

  if (!comentario) {
    throw new Error('COMENTARIO_NO_ENCONTRADO');
  }

  if (comentario.id_usuario !== idUsuario && !esAdmin(rolActor)) {
    throw new Error('SIN_PERMISO');
  }

  await db.runAsync('DELETE FROM incidencia_comentarios WHERE id = ?', [idComentario]);
  return { ok: true };
}
