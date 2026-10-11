// Proveedor y función de apertura de Expo SQLite.
import { SQLiteProvider, openDatabaseAsync } from 'expo-sqlite';

import { migrateDbIfNeeded } from './migrate';

// Nombre del archivo persistente de la base de datos.
export const DATABASE_NAME = 'amqs_reportes.db';

// Referencias compartidas para reutilizar la conexión y su apertura pendiente.
let baseDatos = null;
let aperturaPendiente = null;

// Función - Ejecuta la migración antes de guardar la conexión como lista para usar.
async function inicializarBaseDatos(db) {
  // 1. Asegura que el esquema esté actualizado.
  await migrateDbIfNeeded(db);
  // 2. Conserva la conexión ya inicializada.
  baseDatos = db;
}

// Función - Abre SQLite una sola vez y comparte la promesa mientras termina la apertura.
export async function abrirBaseDatos() {
  // 1. Reutiliza la conexión si ya está disponible.
  if (baseDatos) return baseDatos;

  // 2. Si no hay apertura en curso, abre la base y ejecuta la inicialización.
  if (!aperturaPendiente) {
    aperturaPendiente = openDatabaseAsync(DATABASE_NAME)
      .then(async (db) => {
        await inicializarBaseDatos(db);
        return db;
      })
      .catch((error) => {
        // 3. Permite volver a intentar abrir la base si la apertura falla.
        aperturaPendiente = null;
        throw error;
      });
  }

  // 4. Espera la apertura actual o la recién iniciada.
  return aperturaPendiente;
}

// Función - Provee la base SQLite a los componentes descendientes.
export function AMQSDatabaseProvider({ children }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={inicializarBaseDatos}>
      {children}
    </SQLiteProvider>
  );
}
