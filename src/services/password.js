import * as Crypto from 'expo-crypto';

const SALT = 'amqs-salt-2026';

export async function hashearPassword(password) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}${password}`);
}

export async function verificarPassword(password, hash) {
  const calculado = await hashearPassword(password);
  return calculado === hash;
}
