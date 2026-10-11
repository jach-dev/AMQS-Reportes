import * as Crypto from 'expo-crypto';

// Texto adicional usado al generar los hashes de contraseña.
const SALT = 'amqs-salt-2026';

// Función - Convierte una contraseña en un hash SHA-256.
export async function hashearPassword(password) {
  // 1. Combina la contraseña con el salt y calcula su hash SHA-256.
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}${password}`);
}

// Función - Compara el hash guardado con el hash calculado desde la contraseña recibida.
export async function verificarPassword(password, hash) {
  // 1. Calcula el hash de la contraseña recibida.
  const calculado = await hashearPassword(password);
  // 2. Indica si coincide con el hash guardado.
  return calculado === hash;
}
