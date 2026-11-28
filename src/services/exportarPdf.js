import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

// [Exportar PDF] Colores compartidos con la pantalla de reportes.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  gris: '#475569',
  borde: '#D1D5DB',
  oscuro: '#1F2937',
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const PALETA = ['#0565A9', '#CBA81C', '#298843', '#C62923', '#59477D', '#A94D24', '#0E7490'];

const COLOR_ESTADO = {
  Pendiente: COLORES.secundario,
  'En Proceso': COLORES.primario,
  Resuelta: COLORES.verde,
};

const COLOR_PRIORIDAD = {
  Alta: COLORES.rojo,
  Media: COLORES.secundario,
  Baja: COLORES.verde,
  'Sin prioridad': COLORES.gris,
};

// [Exportar PDF] Función 1 - Evita que un nombre o categoría con "<" o "&" rompa el HTML.
function escaparHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// [Exportar PDF] Función 2 - Convierte "2026-11" en "nov 2026".
function etiquetaMes(valor) {
  const [anio, mes] = String(valor || '').split('-');
  const indice = Number(mes) - 1;
  return `${MESES[indice] ?? mes ?? ''} ${anio ?? ''}`.trim();
}

// [Exportar PDF] Función 3 - Fecha legible sin depender del idioma del dispositivo.
function fechaGeneracion() {
  const ahora = new Date();
  const dia = String(ahora.getDate()).padStart(2, '0');
  const hora = String(ahora.getHours()).padStart(2, '0');
  const minutos = String(ahora.getMinutes()).padStart(2, '0');
  return `${dia} ${MESES[ahora.getMonth()]} ${ahora.getFullYear()} · ${hora}:${minutos}`;
}

// [Exportar PDF] Función 4 - Celda de una tarjeta del resumen.
function celdaResumen(etiqueta, valor, color = COLORES.primario) {
  return `<td>
    <div class="numero" style="color:${color}">${escaparHtml(valor)}</div>
    <div class="etiqueta">${escaparHtml(etiqueta)}</div>
  </td>`;
}

// [Exportar PDF] Función 5 - Una sección con barras proporcionales, igual que en la pantalla.
function seccionBarras(titulo, filas, colorDe, formato = (valor) => valor) {
  let contenido;

  if (!filas?.length) {
    contenido = '<p class="vacio">Sin datos en este periodo.</p>';
  } else {
    const maximo = Math.max(1, ...filas.map((fila) => fila.total));
    const cuerpo = filas
      .map((fila, index) => {
        const ancho = Math.max((fila.total / maximo) * 100, fila.total > 0 ? 8 : 0);
        const color = colorDe(fila.etiqueta, index);
        return `<tr>
          <td class="etiqueta">${escaparHtml(fila.etiqueta)}</td>
          <td><div class="pista"><div class="relleno" style="width:${ancho}%;background:${color};"></div></div></td>
          <td class="total">${escaparHtml(formato(fila.total))}</td>
        </tr>`;
      })
      .join('');

    contenido = `<table class="datos"><tbody>${cuerpo}</tbody></table>`;
  }

  return `<section><h2>${escaparHtml(titulo)}</h2>${contenido}</section>`;
}

// [Exportar PDF] Función 6 - Una fila de mini métricas.
function seccionMetricas(titulo, metricas) {
  const celdas = metricas
    .map(
      (metrica) => `<td>
        <div class="numero" style="color:${metrica.color ?? COLORES.primario}">${escaparHtml(metrica.valor)}</div>
        <div class="etiqueta">${escaparHtml(metrica.etiqueta)}</div>
      </td>`,
    )
    .join('');

  return `<section><h2>${escaparHtml(titulo)}</h2><table class="resumen"><tbody><tr>${celdas}</tr></tbody></table></section>`;
}

