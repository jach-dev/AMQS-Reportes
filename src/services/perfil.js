import { Directory, File, Paths } from 'expo-file-system';

import { abrirBaseDatos } from '../db/db';

// Función - Busca los datos del perfil y adapta los nombres de SQLite a la aplicación.
export async function obtenerPerfil(idUsuario) {
  // 1. Valida el ID antes de consultar la base.
  if (idUsuario == null) {
    throw new Error('ID_USUARIO_INVALIDO');
  }

  const db = await abrirBaseDatos();

  // 2. Lee los datos del usuario y su rol asociado.
  const fila = await db.getFirstAsync(
    `SELECT u.id, u.nombre_completo, u.usuario, u.correo, u.telefono,
            u.foto_perfil, u.activo, u.creado_en, r.nombre AS rol
     FROM usuarios u
     LEFT JOIN roles r ON r.id = u.rol_id
     WHERE u.id = ?`,
    [idUsuario],
  );

  // 3. Devuelve null si no hay usuario o prepara el objeto de perfil.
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

// Función - Actualiza nombre, correo y teléfono, traduciendo errores conocidos.
export async function actualizarPerfil(
  idUsuario,
  { nombreCompleto, correo, telefono } = {},
) {
  // 1. Actualiza los campos y detecta si el correo ya pertenece a otra cuenta.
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

  // 2. Informa si el ID no correspondía a una fila actualizada.
  if (resultado.changes === 0) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  return { ok: true };
}

// Función - Copia la foto elegida al almacenamiento de la app y registra su ruta.
export async function guardarFotoPerfil(idUsuario, uriOrigen) {
  // 1. Abre la base y valida que el archivo de origen exista.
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

    // 2. Comprueba la cuenta y prepara el directorio permanente de avatares.
    const base = await db.getFirstAsync(
      'SELECT foto_perfil FROM usuarios WHERE id = ?',
      [idUsuario],
    );
    if (!base) {
      throw new Error('USUARIO_NO_ENCONTRADO');
    }

    // 3. Copia la imagen y elimina una foto anterior administrada por la app.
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

    // 4. Guarda la nueva ruta en SQLite y devuelve el URI para mostrarla.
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
