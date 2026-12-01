import { abrirBaseDatos } from '../db/db';

// [Reportes] Configuración - Cantidad de días usada por cada filtro rápido de periodo.
const DIAS_POR_PERIODO = {
  '7d': 7,
  '3m': 90,
};

const redondear = (valor) => Math.round((Number(valor) || 0) * 10) / 10;

// [Reportes] Función 1 - Devuelve el rango del periodo; con desplazamiento=1, el anterior.
function calcularRango(periodo, desplazamiento = 0) {
  const hoy = new Date();

  if (periodo === 'todo') {
    return { desde: null, hasta: null };
  }

  if (periodo === 'mes') {
    return {
      desde: new Date(hoy.getFullYear(), hoy.getMonth() - desplazamiento, 1).toISOString(),
      hasta: new Date(hoy.getFullYear(), hoy.getMonth() - desplazamiento + 1, 1).toISOString(),
    };
  }

  const dias = DIAS_POR_PERIODO[periodo];
  if (!dias) {
    return { desde: null, hasta: null };
  }

  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const desde = new Date(base);
  desde.setDate(desde.getDate() - dias * (desplazamiento + 1));
  const hasta = new Date(base);
  hasta.setDate(hasta.getDate() - dias * desplazamiento + 1);

  return { desde: desde.toISOString(), hasta: hasta.toISOString() };
}

// [Reportes] Función 2 - Arma el WHERE de fecha para las consultas de incidencias.
function construirFiltro(desde, hasta) {
  const condiciones = [];
  const params = [];

  if (desde) {
    condiciones.push('datetime(i.fecha_creacion) >= datetime(?)');
    params.push(desde);
  }
  if (hasta) {
    condiciones.push('datetime(i.fecha_creacion) < datetime(?)');
    params.push(hasta);
  }

  return {
    sql: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    params,
  };
}

// [Reportes] Función 3 - Condiciones de fecha reutilizables, con alias configurable.
function condicionesFecha(desde, hasta, columna = 'i.fecha_creacion') {
  const condiciones = [];
  const params = [];

  if (desde) {
    condiciones.push(`datetime(${columna}) >= datetime(?)`);
    params.push(desde);
  }
  if (hasta) {
    condiciones.push(`datetime(${columna}) < datetime(?)`);
    params.push(hasta);
  }

  return { sql: condiciones.join(' AND '), params };
}

// [Reportes] Función 4 - Cuenta incidencias agrupadas por una expresión SQL.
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

