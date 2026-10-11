import { Directory, File, Paths } from 'expo-file-system';

import { abrirBaseDatos } from '../db/db';

// [Usuario / Perfil] [Gestión de usuarios] Función 1 - Lee los datos del perfil; también se usa al editar cuentas.
export async function obtenerPerfil(idUsuario) {
  if (idUsuario == null) {
    throw new Error('ID_USUARIO_INVALIDO');
  }

  // [Usuario / Perfil] Async/Await - Espera abrir SQLite y consultar la cuenta antes de devolver sus datos.
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    `SELECT u.id, u.nombre_completo, u.usuario, u.correo, u.telefono,
            u.foto_perfil, u.activo, u.creado_en, r.nombre AS rol
     FROM usuarios u
     LEFT JOIN roles r ON r.id = u.rol_id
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
    rol: fila.rol ?? '',
  };
}

// [Usuario / Perfil] Función 2 - Actualiza nombre, correo y teléfono de la cuenta en SQLite.
export async function actualizarPerfil(
  idUsuario,
  { nombreCompleto, correo, telefono } = {},
) {
  // [Usuario / Perfil] SQLite - Ejecuta el UPDATE y distingue un correo duplicado o una cuenta inexistente.
  const db = await abrirBaseDatos();
  let resultado;
  try {
    resultado = await db.runAsync(
      'UPDATE usuarios SET nombre_completo = ?, correo = ?, telefono = ? WHERE id = ?',
      [nombreCompleto, correo, telefono ?? null, idUsuario],
    );
  } catch (error) {
    if (error?.message?.includes('UNIQUE constraint failed: usuarios.correo')) {
      throw new Error('CORREO_DUPLICADO');
    }
    throw error;
  }

  if (resultado.changes === 0) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  return { ok: true };
}

// [Usuario / Perfil] Función 3 - Copia la foto elegida y guarda su ruta en la fila del usuario.
export async function guardarFotoPerfil(idUsuario, uriOrigen) {
  // [Usuario / Perfil] Async/Await - Espera SQLite y las operaciones de archivo durante el guardado de la foto.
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

    const base = await db.getFirstAsync(
      'SELECT foto_perfil FROM usuarios WHERE id = ?',
      [idUsuario],
    );
    if (!base) {
      throw new Error('USUARIO_NO_ENCONTRADO');
    }

    // [Usuario / Perfil] Archivo local - Copia la imagen a documentos de la app antes de guardar la ruta.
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

    const resultado = await db.runAsync('UPDATE usuarios SET foto_perfil = ? WHERE id = ?', [
      destino.uri,
      idUsuario,
    ]);
    if (resultado.changes === 0) {
      throw new Error('USUARIO_NO_ENCONTRADO');
    }

    return { uri: destino.uri };
  } catch (error) {
    if (['FOTO_ORIGEN_INVALIDO', 'USUARIO_NO_ENCONTRADO'].includes(error.message)) {
      throw error;
    }
    throw new Error('FOTO_COPIA_ERROR');
  }
}
