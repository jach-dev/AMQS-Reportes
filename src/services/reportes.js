import { abrirBaseDatos } from '../db/db';

// [Reportes] Configuración - Cantidad de días usada por cada filtro rápido de periodo.
const DIAS_POR_PERIODO = {
  '7d': 7,
  '3m': 90,
};

// [Reportes] Función 1 - Convierte el periodo elegido en una fecha ISO de corte.
function calcularDesde(periodo) {
  const hoy = new Date();

  if (periodo === 'mes') {
    return new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString();
  }

  const dias = DIAS_POR_PERIODO[periodo];
  if (!dias) return null;

  const desde = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  desde.setDate(desde.getDate() - dias);
  return desde.toISOString();
}

// [Reportes] Función 2 - Arma el WHERE de fecha para las consultas de incidencias.
function construirFiltro(desde) {
  return desde
    ? { sql: 'WHERE datetime(i.fecha_creacion) >= datetime(?)', params: [desde] }
    : { sql: '', params: [] };
}

// [Reportes] Función 3 - Cuenta incidencias agrupadas por una expresión SQL.
async function contarAgrupado(db, expresion, filtro) {
  const filas = await db.getAllAsync(
    `SELECT ${expresion} AS etiqueta, COUNT(*) AS total
     FROM incidencias i
     ${filtro.sql}
     GROUP BY etiqueta
     ORDER BY total DESC, etiqueta ASC`,
    filtro.params,
  );

  return filas.map((fila) => ({
    etiqueta: fila.etiqueta || 'Sin dato',
    total: fila.total || 0,
  }));
}

// [Reportes] Función 4 - Reúne todas las estadísticas de la pantalla Reportes.
export async function obtenerReporte({ periodo = 'todo' } = {}) {
  const db = await abrirBaseDatos();
  const desde = calcularDesde(periodo);
  const filtro = construirFiltro(desde);

  const resumen = await db.getFirstAsync(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN i.estado = 'Pendiente' THEN 1 ELSE 0 END), 0) AS pendientes,
            COALESCE(SUM(CASE WHEN i.estado = 'En Proceso' THEN 1 ELSE 0 END), 0) AS enProceso,
            COALESCE(SUM(CASE WHEN i.estado = 'Resuelta' THEN 1 ELSE 0 END), 0) AS resueltas
     FROM incidencias i
     ${filtro.sql}`,
    filtro.params,
  );

  const porEstado = await contarAgrupado(db, 'i.estado', filtro);
  const porCategoria = await contarAgrupado(
    db,
    "COALESCE(NULLIF(TRIM(i.categoria), ''), 'Sin categoría')",
    filtro,
  );
  const porPrioridad = await contarAgrupado(
    db,
    "COALESCE(NULLIF(TRIM(i.prioridad), ''), 'Sin prioridad')",
    filtro,
  );

  const filasMes = await db.getAllAsync(
    `SELECT strftime('%Y-%m', i.fecha_creacion) AS etiqueta, COUNT(*) AS total
     FROM incidencias i
     ${filtro.sql}
     GROUP BY etiqueta
     ORDER BY etiqueta ASC`,
    filtro.params,
  );
  const porMes = filasMes.slice(-6).map((fila) => ({
    etiqueta: fila.etiqueta,
    total: fila.total || 0,
  }));

  const promedio = await db.getFirstAsync(
    `SELECT AVG(julianday(i.fecha_actualizacion) - julianday(i.fecha_creacion)) AS dias
     FROM incidencias i
     WHERE i.estado = 'Resuelta' AND i.fecha_actualizacion IS NOT NULL
     ${desde ? 'AND datetime(i.fecha_creacion) >= datetime(?)' : ''}`,
    desde ? [desde] : [],
  );

  const topReportantes = await db.getAllAsync(
    `SELECT u.nombre_completo AS etiqueta, COUNT(*) AS total
     FROM incidencias i
     JOIN usuarios u ON u.id = i.id_reportante
     ${filtro.sql}
     GROUP BY i.id_reportante
     ORDER BY total DESC, u.nombre_completo ASC
     LIMIT 5`,
    filtro.params,
  );

  const usuarios = await db.getFirstAsync(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END), 0) AS activos,
            COALESCE(SUM(CASE WHEN activo = 0 THEN 1 ELSE 0 END), 0) AS inactivos
     FROM usuarios`,
  );

  const total = resumen?.total || 0;
  const resueltas = resumen?.resueltas || 0;

  return {
    resumen: {
      total,
      pendientes: resumen?.pendientes || 0,
      enProceso: resumen?.enProceso || 0,
      resueltas,
      porcentajeResueltas: total > 0 ? Math.round((resueltas / total) * 100) : 0,
    },
    porEstado,
    porCategoria,
    porPrioridad,
    porMes,
    promedioDias: promedio?.dias ?? null,
    topReportantes: topReportantes.map((fila) => ({
      etiqueta: fila.etiqueta,
      total: fila.total || 0,
    })),
    usuarios: {
      total: usuarios?.total || 0,
      activos: usuarios?.activos || 0,
      inactivos: usuarios?.inactivos || 0,
    },
  };
}
