import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

const COLORES = {
  fondo: '#F1F5F9',
  texto: '#334155',
  secundario: '#64748B',
};

export default function MapaUbicacion({ lat, lng, titulo, style, vistaPrevia = false }) {
  const coordenadasValidas = lat !== null && lat !== undefined
    && lng !== null && lng !== undefined
    && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const androidMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const disponible = coordenadasValidas
    && Platform.OS !== 'web'
    && (Platform.OS !== 'android' || Boolean(androidMapsApiKey));

  if (!disponible) {
    const mensaje = !coordenadasValidas
      ? 'No hay coordenadas disponibles para mostrar.'
      : Platform.OS === 'web'
        ? 'El mapa está disponible en la aplicación móvil.'
        : 'Configura EXPO_PUBLIC_GOOGLE_MAPS_API_KEY y vuelve a compilar la aplicación para mostrar el mapa.';

    return (
      <View style={[estilos.aviso, style]}>
        <Text style={estilos.avisoTitulo}>Mapa no disponible</Text>
        <Text style={estilos.avisoTexto}>{mensaje}</Text>
      </View>
    );
  }

  const coordenada = { latitude: Number(lat), longitude: Number(lng) };

  return (
    <MapView
      key={`${coordenada.latitude}:${coordenada.longitude}`}
      style={style || estilos.mapa}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      initialRegion={{ ...coordenada, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
      scrollEnabled={!vistaPrevia}
      zoomEnabled={!vistaPrevia}
      rotateEnabled={!vistaPrevia}
      pitchEnabled={!vistaPrevia}
      toolbarEnabled={!vistaPrevia}
      accessibilityLabel={`Mapa de ${titulo || 'la incidencia'}`}
    >
      <Marker coordinate={coordenada} title={titulo || 'Ubicación de la incidencia'} />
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
