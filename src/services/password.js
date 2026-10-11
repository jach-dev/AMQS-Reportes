import * as Crypto from 'expo-crypto';

const SALT = 'amqs-salt-2026';

export const MENSAJE_PASSWORD_REQUISITOS =
  'La contraseña debe tener al menos 6 caracteres e incluir una letra, un número y un símbolo (por ejemplo, ! o #).';

// [Registro de usuario] [Actualización de contraseña] [Recuperación de contraseña] [Gestión de usuarios] Validación compartida - Comprueba longitud, letra, número y símbolo.
export function cumpleRequisitosPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 6 &&
    /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s]/.test(password)
  );
}

export function exigirRequisitosPassword(password) {
  if (!cumpleRequisitosPassword(password)) {
    throw new Error('PASSWORD_REQUISITOS_INVALIDOS');
  }
}

export async function hashearPassword(password) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}${password}`);
}

export async function verificarPassword(password, hash) {
  const calculado = await hashearPassword(password);
  return calculado === hash;
}
