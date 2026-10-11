import { SQLiteProvider, openDatabaseAsync } from 'expo-sqlite';

import { migrateDbIfNeeded } from './migrate';

export const DATABASE_NAME = 'amqs_reportes.db';

let baseDatos = null;
let aperturaPendiente = null;

async function inicializarBaseDatos(db) {
  await migrateDbIfNeeded(db);
  baseDatos = db;
}

export async function abrirBaseDatos() {
  if (baseDatos) return baseDatos;

  if (!aperturaPendiente) {
    aperturaPendiente = openDatabaseAsync(DATABASE_NAME)
      .then(async (db) => {
        await inicializarBaseDatos(db);
        return db;
      })
      .catch((error) => {
        aperturaPendiente = null;
        throw error;
      });
  }

  return aperturaPendiente;
}

export function AMQSDatabaseProvider({ children }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={inicializarBaseDatos}>
      {children}
    </SQLiteProvider>
  );
}
