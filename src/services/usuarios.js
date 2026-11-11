import { abrirBaseDatos } from '../db/db';
import { resetearContrasena } from './auth';
import { exigirRequisitosPassword, hashearPassword } from './password';
import { esAdmin } from './roles';
import { leerSesion } from './sesion';

export async function verificarPermisoAdmin() {
  // [Gestión de sesión] [Gestión de usuarios] Async/Await - Lee la sesión persistida para comprobar el rol actual.
  const sesion = await leerSesion();
  const rol = sesion?.usuario?.rol ?? null;
  if (!esAdmin(rol)) {
    throw new Error('SIN_PERMISO_ADMIN');
  }
}

export async function resetearContrasenaUsuario(idUsuario, nuevaPassword) {
  await verificarPermisoAdmin();
  await resetearContrasena(idUsuario, nuevaPassword);
  return { ok: true };
}

export async function listarUsuarios({
  incluirInactivos = false,
  soloInactivos = false,
  rol = null,
  busqueda = '',
} = {}) {
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();
  const condiciones = [];
  const parametros = [];

  if (soloInactivos) {
    condiciones.push('u.activo = 0');
  } else if (!incluirInactivos) {
    condiciones.push('u.activo = 1');
  }
  if (rol) {
    condiciones.push('r.nombre = ?');
    parametros.push(rol);
  }
  if (busqueda && busqueda.trim()) {
    condiciones.push('(u.nombre_completo LIKE ? OR u.usuario LIKE ? OR u.correo LIKE ?)');
    const termino = `%${busqueda.trim()}%`;
    parametros.push(termino, termino, termino);
  }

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

// [Registro de usuario] Función 3 - Verifica permisos y crea la cuenta con su rol y contraseña protegida.
export async function crearUsuario({ nombreCompleto, usuario, correo, rol, password }) {
  // [Registro de usuario] Seguridad - Confirma los permisos también antes de escribir en la base de datos.
  await verificarPermisoAdmin();
  exigirRequisitosPassword(password);
  const db = await abrirBaseDatos();

  // [Registro de usuario] SQLite - Busca el ID del rol y rechaza valores que no existan.
  const filaRol = await db.getFirstAsync('SELECT id FROM roles WHERE nombre = ?', [rol]);
  if (!filaRol) {
    throw new Error('ROL_INVALIDO');
  }

  // [Registro de usuario] Async/Await - Genera el hash y espera el INSERT antes de devolver el ID creado.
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

export async function actualizarUsuario(idUsuario, cambios = {}) {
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

  parametros.push(idUsuario);
  await db.runAsync(`UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`, parametros);
  return { ok: true };
}

export async function activarDesactivarUsuario(idUsuario) {
  await verificarPermisoAdmin();
  const db = await abrirBaseDatos();
  const fila = await db.getFirstAsync('SELECT activo FROM usuarios WHERE id = ?', [
    idUsuario,
  ]);
  if (!fila) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

  const activo = fila.activo ? 0 : 1;
  await db.runAsync('UPDATE usuarios SET activo = ? WHERE id = ?', [activo, idUsuario]);
  return { id: idUsuario, activo };
}
