import { abrirBaseDatos } from '../db/db';
import { verificarCodigoRecuperacion } from './recuperacion';
import { hashearPassword, verificarPassword } from './password';

// Función - Valida las credenciales contra SQLite y devuelve los datos de sesión.
export async function login(usuario, password) {
  // 1. Obtiene la conexión y busca una cuenta activa por usuario.
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    `SELECT u.id, u.usuario, u.nombre_completo, u.correo, u.foto_perfil, u.activo,
            u.password_hash, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.usuario = ? AND u.activo = 1`,
    [usuario],
  );

  // 2. Rechaza la autenticación si no existe una cuenta coincidente.
  if (!fila) {
    return null;
  }

  // 3. Comprueba el hash y devuelve el perfil necesario para la sesión.
  const valida = await verificarPassword(password, fila.password_hash);
  if (!valida) {
    return null;
  }

  return {
    id: fila.id,
    usuario: fila.usuario,
    nombreCompleto: fila.nombre_completo,
    correo: fila.correo,
    fotoPerfil: fila.foto_perfil,
    rol: fila.rol,
  };
}

// Función - Cambia la contraseña después de validar el código enviado por correo.
export async function cambiarPasswordConCodigo(correo, codigo, nuevaPassword) {
  // 1. Verifica que el código de recuperación sea válido.
  const resultado = await verificarCodigoRecuperacion(correo, codigo);
  if (resultado.estado !== 'valido') {
    throw new Error(
      resultado.estado === 'incorrecto' ? 'CODIGO_INCORRECTO' : 'CODIGO_INVALIDO',
    );
  }

  // 2. Busca la cuenta asociada al correo.
  const db = await abrirBaseDatos();
  const usuario = await db.getFirstAsync('SELECT id FROM usuarios WHERE correo = ?', [
    correo,
  ]);
  if (!usuario) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  // 3. Guarda el nuevo hash y marca los códigos pendientes como usados.
  const passwordHash = await hashearPassword(nuevaPassword);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    usuario.id,
  ]);
  await db.runAsync(
    'UPDATE codigos_recuperacion SET usado = 1 WHERE usuario_id = ? AND usado = 0',
    [usuario.id],
  );

  return { ok: true };
}

// Función - Verifica la contraseña actual y guarda la nueva para una cuenta activa.
export async function cambiarPassword(idUsuario, actualPassword, nuevaPassword) {
  // 1. Busca el hash de la contraseña actual de la cuenta.
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    'SELECT id, password_hash FROM usuarios WHERE id = ? AND activo = 1',
    [idUsuario],
  );

  if (!fila) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  // 2. Comprueba la contraseña y guarda su nuevo hash.
  const valida = await verificarPassword(actualPassword, fila.password_hash);
  if (!valida) {
    throw new Error('CONTRASEÑA_ACTUAL_INCORRECTA');
  }

  const passwordHash = await hashearPassword(nuevaPassword);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    idUsuario,
  ]);

  return { ok: true };
}

// Función - Guarda una nueva contraseña para una cuenta indicada por su ID.
export async function resetearContrasena(idUsuario, nuevaPassword) {
  // 1. Genera el hash y actualiza la fila del usuario.
  const db = await abrirBaseDatos();
  const passwordHash = await hashearPassword(nuevaPassword);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    idUsuario,
  ]);
  return { ok: true };
}
