import * as Crypto from 'expo-crypto';

import { abrirBaseDatos } from '../db/db';
import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID,
} from '../config/emailjs';
import { hashearPassword, verificarPassword } from './password';

// Tiempo durante el que un código de recuperación sigue siendo válido.
const DURACION_CODIGO_MS = 10 * 60 * 1000;
// Número máximo de intentos permitidos para validar un código.
const MAX_INTENTOS = 3;

// Función - Genera un código numérico aleatorio de seis dígitos.
async function generarCodigo() {
  // 1. Obtiene bytes aleatorios y los convierte en un número de seis dígitos.
  const bytes = await Crypto.getRandomBytesAsync(3);
  let valor = 0;
  for (const byte of bytes) valor = valor * 256 + byte;
  return String(valor % 1000000).padStart(6, '0');
}

// Función - Envía el código al correo del usuario mediante EmailJS.
async function enviarCorreoRecuperacion({ correo, nombre, codigo }) {
  // 1. Comprueba que EmailJS tenga IDs y clave configurados.
  if (
    EMAILJS_SERVICE_ID.includes('<') ||
    EMAILJS_TEMPLATE_ID.includes('<') ||
    EMAILJS_PUBLIC_KEY.includes('<')
  ) {
    throw new Error('EMAILJS_NO_CONFIGURADO');
  }

  // 2. Envía la petición con el correo, nombre y código como parámetros.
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

  // 3. Convierte una respuesta fallida en un error controlado.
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

// Función - Crea y envía un código de recuperación para el correo si está registrado.
export async function enviarCodigoRecuperacion(correo) {
  // 1. Busca la cuenta; si existe, invalida códigos anteriores.
  const db = await abrirBaseDatos();
  const usuario = await db.getFirstAsync(
    'SELECT id, nombre_completo, correo FROM usuarios WHERE correo = ?',
    [correo],
  );

  if (!usuario) {
    return { correoExiste: false };
  }

  try {
    // 2. Genera el código, guarda su hash con fecha de expiración y lo envía.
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
      correo,
      nombre: usuario.nombre_completo,
      codigo,
    });

    return { correoExiste: true };
  } catch (error) {
    // 3. Si el envío falla, invalida el código recién creado.
    await db
      .runAsync(
        'UPDATE codigos_recuperacion SET usado = 1 WHERE usuario_id = ? AND usado = 0',
        [usuario.id],
      )
      .catch(() => {});
    throw error;
  }
}

// Función - Comprueba el estado, vencimiento y coincidencia del código de recuperación.
export async function verificarCodigoRecuperacion(correo, codigo) {
  // 1. Busca al usuario y su código más reciente.
  const db = await abrirBaseDatos();
  const usuario = await db.getFirstAsync('SELECT id FROM usuarios WHERE correo = ?', [
    correo,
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

  // 2. Rechaza códigos ausentes, usados o vencidos antes de comparar el hash.
  if (!fila) {
    return { estado: 'sin_codigo', intentosRestantes: 0 };
  }

  if (fila.usado) {
    return { estado: 'usado', intentosRestantes: 0 };
  }

  if (new Date(fila.expira_en).getTime() < Date.now()) {
    return { estado: 'expirado', intentosRestantes: 0 };
  }

  // 3. Registra intentos fallidos y bloquea el código al alcanzar el límite.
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