// [Exportar PDF] Función 7 - Arma todo el documento a partir de los datos ya calculados.
export function construirHtmlReporte({ datos, etiquetaPeriodo = 'Todo' }) {
  const resumen = datos?.resumen ?? {};
  const total = resumen.total ?? 0;
  const resueltas = resumen.resueltas ?? 0;
  const porcentaje = total > 0 ? Math.round((resueltas / total) * 100) : resumen.porcentajeResueltas ?? 0;
  const tiempoMedio = datos?.promedioDias == null ? '—' : `${datos.promedioDias.toFixed(1)} días`;
  const meses = (datos?.porMes ?? []).map((fila) => ({
    etiqueta: etiquetaMes(fila.etiqueta),
    total: fila.total,
  }));

  const usuarios = datos?.usuarios ?? {};
  const detalleTiempo = datos?.detalleTiempo ?? {};
  const antiguedad = datos?.antiguedadAbiertas ?? {};
  const seguimiento = datos?.seguimiento ?? {};
  const comparativa = datos?.comparativa;

  const diasTexto = (valor) => (valor == null ? '—' : `${Number(valor).toFixed(1)} d`);
  const textoDelta = (valor) => (valor == null ? '—' : `${valor > 0 ? '+' : ''}${valor}%`);

  const tiempoCategoria = (datos?.tiempoPorCategoria ?? []).map((fila) => ({
    etiqueta: fila.etiqueta,
    total: fila.promedio,
  }));
  const tiempoPrioridad = (datos?.tiempoPorPrioridad ?? []).map((fila) => ({
    etiqueta: fila.etiqueta,
    total: fila.promedio,
  }));
  const resolucionPrioridad = (datos?.resolucionPorPrioridad ?? []).map((fila) => ({
    etiqueta: fila.etiqueta,
    total: fila.porcentaje,
  }));
  const tiempoEtapas = (datos?.tiempoPorEtapa ?? []).map((fila) => ({
    etiqueta: fila.etiqueta === 'Pendiente' ? 'Espera (Pendiente)' : fila.etiqueta,
    total: fila.promedio,
  }));

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Reporte de incidencias</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: ${COLORES.oscuro}; }
    header { border-bottom: 3px solid ${COLORES.primario}; padding-bottom: 8px; margin-bottom: 12px; }
    h1 { margin: 0; font-size: 20px; color: ${COLORES.primario}; }
    .meta { margin-top: 4px; font-size: 10px; color: ${COLORES.gris}; }
    .resumen { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    .resumen td { width: 33.33%; border: 1px solid ${COLORES.borde}; padding: 6px 8px; }
    .numero { font-size: 16px; font-weight: bold; }
    .etiqueta { margin-top: 2px; font-size: 9px; color: ${COLORES.gris}; text-transform: uppercase; }
    section { margin-bottom: 10px; page-break-inside: avoid; }
    h2 { margin: 0 0 5px; padding-left: 6px; border-left: 4px solid ${COLORES.secundario}; font-size: 12px; }
    table.datos { width: 100%; border-collapse: collapse; }
    table.datos td { padding: 3px 6px; border-bottom: 1px solid #E5E7EB; }
    table.datos td.etiqueta { width: 38%; }
    .pista { height: 7px; border-radius: 4px; background: #E5E7EB; overflow: hidden; }
    .relleno { height: 7px; border-radius: 4px; }
    .total { width: 40px; text-align: right; font-weight: bold; color: ${COLORES.gris}; }
    .vacio { margin: 0; font-size: 10px; color: ${COLORES.gris}; }
    .usuarios { width: 100%; border-collapse: collapse; }
    .usuarios td { width: 33.33%; text-align: center; border: 1px solid ${COLORES.borde}; padding: 6px; }
    .usuarios .numero { font-size: 15px; }
  </style>
</head>
<body>
  <header>
    <h1>Reporte de incidencias</h1>
    <div class="meta">Periodo: ${escaparHtml(etiquetaPeriodo)} · Generado: ${escaparHtml(fechaGeneracion())}${comparativa ? ` · Vs anterior: ${escaparHtml(textoDelta(comparativa.deltaTotal))} en total, ${escaparHtml(textoDelta(comparativa.deltaPorcentaje))} en resueltas` : ''}</div>
  </header>

  <table class="resumen"><tbody>
    <tr>
      ${celdaResumen('Total', total)}
      ${celdaResumen('Pendientes', resumen.pendientes ?? 0, COLORES.secundario)}
      ${celdaResumen('En Proceso', resumen.enProceso ?? 0, COLORES.primario)}
    </tr>
    <tr>
      ${celdaResumen('Resueltas', resueltas, COLORES.verde)}
      ${celdaResumen('Resueltas del total', `${porcentaje}%`, COLORES.verde)}
      ${celdaResumen('Tiempo medio', tiempoMedio, COLORES.primario)}
    </tr>
  </tbody></table>

  ${seccionBarras('Por estado', datos?.porEstado, (etiqueta) => COLOR_ESTADO[etiqueta] ?? COLORES.primario)}
  ${seccionBarras('Por categoría', datos?.porCategoria, (_, index) => PALETA[index % PALETA.length])}
  ${seccionBarras('Por prioridad', datos?.porPrioridad, (etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris)}
  ${seccionBarras('Evolución mensual', meses, () => COLORES.primario)}
  ${seccionBarras('Usuarios que más reportan', datos?.topReportantes, () => '#59477D')}

  <section>
    <h2>Usuarios registrados</h2>
    <table class="usuarios"><tbody><tr>
      <td><div class="numero">${escaparHtml(usuarios.total ?? 0)}</div><div class="etiqueta">Total</div></td>
      <td><div class="numero" style="color:${COLORES.verde}">${escaparHtml(usuarios.activos ?? 0)}</div><div class="etiqueta">Activos</div></td>
      <td><div class="numero" style="color:${COLORES.rojo}">${escaparHtml(usuarios.inactivos ?? 0)}</div><div class="etiqueta">Inactivos</div></td>
    </tr></tbody></table>
  </section>

  ${seccionMetricas('Detalle del tiempo de resolución', [
    { etiqueta: 'Mediana', valor: diasTexto(detalleTiempo.mediana) },
    { etiqueta: 'Mínimo', valor: diasTexto(detalleTiempo.minimo), color: COLORES.verde },
    { etiqueta: 'Máximo', valor: diasTexto(detalleTiempo.maximo), color: COLORES.rojo },
    { etiqueta: 'P90', valor: diasTexto(detalleTiempo.p90), color: COLORES.secundario },
  ])}
  ${seccionBarras('Tiempo de resolución por rango', detalleTiempo.buckets, (_, index) => PALETA[index % PALETA.length])}
  ${seccionBarras('Tiempo de resolución por categoría', tiempoCategoria, (_, index) => PALETA[index % PALETA.length], diasTexto)}
  ${seccionBarras('Tiempo de resolución por prioridad', tiempoPrioridad, (etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris, diasTexto)}
  ${seccionMetricas('Incidencias abiertas', [
    { etiqueta: 'Antigüedad media', valor: diasTexto(antiguedad.promedio) },
    { etiqueta: 'La más antigua', valor: diasTexto(antiguedad.maxima), color: COLORES.rojo },
  ])}
  ${seccionBarras('Resolución por prioridad', resolucionPrioridad, (etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris, (valor) => `${valor}%`)}
  ${seccionMetricas('Seguimiento de comentarios', [
    { etiqueta: 'Comentarios por incidencia', valor: seguimiento.promedio ?? 0 },
    { etiqueta: 'Sin comentarios', valor: seguimiento.sinComentarios ?? 0, color: COLORES.rojo },
  ])}
  ${seccionBarras('Tiempo por etapa', tiempoEtapas, (etiqueta) => (etiqueta.includes('Espera') ? COLORES.secundario : COLORES.primario), diasTexto)}
  ${seccionMetricas('Reaperturas', [
    {
      etiqueta: 'Volvieron a Pendiente',
      valor: datos?.reaperturas ?? 0,
      color: datos?.reaperturas ? COLORES.rojo : COLORES.verde,
    },
  ])}
  ${seccionBarras('Resueltas por semana', datos?.resueltasPorSemana, () => COLORES.verde)}
</body>
</html>`;
}

// [Exportar PDF] Función 8 - En web, imprime el HTML en un iframe oculto para usar "Guardar como PDF".
async function imprimirEnWeb(html) {
  const win = globalThis.window;
  const doc = globalThis.document;

  if (!win || !doc) {
    throw new Error('Impresión no disponible en este entorno.');
  }

  await new Promise((resolve, reject) => {
    const iframe = doc.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';

    iframe.onload = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        win.setTimeout(() => iframe.remove(), 1000);
        resolve();
      } catch (error) {
        iframe.remove();
        reject(error);
      }
    };

    iframe.onerror = () => {
      iframe.remove();
      reject(new Error('No se pudo preparar el documento.'));
    };

    iframe.srcdoc = html;
    doc.body.appendChild(iframe);
  });
}

// [Exportar PDF] Función 9 - iOS rechaza la impresión si se cancela; no es un error real.
function esImpresionCancelada(error) {
  return String(error?.message ?? '').toLowerCase().includes('cancel');
}

// [Exportar PDF] Función 10 - Genera el archivo y abre el diálogo para elegir dónde guardarlo.
async function generarArchivoPdfReporte({ datos, etiquetaPeriodo = 'Todo' }) {
  const html = construirHtmlReporte({ datos, etiquetaPeriodo });
  if (Platform.OS === 'web') {
    await imprimirEnWeb(html);
    return null;
  }

  const { base64 } = await Print.printToFileAsync({ html, width: 595, height: 842, base64: true });
  if (!base64) throw new Error('No se pudo generar el PDF.');
  const archivo = new File(Paths.document, `reporte-incidencias-${Date.now()}.pdf`);
  await archivo.write(base64, { encoding: 'base64' });
  return archivo.uri;
}

export async function exportarReportePdf({ datos, etiquetaPeriodo = 'Todo' }) {
  if (!datos) throw new Error('Todavía no hay estadísticas para exportar.');
  const uri = await generarArchivoPdfReporte({ datos, etiquetaPeriodo });
  if (!uri) return;
  try {
    await Print.printAsync({ uri });
  } catch (error) {
    if (!esImpresionCancelada(error)) throw error;
  }
}

export async function compartirReportePdf({ datos, etiquetaPeriodo = 'Todo' }) {
  if (!datos) throw new Error('Todavía no hay estadísticas para compartir.');
  const uri = await generarArchivoPdfReporte({ datos, etiquetaPeriodo });
  if (!uri) return;
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Compartir no está disponible en este dispositivo.');
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Compartir reporte',
  });
}
