import { abrirBaseDatos } from '../db/db';
import { resetearContrasena } from './auth';
import { hashearPassword } from './password';
import { esAdmin } from './roles';
import { leerSesion } from './sesion';

// Función - Comprueba que la sesión guardada pertenece a un rol administrador.
export async function verificarPermisoAdmin() {
  // 1. Lee el rol guardado en la sesión.
  const sesion = await leerSesion();
  const rol = sesion?.usuario?.rol ?? null;
  // 2. Detiene la operación si el rol no tiene permisos administrativos.
  if (!esAdmin(rol)) {
    throw new Error('SIN_PERMISO_ADMIN');
  }
}

// Función - Verifica permisos y restablece la contraseña de otra cuenta.
export async function resetearContrasenaUsuario(idUsuario, nuevaPassword) {
  // 1. Verifica el rol y delega el cambio de contraseña al servicio de autenticación.
  await verificarPermisoAdmin();
  await resetearContrasena(idUsuario, nuevaPassword);
  return { ok: true };
}

// Función - Lista usuarios aplicando los filtros de estado y rol solicitados.
export async function listarUsuarios({ incluirInactivos = false, rol = null } = {}) {
  // 1. Verifica permisos y prepara las condiciones de búsqueda.
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();
  const condiciones = [];
  const parametros = [];

  if (!incluirInactivos) {
    condiciones.push('u.activo = 1');
  }
  if (rol) {
    condiciones.push('r.nombre = ?');
    parametros.push(rol);
  }

  // 2. Consulta los usuarios con los filtros y el orden elegidos.
  return db.getAllAsync(
    `SELECT u.id, u.nombre_completo, u.usuario, u.correo, u.telefono,
            u.foto_perfil, u.activo, u.creado_en, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     ${condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : ''}
     ORDER BY u.nombre_completo`,
    parametros,
  );
}

// Función - Valida el rol, cifra la contraseña y crea una cuenta nueva.
export async function crearUsuario({ nombreCompleto, usuario, correo, rol, password }) {
  // 1. Verifica permisos y comprueba que el rol exista.
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();

  const filaRol = await db.getFirstAsync('SELECT id FROM roles WHERE nombre = ?', [rol]);
  if (!filaRol) {
    throw new Error('ROL_INVALIDO');
  }

  // 2. Genera el hash e inserta al usuario; devuelve el ID creado.
  const passwordHash = await hashearPassword(password);
  const resultado = await db.runAsync(
    `INSERT INTO usuarios (
       nombre_completo, usuario, correo, password_hash, rol_id, activo, creado_en
     ) VALUES (?, ?, ?, ?, ?, 1, ?)`,
    [
      nombreCompleto,
      usuario,
      correo,
      passwordHash,
      filaRol.id,
      new Date().toISOString(),
    ],
  );

  return { id: resultado.lastInsertRowId };
}

// Función - Actualiza solo los campos recibidos para el usuario indicado.
export async function actualizarUsuario(idUsuario, cambios = {}) {
  // 1. Verifica permisos y prepara los campos que deben cambiar.
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();
  const campos = [];
  const parametros = [];

  if (cambios.nombreCompleto !== undefined) {
    campos.push('nombre_completo = ?');
    parametros.push(cambios.nombreCompleto);
  }
  if (cambios.usuario !== undefined) {
    campos.push('usuario = ?');
    parametros.push(cambios.usuario);
  }
  if (cambios.correo !== undefined) {
    campos.push('correo = ?');
    parametros.push(cambios.correo);
  }
  if (cambios.telefono !== undefined) {
    campos.push('telefono = ?');
    parametros.push(cambios.telefono);
  }
  // 2. Valida el rol si fue modificado y termina si no hay cambios.
  if (cambios.rol !== undefined) {
    const filaRol = await db.getFirstAsync('SELECT id FROM roles WHERE nombre = ?', [
      cambios.rol,
    ]);
    if (!filaRol) {
      throw new Error('ROL_INVALIDO');
    }
    campos.push('rol_id = ?');
    parametros.push(filaRol.id);
  }

  if (!campos.length) {
    return { ok: false };
  }

  // 3. Ejecuta el UPDATE dinámico con los valores parametrizados.
  parametros.push(idUsuario);
  await db.runAsync(`UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`, parametros);
  return { ok: true };
}

// Función - Alterna el estado activo de una cuenta y devuelve el nuevo valor.
export async function activarDesactivarUsuario(idUsuario) {
  // 1. Verifica permisos y lee el estado actual.
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();
  const fila = await db.getFirstAsync('SELECT activo FROM usuarios WHERE id = ?', [
    idUsuario,
  ]);
  if (!fila) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  // 2. Invierte el estado actual, actualiza SQLite y devuelve el nuevo valor.
  const activo = fila.activo ? 0 : 1;
  await db.runAsync('UPDATE usuarios SET activo = ? WHERE id = ?', [activo, idUsuario]);
  return { id: idUsuario, activo };
}
