import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapaUbicacion from '../componentes/MapaUbicacion';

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

export default function UbicacionScreen({ navigation, route }) {
  const lat = route?.params?.lat;
  const lng = route?.params?.lng;
  const titulo = route?.params?.titulo || 'Incidencia';
  const coordenadasValidas = lat !== null && lat !== undefined
    && lng !== null && lng !== undefined
    && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  return (
    <View style={estilos.pantalla}>
      {coordenadasValidas ? (
        <MapaUbicacion lat={lat} lng={lng} titulo={titulo} style={estilos.mapaReal} />
      ) : (
        <View style={estilos.mapaVacio}>
          <Ionicons name="location-outline" size={42} color={COLORES.gris} />
          <Text style={estilos.mensajeSinUbicacion}>Esta incidencia no tiene una ubicación guardada.</Text>
        </View>
      )}

      <View style={estilos.hoja}>
        <Text style={estilos.hojaTitulo}>INCIDENCIA LOCALIZADA</Text>
        <Text style={estilos.hojaLugar}>{titulo}</Text>
        {coordenadasValidas ? (
          <Text style={estilos.coordenadas}>Lat: {Number(lat).toFixed(6)}, Lng: {Number(lng).toFixed(6)}</Text>
        ) : null}
        {/* [Navegación - Stack] Cierra el mapa y regresa al detalle de incidencia. */}
        <Pressable style={estilos.botonDetalle} onPress={() => navigation.goBack()}>
          <Text style={estilos.textoDetalle}>Volver al detalle</Text>
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  mapaReal: {
    flex: 1,
  },
  mapaVacio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    padding: 28,
  },
  mensajeSinUbicacion: {
    marginTop: 12,
    color: COLORES.gris,
    fontSize: 15,
    textAlign: 'center',
  },
  hoja: {
    backgroundColor: COLORES.entrada,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    padding: 16,
  },
  hojaTitulo: {
    color: COLORES.verde,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  hojaLugar: {
    marginTop: 6,
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
  },
  coordenadas: {
    marginTop: 4,
    color: COLORES.gris,
    fontSize: 12,
  },
  botonDetalle: {
    marginTop: 14,
    alignItems: 'center',
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingVertical: 13,
  },
  textoDetalle: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});
