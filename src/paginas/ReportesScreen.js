import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { compartirReportePdf, exportarReportePdf } from '../services/exportarPdf';
import { obtenerReporte } from '../services/reportes';
import { esAdmin } from '../services/roles';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
  oscuro: '#1F2937',
};

const PERIODOS = [
  { id: 'todo', etiqueta: 'Todo' },
  { id: '7d', etiqueta: 'Últimos 7 días' },
  { id: 'mes', etiqueta: 'Este mes' },
  { id: '3m', etiqueta: 'Últimos 3 meses' },
];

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

const PALETA = ['#0565A9', '#CBA81C', '#298843', '#C62923', '#59477D', '#A94D24', '#0E7490'];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// [Reportes] Función 1 - Convierte "2026-11" en una etiqueta legible ("nov 2026").
function etiquetaMes(valor) {
  const [anio, mes] = String(valor || '').split('-');
  const indice = Number(mes) - 1;
  return `${MESES[indice] ?? mes ?? ''} ${anio ?? ''}`.trim();
}

// [Reportes] Vista - Barras horizontales proporcionales sin dependencias externas.
function Barras({ datos, colorDe, formato = (valor) => String(valor) }) {
  const maximo = Math.max(1, ...datos.map((dato) => dato.total));

  return (
    <View style={estilos.listaBarras}>
      {datos.map((dato, index) => {
        const ancho = Math.max((dato.total / maximo) * 100, dato.total > 0 ? 8 : 0);
        return (
          <View key={`${dato.etiqueta}-${index}`} style={estilos.filaBarra}>
            <View style={estilos.cabeceraBarra}>
              <Text style={estilos.etiquetaBarra} numberOfLines={1}>
                {dato.etiqueta}
              </Text>
              <Text style={estilos.valorBarra}>{formato(dato.total)}</Text>
            </View>
            <View style={estilos.pistaBarra}>
              <View
                style={[
                  estilos.rellenoBarra,
                  { width: `${ancho}%`, backgroundColor: colorDe(dato.etiqueta, index) },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

// [Reportes] Vista - Mini métrica reutilizable para los detalle de tiempos.
function Metrica({ etiqueta, valor, color = COLORES.primario }) {
  return (
    <View style={estilos.metrica}>
      <Text style={[estilos.metricaValor, { color }]}>{valor}</Text>
      <Text style={estilos.metricaEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

// [Reportes] Función - Texto del delta frente al periodo anterior.
function textoDelta(valor) {
  if (valor == null) return '—';
  return `${valor > 0 ? '+' : ''}${valor}%`;
}

// [Reportes] Vista - Tarjeta blanca con un título y su contenido.
function Seccion({ titulo, children }) {
  return (
    <View style={estilos.seccion}>
      <Text style={estilos.tituloSeccion}>{titulo}</Text>
      {children}
    </View>
  );
}

export default function ReportesScreen({ rol }) {
  const admin = esAdmin(rol);
  const [periodo, setPeriodo] = useState('todo');
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [accionPdf, setAccionPdf] = useState(null);
  const [error, setError] = useState(false);

  // [Reportes] Función 2 - Carga las estadísticas del periodo elegido sin spinner en cada cambio.
  const cargar = useCallback(async () => {
    setError(false);
    try {
      const resultado = await obtenerReporte({ periodo });
      setDatos(resultado);
    } catch (e) {
      if (__DEV__) console.error('Error al cargar reportes:', e);
      setError(true);
    } finally {
      setCargando(false);
    }
  }, [periodo]);

  useFocusEffect(
    useCallback(() => {
      if (admin) {
        cargar();
      }
    }, [admin, cargar]),
  );

  // [Reportes] Función 3 - Solo el gesto manual de jalar muestra el indicador.
  const refrescarManual = useCallback(async () => {
    setRefrescando(true);
    try {
      await cargar();
    } finally {
      setRefrescando(false);
    }
  }, [cargar]);

  // [Reportes] Función 4 - Exporta el periodo visible y deja al usuario elegir dónde guardarlo.
  const exportar = useCallback(async () => {
    if (!datos || error || accionPdf) return;

    setAccionPdf('guardar');
    try {
      const etiqueta = PERIODOS.find((opcion) => opcion.id === periodo)?.etiqueta ?? 'Todo';
      await exportarReportePdf({ datos, etiquetaPeriodo: etiqueta });
    } catch (e) {
      if (__DEV__) console.error('Error al exportar PDF:', e);
      Alert.alert('No se pudo exportar', 'Intenta nuevamente en unos segundos.');
    } finally {
      setAccionPdf(null);
    }
  }, [datos, error, accionPdf, periodo]);

  const elegirAccionPdf = useCallback(() => {
    if (!datos || error || accionPdf) return;
    Alert.alert('Reporte PDF', '¿Qué quieres hacer con el reporte?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Compartir',
        onPress: async () => {
          setAccionPdf('compartir');
          try {
            const etiqueta = PERIODOS.find((opcion) => opcion.id === periodo)?.etiqueta ?? 'Todo';
            await compartirReportePdf({ datos, etiquetaPeriodo: etiqueta });
          } catch (e) {
            if (__DEV__) console.error('Error al compartir PDF:', e);
            Alert.alert('No se pudo compartir', 'Intenta nuevamente en unos segundos.');
          } finally {
            setAccionPdf(null);
          }
        },
      },
      { text: 'Guardar PDF', onPress: exportar },
    ]);
  }, [datos, error, accionPdf, periodo, exportar]);

  if (!admin) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>
          No tienes permisos de administrador para ver los reportes.
        </Text>
      </View>
    );
  }

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  const resumen = datos?.resumen ?? {
    total: 0,
    pendientes: 0,
    enProceso: 0,
    resueltas: 0,
    porcentajeResueltas: 0,
  };

  const tarjetasResumen = [
    { etiqueta: 'Total', valor: resumen.total, fondo: COLORES.entrada, color: COLORES.primario },
    { etiqueta: 'Pendientes', valor: resumen.pendientes, fondo: '#FFF3C4', color: COLORES.oscuro },
    { etiqueta: 'En Proceso', valor: resumen.enProceso, fondo: '#DCEEFF', color: COLORES.primario },
    { etiqueta: 'Resueltas', valor: resumen.resueltas, fondo: '#DDF3E2', color: COLORES.verde },
  ];

  const tiempoMedio =
    datos?.promedioDias == null ? '—' : `${datos.promedioDias.toFixed(1)} días`;

  const meses = (datos?.porMes ?? []).map((fila) => ({
    etiqueta: etiquetaMes(fila.etiqueta),
    total: fila.total,
  }));

  const detalleTiempo = datos?.detalleTiempo ?? {};
  const antiguedad = datos?.antiguedadAbiertas ?? {};
  const seguimiento = datos?.seguimiento ?? {};
  const comparativa = datos?.comparativa;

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
  const tiempoEtapas = [
    { etiqueta: 'Espera (Pendiente)', total: datos?.tiempoPorEtapa?.find?.((f) => f.etiqueta === 'Pendiente')?.promedio ?? 0 },
    { etiqueta: 'En Proceso', total: datos?.tiempoPorEtapa?.find?.((f) => f.etiqueta === 'En Proceso')?.promedio ?? 0 },
  ];
  const hayEtapas = tiempoEtapas.some((fila) => fila.total > 0);
  const semanas = datos?.resueltasPorSemana ?? [];

  const diasTexto = (valor) => (valor == null ? '—' : `${Number(valor).toFixed(1)} d`);
  const porcentajeTexto = (valor) => `${valor}%`;

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={refrescarManual}
          tintColor={COLORES.blanco}
          colors={[COLORES.blanco]}
        />
      }
    >
      <Text style={estilos.subtitulo}>Estadísticas de incidencias</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={estilos.chips}
      >
        {PERIODOS.map((opcion) => {
          const activo = periodo === opcion.id;
          return (
            <Pressable
              key={opcion.id}
              style={[estilos.chip, activo && estilos.chipActivo]}
              onPress={() => setPeriodo(opcion.id)}
            >
              <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo]}>
                {opcion.etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable
        style={[estilos.botonExportar, (accionPdf || !datos || error) && estilos.botonDesactivado]}
        onPress={elegirAccionPdf}
        disabled={!!accionPdf || !datos || error}
        accessibilityRole="button"
      >
        {accionPdf ? (
          <ActivityIndicator size="small" color={COLORES.blanco} />
        ) : (
          <Ionicons name="document-outline" size={18} color={COLORES.blanco} />
        )}
        <Text style={estilos.textoBotonExportar}>
          {accionPdf === 'guardar'
            ? 'Generando PDF...'
            : accionPdf === 'compartir'
              ? 'Compartiendo...'
              : 'Exportar PDF'}
        </Text>
      </Pressable>

      {error ? (
        <View style={estilos.avisoError}>
          <Text style={estilos.textoAvisoError}>
            No se pudieron cargar las estadísticas. Desliza hacia abajo para reintentar.
          </Text>
        </View>
      ) : null}

      {comparativa ? (
        <Text style={estilos.comparativa}>
          Vs periodo anterior: {textoDelta(comparativa.deltaTotal)} en total ·{' '}
          {textoDelta(comparativa.deltaPorcentaje)} en resueltas
        </Text>
      ) : null}

      <View style={estilos.grilla}>
        {tarjetasResumen.map((item) => (
          <View key={item.etiqueta} style={[estilos.tarjetaResumen, { backgroundColor: item.fondo }]}>
            <Text style={[estilos.numeroResumen, { color: item.color }]}>{item.valor}</Text>
            <Text style={estilos.etiquetaResumen}>{item.etiqueta}</Text>
          </View>
        ))}
      </View>

      <View style={estilos.grilla}>
        <View style={[estilos.tarjetaResumen, estilos.tarjetaIndicador]}>
          <Text style={[estilos.numeroResumen, { color: COLORES.verde }]}>
            {resumen.porcentajeResueltas}%
          </Text>
          <Text style={estilos.etiquetaResumen}>Resueltas del total</Text>
        </View>
        <View style={[estilos.tarjetaResumen, estilos.tarjetaIndicador]}>
          <Text style={[estilos.numeroResumen, { color: COLORES.primario }]}>{tiempoMedio}</Text>
          <Text style={estilos.etiquetaResumen}>Tiempo medio de resolución</Text>
        </View>
      </View>

      <Seccion titulo="Por estado">
        {datos?.porEstado?.length ? (
          <Barras
            datos={datos.porEstado}
            colorDe={(etiqueta) => COLOR_ESTADO[etiqueta] ?? COLORES.primario}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Por categoría">
        {datos?.porCategoria?.length ? (
          <Barras datos={datos.porCategoria} colorDe={(_, index) => PALETA[index % PALETA.length]} />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Por prioridad">
        {datos?.porPrioridad?.length ? (
          <Barras
            datos={datos.porPrioridad}
            colorDe={(etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Evolución mensual">
        {meses.length ? (
          <Barras datos={meses} colorDe={() => COLORES.primario} />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Usuarios que más reportan">
        {datos?.topReportantes?.length ? (
          <Barras datos={datos.topReportantes} colorDe={() => '#59477D'} />
        ) : (
          <Text style={estilos.textoVacio}>Sin reportes en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Usuarios registrados">
        <View style={estilos.filaUsuarios}>
          <View style={estilos.datoUsuario}>
            <Text style={estilos.valorUsuario}>{datos?.usuarios?.total ?? 0}</Text>
            <Text style={estilos.etiquetaUsuario}>Total</Text>
          </View>
          <View style={estilos.datoUsuario}>
            <Text style={[estilos.valorUsuario, { color: COLORES.verde }]}>
              {datos?.usuarios?.activos ?? 0}
            </Text>
            <Text style={estilos.etiquetaUsuario}>Activos</Text>
          </View>
          <View style={estilos.datoUsuario}>
            <Text style={[estilos.valorUsuario, { color: COLORES.rojo }]}>
              {datos?.usuarios?.inactivos ?? 0}
            </Text>
            <Text style={estilos.etiquetaUsuario}>Inactivos</Text>
          </View>
        </View>
      </Seccion>

      <Seccion titulo="Detalle del tiempo de resolución">
        <View style={estilos.filaMetricas}>
          <Metrica etiqueta="Mediana" valor={diasTexto(detalleTiempo.mediana)} />
          <Metrica etiqueta="Mínimo" valor={diasTexto(detalleTiempo.minimo)} color={COLORES.verde} />
          <Metrica etiqueta="Máximo" valor={diasTexto(detalleTiempo.maximo)} color={COLORES.rojo} />
          <Metrica etiqueta="P90" valor={diasTexto(detalleTiempo.p90)} color={COLORES.secundario} />
        </View>
        {detalleTiempo.buckets?.length ? (
          <Barras
            datos={detalleTiempo.buckets}
            colorDe={(_, index) => PALETA[index % PALETA.length]}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias resueltas en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Tiempo de resolución por categoría">
        {tiempoCategoria.length ? (
          <Barras
            datos={tiempoCategoria}
            colorDe={(_, index) => PALETA[index % PALETA.length]}
            formato={diasTexto}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias resueltas en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Tiempo de resolución por prioridad">
        {tiempoPrioridad.length ? (
          <Barras
            datos={tiempoPrioridad}
            colorDe={(etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris}
            formato={diasTexto}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias resueltas en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Incidencias abiertas">
        <View style={estilos.filaMetricas}>
          <Metrica etiqueta="Antigüedad media" valor={diasTexto(antiguedad.promedio)} />
          <Metrica etiqueta="La más antigua" valor={diasTexto(antiguedad.maxima)} color={COLORES.rojo} />
        </View>
      </Seccion>

      <Seccion titulo="Resolución por prioridad">
        {resolucionPrioridad.length ? (
          <Barras
            datos={resolucionPrioridad}
            colorDe={(etiqueta) => COLOR_PRIORIDAD[etiqueta] ?? COLORES.gris}
            formato={porcentajeTexto}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin incidencias en este periodo.</Text>
        )}
      </Seccion>

      <Seccion titulo="Seguimiento de comentarios">
        <View style={estilos.filaMetricas}>
          <Metrica etiqueta="Comentarios por incidencia" valor={seguimiento.promedio ?? 0} />
          <Metrica
            etiqueta="Sin comentarios"
            valor={seguimiento.sinComentarios ?? 0}
            color={COLORES.rojo}
          />
        </View>
      </Seccion>

      <Seccion titulo="Tiempo por etapa">
        {hayEtapas ? (
          <Barras
            datos={tiempoEtapas}
            colorDe={(etiqueta) => (etiqueta.includes('Espera') ? COLORES.secundario : COLORES.primario)}
            formato={diasTexto}
          />
        ) : (
          <Text style={estilos.textoVacio}>Sin movimientos de estado registrados.</Text>
        )}
      </Seccion>

      <Seccion titulo="Reaperturas">
        <View style={estilos.filaMetricas}>
          <Metrica
            etiqueta="Volvieron a Pendiente"
            valor={datos?.reaperturas ?? 0}
            color={datos?.reaperturas ? COLORES.rojo : COLORES.verde}
          />
        </View>
      </Seccion>

      <Seccion titulo="Resueltas por semana">
        {semanas.length ? (
          <Barras datos={semanas} colorDe={() => COLORES.verde} />
        ) : (
          <Text style={estilos.textoVacio}>Sin resoluciones registradas.</Text>
        )}
      </Seccion>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
  },
  subtitulo: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
    opacity: 0.9,
  },
  chips: {
    marginTop: 12,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    backgroundColor: COLORES.entrada,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  chipActivo: {
    backgroundColor: COLORES.secundario,
    borderColor: COLORES.secundario,
  },
  chipTexto: {
    color: COLORES.gris,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextoActivo: {
    color: COLORES.oscuro,
  },
  botonExportar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'center',
    backgroundColor: COLORES.rojo,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORES.rojo,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 4,
    marginBottom: 20,
  },
  botonDesactivado: {
    opacity: 0.6,
  },
  textoBotonExportar: {
    color: COLORES.blanco,
    fontSize: 14,
    fontWeight: '700',
  },
  comparativa: {
    color: COLORES.blanco,
    fontSize: 12,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: 12,
  },
  filaMetricas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  metrica: {
    flex: 1,
    minWidth: 90,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
  },
  metricaValor: {
    fontSize: 17,
    fontWeight: '700',
  },
  metricaEtiqueta: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 11,
    textAlign: 'center',
  },
  avisoError: {
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  textoAvisoError: {
    color: COLORES.oscuro,
    fontSize: 13,
    textAlign: 'center',
  },
  grilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  tarjetaResumen: {
    width: '48%',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 14,
  },
  tarjetaIndicador: {
    backgroundColor: COLORES.entrada,
  },
  numeroResumen: {
    fontSize: 26,
    fontWeight: '700',
  },
  etiquetaResumen: {
    marginTop: 4,
    color: COLORES.oscuro,
    fontSize: 13,
  },
  seccion: {
    marginTop: 10,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  tituloSeccion: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  listaBarras: {
    gap: 12,
  },
  filaBarra: {
    gap: 6,
  },
  cabeceraBarra: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  etiquetaBarra: {
    flex: 1,
    color: COLORES.oscuro,
    fontSize: 13,
    fontWeight: '600',
  },
  valorBarra: {
    color: COLORES.gris,
    fontSize: 13,
    fontWeight: '700',
  },
  pistaBarra: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  rellenoBarra: {
    height: '100%',
    borderRadius: 5,
  },
  filaUsuarios: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  datoUsuario: {
    flex: 1,
    alignItems: 'center',
  },
  valorUsuario: {
    color: COLORES.oscuro,
    fontSize: 22,
    fontWeight: '700',
  },
  etiquetaUsuario: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 12,
  },
  textoVacio: {
    color: COLORES.gris,
    fontSize: 13,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORES.fondo,
  },
  textoCentro: {
    color: COLORES.blanco,
    fontSize: 14,
    textAlign: 'center',
  },
});
