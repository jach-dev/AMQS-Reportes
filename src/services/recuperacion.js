import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { abrirBaseDatos } from '../db/db';
import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID,
} from '../config/emailjs';
import { hashearPassword, verificarPassword } from './password';

// [Recuperación de contraseña] Configuración - Define la vigencia y el máximo de intentos del código.
const DURACION_CODIGO_MS = 10 * 60 * 1000;
const MAX_INTENTOS = 3;
const ESPERA_REENVIO_SEGUNDOS = 60;

// [Recuperación de contraseña] Función 0 - Clave persistente por correo para respetar la espera entre envíos.
function claveUltimoEnvio(correo) {
  return `recuperacion_ultimo_envio_${String(correo || '').trim().toLowerCase()}`;
}

// [Recuperación de contraseña] Función 0.1 - Guarda el instante del último intento de envío.
export async function registrarEnvioRecuperacion(correo) {
  await AsyncStorage.setItem(claveUltimoEnvio(correo), String(Date.now()));
}

// [Recuperación de contraseña] Función 0.2 - Devuelve los segundos que faltan para poder reenviar.
export async function obtenerSegundosEspera(correo) {
  try {
    const guardado = await AsyncStorage.getItem(claveUltimoEnvio(correo));
    const marca = Number(guardado);
    if (!guardado || !Number.isFinite(marca)) return 0;

    const transcurridos = Math.floor((Date.now() - marca) / 1000);
    return Math.max(0, ESPERA_REENVIO_SEGUNDOS - transcurridos);
  } catch {
    return 0;
  }
}

// [Recuperación de contraseña] Función 1 - Genera un código aleatorio de seis dígitos.
async function generarCodigo() {
  const bytes = await Crypto.getRandomBytesAsync(3);
  let valor = 0;
  for (const byte of bytes) valor = valor * 256 + byte;
  return String(valor % 1000000).padStart(6, '0');
}

// [Recuperación de contraseña] Función 2 - Envía el código al correo mediante EmailJS.
async function enviarCorreoRecuperacion({ correo, nombre, codigo }) {
  if (
    EMAILJS_SERVICE_ID.includes('<') ||
    EMAILJS_TEMPLATE_ID.includes('<') ||
    EMAILJS_PUBLIC_KEY.includes('<')
  ) {
    throw new Error('EMAILJS_NO_CONFIGURADO');
  }

  const respuesta = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: correo,
        email: correo,
        to_name: nombre,
        codigo,
      },
    }),
  });

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => '');
    if (__DEV__) {
      console.error(
        'EmailJS rechazó la solicitud:',
        respuesta.status,
        detalle,
      );
    }
    throw new Error('EMAILJS_ERROR');
  }
}

// [Recuperación de contraseña] Función 3 - Busca la cuenta, guarda un código nuevo y solicita su envío.
export async function enviarCodigoRecuperacion(correo) {
  // [Recuperación de contraseña] Async/Await - Espera la consulta y cada operación para mantener el flujo ordenado.
  const db = await abrirBaseDatos();
  const correoNormalizado = String(correo || '').trim().toLowerCase();

  // [Recuperación de contraseña] Espera - Registra el intento antes de continuar, exista o no la cuenta.
  await registrarEnvioRecuperacion(correoNormalizado).catch(() => {});

  const usuario = await db.getFirstAsync(
    'SELECT id, nombre_completo, correo FROM usuarios WHERE LOWER(TRIM(correo)) = ?',
    [correoNormalizado],
  );

  if (!usuario) {
    return { correoExiste: false };
  }

  try {
    await db.runAsync(
      'UPDATE codigos_recuperacion SET usado = 1 WHERE usuario_id = ? AND usado = 0',
      [usuario.id],
    );

    const codigo = await generarCodigo();
    const codigoHash = await hashearPassword(codigo);
    const expiraEn = new Date(Date.now() + DURACION_CODIGO_MS).toISOString();

    await db.runAsync(
      `INSERT INTO codigos_recuperacion (
         usuario_id, codigo_hash, expira_en, creado_en
       ) VALUES (?, ?, ?, ?)`,
      [usuario.id, codigoHash, expiraEn, new Date().toISOString()],
    );

    await enviarCorreoRecuperacion({
      correo: usuario.correo,
      nombre: usuario.nombre_completo,
      codigo,
    });

    return { correoExiste: true, correo: usuario.correo };
  } catch (error) {
    await db
      .runAsync(
        'UPDATE codigos_recuperacion SET usado = 1 WHERE usuario_id = ? AND usado = 0',
        [usuario.id],
      )
      .catch(() => {});
    throw error;
  }
}

// [Recuperación de contraseña] Función 4 - Comprueba existencia, vigencia, uso e intentos del código.
export async function verificarCodigoRecuperacion(correo, codigo) {
  // [Recuperación de contraseña] SQLite - Lee la cuenta y el código más reciente para decidir su estado.
  const db = await abrirBaseDatos();
  const correoNormalizado = String(correo || '').trim().toLowerCase();
  const usuario = await db.getFirstAsync('SELECT id FROM usuarios WHERE LOWER(TRIM(correo)) = ?', [
    correoNormalizado,
  ]);

  if (!usuario) {
    return { estado: 'sin_usuario', intentosRestantes: 0 };
  }

  const fila = await db.getFirstAsync(
    `SELECT id, codigo_hash, expira_en, intentos, usado
     FROM codigos_recuperacion
     WHERE usuario_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    [usuario.id],
  );

  if (!fila) {
    return { estado: 'sin_codigo', intentosRestantes: 0 };
  }

  if (fila.usado) {
    return { estado: 'usado', intentosRestantes: 0 };
  }

  if (new Date(fila.expira_en).getTime() < Date.now()) {
    return { estado: 'expirado', intentosRestantes: 0 };
  }

  const coincide = await verificarPassword(codigo, fila.codigo_hash);

  if (!coincide) {
    const intentos = fila.intentos + 1;
    await db.runAsync('UPDATE codigos_recuperacion SET intentos = ? WHERE id = ?', [
      intentos,
      fila.id,
    ]);
    if (intentos >= MAX_INTENTOS) {
      await db.runAsync('UPDATE codigos_recuperacion SET usado = 1 WHERE id = ?', [
        fila.id,
      ]);
    }
    return { estado: 'incorrecto', intentosRestantes: Math.max(MAX_INTENTOS - intentos, 0) };
  }

  await db.runAsync('UPDATE codigos_recuperacion SET intentos = 0 WHERE id = ?', [
    fila.id,
  ]);
  return { estado: 'valido', intentosRestantes: MAX_INTENTOS };
}
