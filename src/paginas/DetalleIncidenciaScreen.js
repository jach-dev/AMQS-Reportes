import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { obtenerIncidencia } from '../services/incidencias';
import { esAdmin } from '../services/roles';
import { formatearFechaHora } from '../utils/fechas';
import GrabadorAudio from '../componentes/GrabadorAudio';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
};

const ESTADO_PILL = {
  Pendiente: '#CBA81C',
  'En Proceso': '#0565A9',
  Resuelta: '#298843',
};

export default function DetalleIncidenciaScreen({ navigation, route, usuario }) {
  const idIncidencia = route?.params?.idIncidencia;
  const [incidencia, setIncidencia] = useState(null);
  const admin = esAdmin(usuario?.rol);

  const cargar = useCallback(async () => {
    if (!idIncidencia) return;
    try {
      const datos = await obtenerIncidencia(idIncidencia);
      setIncidencia(datos);
    } catch (error) {
      if (__DEV__) console.error('Error al obtener incidencia:', error);
    }
  }, [idIncidencia]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (!incidencia) {
    return (
      <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
        <Text style={estilos.titulo}>Cargando...</Text>
      </ScrollView>
    );
  }

  const fecha = formatearFechaHora(incidencia.fecha_creacion);
  const colorPill = ESTADO_PILL[incidencia.estado] || COLORES.primario;

  const informacion = [
    { etiqueta: 'DESCRIPCIÓN', valor: incidencia.descripcion },
    { etiqueta: 'REPORTANTE', valor: incidencia.reportante_nombre || incidencia.reportante_usuario },
    { etiqueta: 'FECHA DE REPORTE', valor: fecha },
    { etiqueta: 'CATEGORÍA', valor: incidencia.categoria },
    { etiqueta: 'PRIORIDAD', valor: incidencia.prioridad || 'No especificada' },
  ];

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <View style={estilos.encabezado}>
        <View style={estilos.pills}>
          <Text style={[estilos.pill, { backgroundColor: colorPill }]}>{incidencia.estado}</Text>
          <Text style={[estilos.pill, { backgroundColor: COLORES.primario }]}>{incidencia.categoria}</Text>
        </View>
      </View>

      <Text style={estilos.titulo}>{incidencia.titulo}</Text>

      {incidencia.fotos && incidencia.fotos.length > 0 ? (
        <>
          <Text style={estilos.seccion}>Evidencia fotográfica</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {incidencia.fotos.map((foto) => (
              <Image key={foto.id} source={{ uri: foto.uri_foto }} style={estilos.fotoImg} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {incidencia.audio_uri ? (
        <>
          <Text style={estilos.seccion}>Nota de voz</Text>
          <GrabadorAudio uri={incidencia.audio_uri} editable={false} />
        </>
      ) : null}

      <View style={estilos.tarjetaInfo}>
        {informacion.map((fila) => (
          <View key={fila.etiqueta} style={estilos.filaInfo}>
            <Text style={estilos.etiquetaInfo}>{fila.etiqueta}</Text>
            <Text style={estilos.valorInfo}>{fila.valor}</Text>
          </View>
        ))}
        {incidencia.ubicacion_texto ? (
          <View style={estilos.filaInfo}>
            <Text style={estilos.etiquetaInfo}>UBICACIÓN</Text>
            <Text style={estilos.valorInfo}>{incidencia.ubicacion_texto}</Text>
          </View>
        ) : null}
      </View>

      {/* [Navegación - Stack] Abre la ubicación de la incidencia. */}
      {incidencia.lat !== null && incidencia.lat !== undefined
        && incidencia.lng !== null && incidencia.lng !== undefined
        && Number.isFinite(Number(incidencia.lat)) && Number.isFinite(Number(incidencia.lng)) ? (
        <Pressable style={estilos.botonMapa} onPress={() => navigation.navigate('Ubicacion', { lat: incidencia.lat, lng: incidencia.lng, titulo: incidencia.titulo })}>
          <Text style={estilos.textoMapa}>Ver ubicación en mapa</Text>
        </Pressable>
      ) : (
        <View style={estilos.ubicacionNoDisponible}>
          <Text style={estilos.textoUbicacionNoDisponible}>Esta incidencia no tiene una ubicación guardada.</Text>
        </View>
      )}
      {/* [Navegación - Stack] Abre el formulario para cambiar el estado. */}
      {admin ? (
        <Pressable style={estilos.botonEstado} onPress={() => navigation.navigate('CambiarEstado', { idIncidencia: incidencia.id, incidencia })}>
          <Text style={estilos.textoEstado}>Cambiar estado</Text>
        </Pressable>
      ) : null}

      <Text style={estilos.seccion}>Comentarios (0)</Text>
      <View style={estilos.vacioComentarios}>
        <Text style={estilos.vacioTexto}>Aún no hay comentarios.</Text>
      </View>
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
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  pills: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    color: COLORES.blanco,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORES.primario,
    borderWidth: 1,
    borderColor: COLORES.primario,
    overflow: 'hidden',
  },
  titulo: {
    marginTop: 10,
    color: COLORES.blanco,
    fontSize: 20,
    fontWeight: '700',
  },
  seccion: {
    marginTop: 22,
    marginBottom: 8,
    color: COLORES.blanco,
    fontSize: 14,
    fontWeight: '600',
  },
  foto: {
    width: 96,
    height: 80,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  fotoIcono: {
    color: COLORES.gris,
    fontSize: 24,
    fontWeight: '700',
  },
  fotoImg: {
    width: 120,
    height: 90,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: COLORES.borde,
  },
  tarjetaInfo: {
    marginTop: 22,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  filaInfo: {
    marginBottom: 14,
  },
  etiquetaInfo: {
    color: COLORES.gris,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  valorInfo: {
    color: COLORES.oscuro,
    fontSize: 15,
    lineHeight: 21,
  },
  botonMapa: {
    marginTop: 22,
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    paddingVertical: 14,
  },
  textoMapa: {
    color: COLORES.primario,
    fontSize: 15,
    fontWeight: '600',
  },
  ubicacionNoDisponible: {
    marginTop: 22,
    padding: 14,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  textoUbicacionNoDisponible: {
    color: COLORES.gris,
    fontSize: 14,
  },
  botonEstado: {
    marginTop: 10,
    alignItems: 'center',
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingVertical: 14,
  },
  textoEstado: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
  vacioComentarios: {
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 18,
  },
  vacioTexto: {
    color: COLORES.gris,
    fontSize: 14,
    textAlign: 'center',
  },
});