// [Reportes] Función 5 - Resumen simple de un rango, usado para la comparativa.
async function resumenDe(db, desde, hasta) {
  const { sql, params } = condicionesFecha(desde, hasta);
  return db.getFirstAsync(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN i.estado = 'Resuelta' THEN 1 ELSE 0 END), 0) AS resueltas
     FROM incidencias i
     ${sql ? `WHERE ${sql}` : ''}`,
    params,
  );
}

// [Reportes] Función 6 - Rango y distribución de los tiempos de resolución.
async function obtenerDetalleTiempo(db, desde, hasta) {
  const { sql, params } = condicionesFecha(desde, hasta);
  const condiciones = ["i.estado = 'Resuelta'", 'i.fecha_actualizacion IS NOT NULL'];
  if (sql) condiciones.push(sql);

  const filas = await db.getAllAsync(
    `SELECT julianday(i.fecha_actualizacion) - julianday(i.fecha_creacion) AS dias
     FROM incidencias i
     WHERE ${condiciones.join(' AND ')}
     ORDER BY dias ASC`,
    params,
  );

  const dias = filas
    .map((fila) => Math.max(0, Number(fila.dias) || 0))
    .sort((a, b) => a - b);

  if (!dias.length) {
    return { minimo: null, maximo: null, buckets: [] };
  }

  return {
    minimo: redondear(dias[0]),
    maximo: redondear(dias[dias.length - 1]),
    buckets: [
      { etiqueta: 'Mismo día', total: dias.filter((valor) => valor < 1).length },
      { etiqueta: '1–3 días', total: dias.filter((valor) => valor >= 1 && valor <= 3).length },
      { etiqueta: '4–7 días', total: dias.filter((valor) => valor > 3 && valor <= 7).length },
      { etiqueta: '> 7 días', total: dias.filter((valor) => valor > 7).length },
    ],
  };
}

// [Reportes] Función 7 - Tiempo medio de resolución agrupado por categoría o prioridad.
async function tiempoAgrupado(db, expresion, desde, hasta) {
  const { sql, params } = condicionesFecha(desde, hasta);
  const condiciones = ["i.estado = 'Resuelta'", 'i.fecha_actualizacion IS NOT NULL'];
  if (sql) condiciones.push(sql);

  const filas = await db.getAllAsync(
    `SELECT ${expresion} AS etiqueta,
            AVG(julianday(i.fecha_actualizacion) - julianday(i.fecha_creacion)) AS dias,
            COUNT(*) AS total
     FROM incidencias i
     WHERE ${condiciones.join(' AND ')}
     GROUP BY etiqueta
     ORDER BY dias DESC, etiqueta ASC`,
    params,
  );

  return filas.map((fila) => ({
    etiqueta: fila.etiqueta || 'Sin dato',
    promedio: redondear(fila.dias),
    total: fila.total || 0,
  }));
}

// [Reportes] Función 8 - Porcentaje de resolución dentro de cada prioridad.
async function resolucionPorPrioridad(db, desde, hasta) {
  const { sql, params } = condicionesFecha(desde, hasta);
  const filas = await db.getAllAsync(
    `SELECT COALESCE(NULLIF(TRIM(i.prioridad), ''), 'Sin prioridad') AS etiqueta,
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN i.estado = 'Resuelta' THEN 1 ELSE 0 END), 0) AS resueltas
     FROM incidencias i
     ${sql ? `WHERE ${sql}` : ''}
     GROUP BY etiqueta
     ORDER BY total DESC, etiqueta ASC`,
    params,
  );

  return filas.map((fila) => ({
    etiqueta: fila.etiqueta,
    porcentaje: fila.total ? Math.round((fila.resueltas / fila.total) * 100) : 0,
    total: fila.total || 0,
  }));
}

// [Reportes] Función 9 - Tiempo que las incidencias pasaron en cada etapa (según historial).
async function tiempoPorEtapa(db, desde, hasta) {
  const { sql, params } = condicionesFecha(desde, hasta, 'h.fecha');
  const condiciones = [
    "h.estado IN ('Pendiente', 'En Proceso')",
    `EXISTS (
       SELECT 1 FROM incidencia_historial h2
       WHERE h2.incidencia_id = h.incidencia_id
         AND datetime(h2.fecha) > datetime(h.fecha)
     )`,
  ];
  if (sql) condiciones.push(sql);

  const filas = await db.getAllAsync(
    `SELECT h.estado AS etiqueta,
            AVG(julianday((
              SELECT MIN(h3.fecha)
              FROM incidencia_historial h3
              WHERE h3.incidencia_id = h.incidencia_id
                AND datetime(h3.fecha) > datetime(h.fecha)
            )) - julianday(h.fecha)) AS dias,
            COUNT(*) AS muestras
     FROM incidencia_historial h
     WHERE ${condiciones.join(' AND ')}
     GROUP BY h.estado`,
    params,
  );

  return filas.map((fila) => ({
    etiqueta: fila.etiqueta,
    promedio: redondear(fila.dias),
    muestras: fila.muestras || 0,
  }));
}

// [Reportes] Función 10 - Reúne todas las estadísticas de la pantalla Reportes.
export async function obtenerReporte({ periodo = 'todo' } = {}) {
  const db = await abrirBaseDatos();
  const { desde, hasta } = calcularRango(periodo);
  const filtro = construirFiltro(desde, hasta);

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

  const { sql: fechasSql, params: fechasParams } = condicionesFecha(desde, hasta);
  const condicionesPromedio = ["i.estado = 'Resuelta'", 'i.fecha_actualizacion IS NOT NULL'];
  if (fechasSql) condicionesPromedio.push(fechasSql);

  const promedio = await db.getFirstAsync(
    `SELECT AVG(julianday(i.fecha_actualizacion) - julianday(i.fecha_creacion)) AS dias
     FROM incidencias i
     WHERE ${condicionesPromedio.join(' AND ')}`,
    fechasParams,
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
  const porcentajeResueltas = total > 0 ? Math.round((resueltas / total) * 100) : 0;

  let comparativa = null;
  if (periodo !== 'todo') {
    const anterior = calcularRango(periodo, 1);
    const previo = await resumenDe(db, anterior.desde, anterior.hasta);
    const totalAnterior = previo?.total || 0;
    const resueltasAnterior = previo?.resueltas || 0;
    const porcentajeAnterior = totalAnterior
      ? Math.round((resueltasAnterior / totalAnterior) * 100)
      : 0;

    comparativa = {
      totalAnterior,
      resueltasAnterior,
      porcentajeAnterior,
      deltaTotal: totalAnterior ? Math.round(((total - totalAnterior) / totalAnterior) * 100) : null,
      deltaPorcentaje: porcentajeResueltas - porcentajeAnterior,
    };
  }

  return {
    resumen: {
      total,
      pendientes: resumen?.pendientes || 0,
      enProceso: resumen?.enProceso || 0,
      resueltas,
      porcentajeResueltas,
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
    detalleTiempo: await obtenerDetalleTiempo(db, desde, hasta),
    tiempoPorCategoria: await tiempoAgrupado(
      db,
      "COALESCE(NULLIF(TRIM(i.categoria), ''), 'Sin categoría')",
      desde,
      hasta,
    ),
    tiempoPorPrioridad: await tiempoAgrupado(
      db,
      "COALESCE(NULLIF(TRIM(i.prioridad), ''), 'Sin prioridad')",
      desde,
      hasta,
    ),
    resolucionPorPrioridad: await resolucionPorPrioridad(db, desde, hasta),
    comparativa,
    tiempoPorEtapa: await tiempoPorEtapa(db, desde, hasta),
  };
}
