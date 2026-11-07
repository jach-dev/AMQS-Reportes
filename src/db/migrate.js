import { hashearPassword } from '../services/password';

const DATABASE_VERSION = 2;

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

async function migrarV1(db) {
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

  for (const nombre of ROLES) {
    await db.runAsync('INSERT OR IGNORE INTO roles (nombre) VALUES (?)', nombre);
  }

  for (const u of USUARIOS) {
    // La clave inicial combina usuario, números y símbolo para cumplir la política actual.
    const password_hash = await hashearPassword(`${u.usuario}123!`);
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

async function migrarV2(db) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS incidencias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      categoria TEXT NOT NULL,
      prioridad TEXT,
      estado TEXT NOT NULL DEFAULT 'Pendiente',
      id_reportante INTEGER NOT NULL,
      ubicacion_texto TEXT,
      lat REAL,
      lng REAL,
      fecha_creacion TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      fecha_actualizacion TEXT,
      FOREIGN KEY (id_reportante) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS incidencia_fotos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      incidencia_id INTEGER NOT NULL,
      uri_foto TEXT NOT NULL,
      fecha_creacion TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      FOREIGN KEY (incidencia_id) REFERENCES incidencias(id) ON DELETE CASCADE
    );
  `);
}

export async function migrateDbIfNeeded(db) {
  await db.execAsync(`PRAGMA journal_mode = 'wal';`);

  const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');

  if (version < 1) {
    await migrarV1(db);
    await db.execAsync(`PRAGMA user_version = 1;`);
  }

  if (version < 2) {
    await migrarV2(db);
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  }
}
