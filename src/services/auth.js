import * as Crypto from 'expo-crypto';

import { abrirBaseDatos } from '../db/db';
import { verificarCodigoRecuperacion } from './recuperacion';

const SALT = 'amqs-salt-2026';

export async function hashearPassword(password) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}${password}`);
}

export async function verificarPassword(password, hash) {
  const calculado = await hashearPassword(password);
  return calculado === hash;
}

export async function login(usuario, password) {
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    `SELECT u.id, u.usuario, u.nombre_completo, u.correo, u.foto_perfil, u.activo,
            u.password_hash, r.nombre AS rol
     FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.usuario = ? AND u.activo = 1`,
    [usuario],
  );

  if (!fila) {
    return null;
  }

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

export async function cambiarPasswordConCodigo(correo, codigo, nuevaPassword) {
  const resultado = await verificarCodigoRecuperacion(correo, codigo);
  if (resultado.estado !== 'valido') {
    throw new Error(
      resultado.estado === 'incorrecto' ? 'CODIGO_INCORRECTO' : 'CODIGO_INVALIDO',
    );
  }

  const db = await abrirBaseDatos();
  const usuario = await db.getFirstAsync('SELECT id FROM usuarios WHERE correo = ?', [
    correo,
  ]);
  if (!usuario) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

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

export async function cambiarPassword(idUsuario, actualPassword, nuevaPassword) {
  const db = await abrirBaseDatos();

  const fila = await db.getFirstAsync(
    'SELECT id, password_hash FROM usuarios WHERE id = ? AND activo = 1',
    [idUsuario],
  );

  if (!fila) {
    throw new Error('USUARIO_NO_ENCONTRADO');
  }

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

export async function resetearContrasena(idUsuario, nuevaPassword) {
  const db = await abrirBaseDatos();
  const passwordHash = await hashearPassword(nuevaPassword);
  await db.runAsync('UPDATE usuarios SET password_hash = ? WHERE id = ?', [
    passwordHash,
    idUsuario,
  ]);
  return { ok: true };
}