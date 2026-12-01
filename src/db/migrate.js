import { hashearPassword } from '../services/password';

// [Base de datos] Versión inicial única: todo el esquema se crea en una sola migración.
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

const ESQUEMA = `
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
    audio_uri TEXT,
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

  CREATE TABLE IF NOT EXISTS incidencia_comentarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incidencia_id INTEGER NOT NULL,
    id_usuario INTEGER NOT NULL,
    contenido TEXT NOT NULL,
    fecha_creacion TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    FOREIGN KEY (incidencia_id) REFERENCES incidencias(id) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id)
  );

  CREATE INDEX IF NOT EXISTS idx_incidencia_comentarios_incidencia
    ON incidencia_comentarios(incidencia_id);

  CREATE TABLE IF NOT EXISTS incidencia_historial (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incidencia_id INTEGER NOT NULL,
    estado TEXT NOT NULL,
    fecha TEXT NOT NULL,
    id_actor INTEGER,
    FOREIGN KEY (incidencia_id) REFERENCES incidencias(id) ON DELETE CASCADE,
    FOREIGN KEY (id_actor) REFERENCES usuarios(id)
  );

  CREATE INDEX IF NOT EXISTS idx_historial_incidencia
    ON incidencia_historial(incidencia_id, fecha);

  CREATE TABLE IF NOT EXISTS notificaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    origen TEXT NOT NULL DEFAULT 'real',
    incidencia_id INTEGER,
    titulo TEXT NOT NULL,
    mensaje TEXT NOT NULL,
    leida INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (incidencia_id) REFERENCES incidencias(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario
    ON notificaciones(usuario_id, leida);
`;

async function migrarV1(db) {
  await db.execAsync(ESQUEMA);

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

export async function migrateDbIfNeeded(db) {
  await db.execAsync(`PRAGMA journal_mode = 'wal';`);

  const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');

  if (version < 1) {
    await migrarV1(db);
    await db.execAsync('PRAGMA user_version = 1;');
  }

  if (version < 2) {
    await db.execAsync(`
      ALTER TABLE usuarios ADD COLUMN intentos_login_fallidos INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE usuarios ADD COLUMN login_bloqueado_hasta TEXT;
    `);
    await db.execAsync('PRAGMA user_version = 2;');
  }
}
