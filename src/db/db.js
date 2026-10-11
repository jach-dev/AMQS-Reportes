import { openDatabaseAsync } from 'expo-sqlite';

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
    // Keep one app-owned connection and avoid Expo SQLite's cached native
    // handle, which can become invalid after an Android runtime reload.
    aperturaPendiente = openDatabaseAsync(DATABASE_NAME, {
      useNewConnection: true,
    })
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
