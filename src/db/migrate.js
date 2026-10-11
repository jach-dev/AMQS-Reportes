import { hashearPassword } from '../services/password';

// Versión del esquema instalada en esta aplicación.
const DATABASE_VERSION = 1;

// Roles iniciales disponibles para asignar a las cuentas.
const ROLES = [
  'director',
  'subdirector',
  'secretaria',
  'profesor',
  'auxiliar',
  'limpieza',
  'portero',
  'vigilante',
];

// Cuentas de demostración insertadas cuando se crea la base por primera vez.
const USUARIOS = [
  { nombre_completo: 'Director General', usuario: 'director', correo: 'director@amqs.edu.pe' },
  { nombre_completo: 'Subdirector General', usuario: 'subdirector', correo: 'subdirector@amqs.edu.pe' },
  { nombre_completo: 'Secretaria Académica', usuario: 'secretaria', correo: 'secretaria@amqs.edu.pe' },
  { nombre_completo: 'Profesor Titular', usuario: 'profesor', correo: 'profesor@amqs.edu.pe' },
  { nombre_completo: 'Auxiliar de Educación', usuario: 'auxiliar', correo: 'auxiliar@amqs.edu.pe' },
  { nombre_completo: 'Personal de Limpieza', usuario: 'limpieza', correo: 'limpieza@amqs.edu.pe' },
  { nombre_completo: 'Portero', usuario: 'portero', correo: 'portero@amqs.edu.pe' },
  { nombre_completo: 'Vigilante', usuario: 'vigilante', correo: 'vigilante@amqs.edu.pe' },
];

// Función - Crea las tablas y registra los roles y usuarios iniciales de la versión 1.
async function migrarV1(db) {
  // 1. Crea las tablas si todavía no existen.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre_completo TEXT NOT NULL,
      usuario TEXT NOT NULL UNIQUE,
      correo TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      rol_id INTEGER NOT NULL,
      activo INTEGER NOT NULL DEFAULT 1,
      telefono TEXT,
      foto_perfil TEXT,
      creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      FOREIGN KEY (rol_id) REFERENCES roles(id)
    );

    CREATE TABLE IF NOT EXISTS codigos_recuperacion (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      codigo_hash TEXT NOT NULL,
      creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      expira_en TEXT NOT NULL,
      intentos INTEGER NOT NULL DEFAULT 0,
      usado INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    );
  `);

  // 2. Inserta los roles iniciales sin duplicar los ya existentes.
  for (const nombre of ROLES) {
    await db.runAsync('INSERT OR IGNORE INTO roles (nombre) VALUES (?)', nombre);
  }

  // 3. Genera hashes y crea las cuentas iniciales si aún no están registradas.
  for (const u of USUARIOS) {
    const password_hash = await hashearPassword(`${u.usuario}123`);
    await db.runAsync(
      `INSERT OR IGNORE INTO usuarios (nombre_completo, usuario, correo, password_hash, rol_id, activo)
       VALUES (?, ?, ?, ?, (SELECT id FROM roles WHERE nombre = ?), 1)`,
      u.nombre_completo,
      u.usuario,
      u.correo,
      password_hash,
      u.usuario,
    );
  }
}

// Función - Comprueba la versión instalada y aplica las migraciones pendientes.
export async function migrateDbIfNeeded(db) {
  // 1. Configura el modo de registro de SQLite.
  await db.execAsync(`PRAGMA journal_mode = 'wal';`);

  // 2. Lee la versión actual del esquema.
  const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');

  // 3. Migra desde una base nueva y registra la versión aplicada.
  if (version < 1) {
    await migrarV1(db);
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  }
}
