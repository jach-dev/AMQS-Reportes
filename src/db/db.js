import { SQLiteProvider, openDatabaseAsync } from 'expo-sqlite';

import { migrateDbIfNeeded } from './migrate';

export const DATABASE_NAME = 'amqs_reportes.db';

export async function abrirBaseDatos() {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await migrateDbIfNeeded(db);
  return db;
}

export function AMQSDatabaseProvider({ children }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      {children}
    </SQLiteProvider>
  );
}