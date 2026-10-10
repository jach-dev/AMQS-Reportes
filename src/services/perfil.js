import { Directory, File, Paths } from 'expo-file-system';

import { abrirBaseDatos } from '../db/db';

export async function obtenerPerfil(idUsuario) {
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    `SELECT u.id, u.nombre_completo, u.usuario, u.correo, u.telefono,
            u.foto_perfil, u.activo, u.creado_en, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.id = ?`,
    [idUsuario],
  );

  if (!fila) {
    return null;
  }

  return {
    id: fila.id,
    nombreCompleto: fila.nombre_completo,
    usuario: fila.usuario,
    correo: fila.correo,
    telefono: fila.telefono,
    fotoPerfil: fila.foto_perfil,
    activo: fila.activo,
    creadoEn: fila.creado_en,
    rol: fila.rol,
  };
}

export async function actualizarPerfil(idUsuario, { nombreCompleto, telefono } = {}) {
  const db = await abrirBaseDatos();
  await db.runAsync(
    'UPDATE usuarios SET nombre_completo = ?, telefono = ? WHERE id = ?',
    [nombreCompleto, telefono ?? null, idUsuario],
  );
  return { ok: true };
}

export async function guardarFotoPerfil(idUsuario, uriOrigen) {
  const db = await abrirBaseDatos();

  try {
    let origen;
    try {
      origen = new File(uriOrigen);
    } catch {
      throw new Error('FOTO_ORIGEN_INVALIDO');
    }

    if (!origen.exists) {
      throw new Error('FOTO_ORIGEN_INVALIDO');
    }

    const directorio = new Directory(Paths.document, 'avatars');
    await directorio.create({ idempotent: true, intermediates: true });

    const nombre = (uriOrigen.split('/').pop() || '').split('?')[0];
    const punto = nombre.lastIndexOf('.');
    const extension = punto >= 0 ? nombre.slice(punto) : '.jpg';

    const destino = new File(
      directorio,
      `usuario_${idUsuario}_${Date.now()}${extension}`,
    );
    await origen.copy(destino);

    const base = await db.getFirstAsync(
      'SELECT foto_perfil FROM usuarios WHERE id = ?',
      [idUsuario],
    );
    if (
      base &&
      base.foto_perfil &&
      base.foto_perfil.startsWith('file://') &&
      base.foto_perfil.includes('/avatars/')
    ) {
      try {
        const anterior = new File(base.foto_perfil);
        if (anterior.uri !== destino.uri && anterior.exists) {
          await anterior.delete();
        }
      } catch {}
    }

    await db.runAsync('UPDATE usuarios SET foto_perfil = ? WHERE id = ?', [
      destino.uri,
      idUsuario,
    ]);

    return { uri: destino.uri };
  } catch (error) {
    if (error.message === 'FOTO_ORIGEN_INVALIDO') {
      throw error;
    }
    throw new Error('FOTO_COPIA_ERROR');
  }
}