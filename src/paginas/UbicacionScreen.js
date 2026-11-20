import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import MapaUbicacion from '../componentes/MapaUbicacion';
import { avisarPermisoDenegado } from '../utils/permisos';
import { calcularDistanciaMetros, formatearDistanciaAproximada } from '../utils/distancia';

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

const TIEMPO_MAXIMO_UBICACION = 15000;

function obtenerPosicionConLimite() {
  let temporizador;
  const limite = new Promise((_, rechazar) => {
    temporizador = setTimeout(
      () => rechazar(new Error('TIEMPO_UBICACION')),
      TIEMPO_MAXIMO_UBICACION,
    );
  });

  return Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    limite,
  ]).finally(() => clearTimeout(temporizador));
}

export default function UbicacionScreen({ navigation, route }) {
  const lat = route?.params?.lat;
  const lng = route?.params?.lng;
  const titulo = route?.params?.titulo || 'Incidencia';
  const coordenadasValidas = lat !== null && lat !== undefined
    && lng !== null && lng !== undefined
    && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  const [miUbicacion, setMiUbicacion] = useState(null);
  const [obteniendoUbicacion, setObteniendoUbicacion] = useState(false);
  const [mensajeUbicacion, setMensajeUbicacion] = useState('');
  const montadoRef = useRef(true);
  const solicitudRef = useRef(0);

  useEffect(() => () => {
    montadoRef.current = false;
    solicitudRef.current += 1;
  }, []);

  const distanciaMetros = miUbicacion
    ? calcularDistanciaMetros(lat, lng, miUbicacion.lat, miUbicacion.lng)
    : null;
  const distanciaTexto = formatearDistanciaAproximada(distanciaMetros);

  const mostrarMiUbicacion = async () => {
    if (!coordenadasValidas || obteniendoUbicacion) return;

    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;
    setObteniendoUbicacion(true);
    setMensajeUbicacion('');

    try {
      const serviciosActivos = await Location.hasServicesEnabledAsync();
      if (!serviciosActivos && Platform.OS === 'android') {
        try {
          await Location.enableNetworkProviderAsync();
        } catch {
          // Si el usuario no activa la ubicación, se informa más abajo.
        }
      }

      if (solicitud !== solicitudRef.current || !montadoRef.current) return;

      const serviciosDisponibles = serviciosActivos || await Location.hasServicesEnabledAsync();
      if (!serviciosDisponibles) {
        setMensajeUbicacion('Activa la ubicación del dispositivo e inténtalo de nuevo.');
        Alert.alert(
          'Ubicación desactivada',
          'Activa la ubicación del dispositivo para mostrar tu posición en el mapa.',
          [{ text: 'Entendido' }],
        );
        return;
      }

      const permiso = await Location.requestForegroundPermissionsAsync();
      if (solicitud !== solicitudRef.current || !montadoRef.current) return;
      if (!permiso.granted) {
        avisarPermisoDenegado('acceder a la ubicación', permiso.canAskAgain);
        setMensajeUbicacion('No se concedió permiso para acceder a tu ubicación.');
        return;
      }

      let posicion = null;
      try {
        posicion = await obtenerPosicionConLimite();
      } catch (error) {
        if (error?.message !== 'TIEMPO_UBICACION') throw error;
        posicion = await Location.getLastKnownPositionAsync().catch(() => null);
      }

      if (solicitud !== solicitudRef.current || !montadoRef.current) return;

      if (!posicion?.coords) {
        setMensajeUbicacion('No se pudo obtener tu ubicación actual. Puedes intentarlo de nuevo.');
        return;
      }

      setMiUbicacion({
        lat: posicion.coords.latitude,
        lng: posicion.coords.longitude,
      });
      setMensajeUbicacion('');
    } catch (error) {
      if (__DEV__) console.error('Error al obtener ubicación del usuario:', error);
      if (solicitud === solicitudRef.current && montadoRef.current) {
        setMensajeUbicacion('No se pudo obtener tu ubicación. Inténtalo de nuevo.');
      }
    } finally {
      if (solicitud === solicitudRef.current && montadoRef.current) {
        setObteniendoUbicacion(false);
      }
    }
  };

  return (
    <View style={estilos.pantalla}>
      {coordenadasValidas ? (
        <MapaUbicacion
          lat={lat}
          lng={lng}
          titulo={titulo}
          style={estilos.mapaReal}
          miUbicacion={miUbicacion}
        />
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

        {coordenadasValidas && miUbicacion && distanciaTexto ? (
          <View style={estilos.distanciaContenedor}>
            <Ionicons name="navigate-outline" size={18} color={COLORES.primario} />
            <Text style={estilos.distanciaTexto}>
              Distancia aproximada: {distanciaTexto} (en línea recta)
            </Text>
          </View>
        ) : null}

        {coordenadasValidas && mensajeUbicacion ? (
          <Text style={estilos.mensajeEstado}>{mensajeUbicacion}</Text>
        ) : null}

        {coordenadasValidas ? (
          <Pressable
            style={[estilos.botonUbicacion, obteniendoUbicacion && estilos.botonDeshabilitado]}
            onPress={mostrarMiUbicacion}
            disabled={obteniendoUbicacion}
            accessibilityRole="button"
            accessibilityLabel={miUbicacion ? 'Actualizar mi ubicación' : 'Mostrar mi ubicación'}
          >
            {obteniendoUbicacion ? (
              <ActivityIndicator color={COLORES.primario} size="small" />
            ) : (
              <Ionicons name="locate-outline" size={18} color={COLORES.primario} />
            )}
            <Text style={estilos.textoBotonUbicacion}>
              {obteniendoUbicacion
                ? 'Obteniendo tu ubicación...'
                : (miUbicacion ? 'Actualizar mi ubicación' : 'Mostrar mi ubicación')}
            </Text>
          </Pressable>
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
  distanciaContenedor: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EAF3F9',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  distanciaTexto: {
    flex: 1,
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  mensajeEstado: {
    marginTop: 10,
    color: COLORES.gris,
    fontSize: 13,
  },
  botonUbicacion: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    paddingVertical: 12,
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  textoBotonUbicacion: {
    color: COLORES.primario,
    fontSize: 15,
    fontWeight: '600',
  },
  botonDetalle: {
    marginTop: 10,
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

