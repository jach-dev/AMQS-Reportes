import { abrirBaseDatos } from '../db/db';
import { verificarCodigoRecuperacion } from './recuperacion';
import {
  exigirRequisitosPassword,
  hashearPassword,
  verificarPassword,
} from './password';

const MAX_INTENTOS_LOGIN = 5;
const DURACION_BLOQUEO_LOGIN_MS = 60 * 1000;

export async function login(usuario, password) {
  // [Login] Función 2 - Comprueba en SQLite que el usuario exista y su contraseña sea válida.
  // [Login] SQLite - Busca una cuenta activa y obtiene el hash para validarlo.
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    `SELECT u.id, u.usuario, u.nombre_completo, u.correo, u.foto_perfil, u.activo,
            u.password_hash, u.intentos_login_fallidos, u.login_bloqueado_hasta,
            r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.usuario = ? AND u.activo = 1`,
    [usuario],
  );

  // [Login] Validación - Si no hay cuenta activa, devuelve null al formulario.
  if (!fila) {
    return null;
  }

  // [Login] Contraseña - Compara la contraseña ingresada con el hash guardado.
  const ahora = Date.now();
  const desbloqueo = fila.login_bloqueado_hasta
    ? new Date(fila.login_bloqueado_hasta).getTime()
    : 0;

  if (desbloqueo > ahora) {
    const error = new Error('LOGIN_BLOQUEADO');
    error.segundosRestantes = Math.ceil((desbloqueo - ahora) / 1000);
    throw error;
  }

  if (fila.login_bloqueado_hasta) {
    await db.runAsync(
      `UPDATE usuarios
       SET intentos_login_fallidos = 0, login_bloqueado_hasta = NULL
       WHERE id = ?`,
      [fila.id],
    );
  }

  const valida = await verificarPassword(password, fila.password_hash);
  // [Login] Validación - Si no coincide, devuelve null para mostrar el error en LoginScreen.
  if (!valida) {
    const intentos = (fila.login_bloqueado_hasta ? 0 : fila.intentos_login_fallidos) + 1;
    const bloqueadoHasta =
      intentos >= MAX_INTENTOS_LOGIN
        ? new Date(Date.now() + DURACION_BLOQUEO_LOGIN_MS).toISOString()
        : null;
    await db.runAsync(
      `UPDATE usuarios
       SET intentos_login_fallidos = ?, login_bloqueado_hasta = ?
       WHERE id = ?`,
      [intentos, bloqueadoHasta, fila.id],
    );
    return null;
  }

  await db.runAsync(
    `UPDATE usuarios
     SET intentos_login_fallidos = 0, login_bloqueado_hasta = NULL
     WHERE id = ?`,
    [fila.id],
  );

  // [Login] Resultado - Devuelve los datos del usuario para crear la sesión.
  return {
    id: fila.id,
    usuario: fila.usuario,
    nombreCompleto: fila.nombre_completo,
    correo: fila.correo,
    fotoPerfil: fila.foto_perfil,
    rol: fila.rol,
  };
}

// [Recuperación de contraseña] Función 5 - Verifica el código y actualiza la clave del usuario en SQLite.
export async function cambiarPasswordConCodigo(correo, codigo, nuevaPassword) {
  const nuevaLimpia = String(nuevaPassword || '').trim();
  const correoLimpio = String(correo || '').trim();
  const correoNormalizado = correoLimpio.toLowerCase();
  const codigoLimpio = String(codigo || '').trim();
  // [Recuperación de contraseña] Validación - Revisa los requisitos de la nueva contraseña en el servicio.
  exigirRequisitosPassword(nuevaLimpia);
  // [Recuperación de contraseña] Async/Await - Confirma de nuevo que el código siga válido antes de guardar.
  const resultado = await verificarCodigoRecuperacion(correoLimpio, codigoLimpio);
  if (resultado.estado !== 'valido') {
    throw new Error(
      resultado.estado === 'incorrecto' ? 'CODIGO_INCORRECTO' : 'CODIGO_INVALIDO',
    );
  }

  const db = await abrirBaseDatos();
  const usuario = await db.getFirstAsync('SELECT id FROM usuarios WHERE LOWER(TRIM(correo)) = ?', [
    correoNormalizado,
  ]);
  if (!usuario) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  // [Recuperación de contraseña] SQLite - Guarda el hash y marca los códigos pendientes como usados.
  const passwordHash = await hashearPassword(nuevaLimpia);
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

// [Actualización de contraseña] Función 2 - Comprueba la clave actual y guarda el hash nuevo del usuario.
export async function cambiarPassword(idUsuario, actualPassword, nuevaPassword) {
  const actualLimpia = String(actualPassword || '').trim();
  const nuevaLimpia = String(nuevaPassword || '').trim();
  // [Actualización de contraseña] Validación - Aplica los requisitos también en el servicio antes de guardar.
  exigirRequisitosPassword(nuevaLimpia);
  const db = await abrirBaseDatos();

  // [Actualización de contraseña] SQLite - Busca una cuenta activa por su ID.
  const fila = await db.getFirstAsync(
    'SELECT id, password_hash FROM usuarios WHERE id = ? AND activo = 1',
    [idUsuario],
  );

  if (!fila) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  // [Actualización de contraseña] Verificación - Compara la contraseña actual con el hash almacenado.
  const valida = await verificarPassword(actualLimpia, fila.password_hash);
  if (!valida) {
    throw new Error('CONTRASEÑA_ACTUAL_INCORRECTA');
  }

  // [Actualización de contraseña] Async/Await - Calcula el hash nuevo y espera el UPDATE de SQLite.
  const passwordHash = await hashearPassword(nuevaLimpia);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    idUsuario,
  ]);

  return { ok: true };
}

export async function resetearContrasena(idUsuario, nuevaPassword) {
  exigirRequisitosPassword(nuevaPassword);
  const db = await abrirBaseDatos();
  const passwordHash = await hashearPassword(nuevaPassword);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    idUsuario,
  ]);
  return { ok: true };
}
