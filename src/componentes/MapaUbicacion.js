import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

const COLORES = {
  fondo: '#F1F5F9',
  texto: '#334155',
  secundario: '#64748B',
  linea: '#0565A9',
};

const MIN_DELTA = 0.0025;

function calcularRegionParaPuntos(puntos) {
  const latitudes = puntos.map((p) => p.latitude);
  const longitudes = puntos.map((p) => p.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);
  const latitudeDelta = Math.max((maxLat - minLat) * 1.6, MIN_DELTA);
  const longitudeDelta = Math.max((maxLng - minLng) * 1.6, MIN_DELTA);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta,
    longitudeDelta,
  };
}

export default function MapaUbicacion({
  lat,
  lng,
  titulo,
  style,
  vistaPrevia = false,
  miUbicacion = null,
}) {
  const mapRef = useRef(null);
  const [mapaListo, setMapaListo] = useState(false);

  const coordenadasValidas = lat !== null && lat !== undefined
    && lng !== null && lng !== undefined
    && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  const miUbicacionValida = !vistaPrevia
    && miUbicacion !== null
    && miUbicacion !== undefined
    && Number.isFinite(Number(miUbicacion.lat))
    && Number.isFinite(Number(miUbicacion.lng));

  const disponible = coordenadasValidas && Platform.OS !== 'web';

  const coordenada = useMemo(
    () => (coordenadasValidas ? { latitude: Number(lat), longitude: Number(lng) } : null),
    [coordenadasValidas, lat, lng],
  );

  const coordenadaUsuario = useMemo(
    () => (miUbicacionValida
      ? { latitude: Number(miUbicacion.lat), longitude: Number(miUbicacion.lng) }
      : null),
    [miUbicacionValida, miUbicacion],
  );

  useEffect(() => {
    if (!mapaListo || !coordenada || !coordenadaUsuario || !mapRef.current) return;

    const puntos = [coordenada, coordenadaUsuario];
    const region = calcularRegionParaPuntos(puntos);

    // Ajusta la cámara para mostrar incidencia y usuario; en puntos muy cercanos usa una región mínima.
    if (region.latitudeDelta <= MIN_DELTA * 1.1 && region.longitudeDelta <= MIN_DELTA * 1.1) {
      mapRef.current.animateToRegion(region, 350);
      return;
    }

    mapRef.current.fitToCoordinates(puntos, {
      edgePadding: { top: 70, right: 60, bottom: 70, left: 60 },
      animated: true,
    });
  }, [mapaListo, coordenada, coordenadaUsuario]);

  if (!disponible) {
    const mensaje = !coordenadasValidas
      ? 'No hay coordenadas disponibles para mostrar.'
      : 'El mapa está disponible en la aplicación móvil.';

    return (
      <View style={[estilos.aviso, style]}>
        <Text style={estilos.avisoTitulo}>Mapa no disponible</Text>
        <Text style={estilos.avisoTexto}>{mensaje}</Text>
      </View>
    );
  }

  return (
    <MapView
      ref={mapRef}
      key={`${coordenada.latitude}:${coordenada.longitude}`}
      style={style || estilos.mapa}
      initialRegion={{ ...coordenada, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
      onMapReady={() => setMapaListo(true)}
      scrollEnabled={!vistaPrevia}
      zoomEnabled={!vistaPrevia}
      rotateEnabled={!vistaPrevia}
      pitchEnabled={!vistaPrevia}
      toolbarEnabled={!vistaPrevia}
      accessibilityLabel={`Mapa de ${titulo || 'la incidencia'}`}
    >
      <Marker
        coordinate={coordenada}
        title={titulo || 'Ubicación de la incidencia'}
        description="Incidencia"
      />
      {coordenadaUsuario ? (
        <>
          <Marker
            coordinate={coordenadaUsuario}
            title="Tu ubicación"
            description="Ubicación actual"
            pinColor="#298843"
          />
          <Polyline
            coordinates={[coordenadaUsuario, coordenada]}
            strokeColor={COLORES.linea}
            strokeWidth={3}
            lineDashPattern={[6, 6]}
          />
        </>
      ) : null}
    </MapView>
  );
}

const estilos = StyleSheet.create({
  mapa: {
    flex: 1,
  },
  aviso: {
    minHeight: 110,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORES.fondo,
    padding: 18,
  },
  avisoTitulo: {
    color: COLORES.texto,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  avisoTexto: {
    marginTop: 6,
    color: COLORES.secundario,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
});
