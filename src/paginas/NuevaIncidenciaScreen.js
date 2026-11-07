import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

import { crearIncidencia } from '../services/incidencias';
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

const CATEGORIAS = [
  'Iluminación',
  'Infraestructura',
  'Saneamiento',
  'Mobiliario',
  'Equipos',
  'Otros',
];

const PRIORIDADES = ['Baja', 'Media', 'Alta'];

export default function NuevaIncidenciaScreen({ navigation, usuario }) {
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState(null);
  const [prioridad, setPrioridad] = useState(null);
  const [descripcion, setDescripcion] = useState('');
  const [abiertoCategoria, setAbiertoCategoria] = useState(false);
  const [abiertaPrioridad, setAbiertaPrioridad] = useState(false);
  const [ubicacion, setUbicacion] = useState(null);
  const [capturandoUbicacion, setCapturandoUbicacion] = useState(false);
  const [fotos, setFotos] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const capturarUbicacion = async () => {
    if (capturandoUbicacion) return;
    setCapturandoUbicacion(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Se requiere permiso de ubicación para capturarla.');
        return;
      }
      const posicion = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUbicacion({
        lat: posicion.coords.latitude,
        lng: posicion.coords.longitude,
        texto: `Lat: ${posicion.coords.latitude.toFixed(6)}, Lng: ${posicion.coords.longitude.toFixed(6)}`,
      });
    } catch (error) {
      if (__DEV__) console.error('Error al obtener ubicación:', error);
      Alert.alert('Error', 'No se pudo obtener la ubicación.');
    } finally {
      setCapturandoUbicacion(false);
    }
  };

  const agregarFoto = async (indice) => {
    if (fotos[indice]) {
      return;
    }
    if (fotos.length >= 5) {
      Alert.alert('Límite alcanzado', 'Solo puedes agregar hasta 5 fotos.');
      return;
    }

    Alert.alert('Agregar foto', 'Selecciona una opción', [
      {
        text: 'Tomar foto',
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permiso denegado', 'Se requiere permiso para usar la cámara.');
            return;
          }
          const resultado = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.7,
          });
          if (!resultado.canceled && resultado.assets?.[0]?.uri) {
            setFotos((prev) => {
              const nuevo = [...prev];
              nuevo[indice] = resultado.assets[0].uri;
              return nuevo.filter((f) => !!f).slice(0, 5);
            });
          }
        },
      },
      {
        text: 'Elegir de galería',
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permiso denegado', 'Se requiere permiso para acceder a la galería.');
            return;
          }
          const resultado = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.7,
          });
          if (!resultado.canceled && resultado.assets?.[0]?.uri) {
            setFotos((prev) => {
              const nuevo = [...prev];
              nuevo[indice] = resultado.assets[0].uri;
              return nuevo.filter((f) => !!f).slice(0, 5);
            });
          }
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const guardar = async () => {
    if (!titulo.trim()) {
      Alert.alert('Falta información', 'Ingresa un título para la incidencia.');
      return;
    }
    if (!categoria) {
      Alert.alert('Falta información', 'Selecciona una categoría.');
      return;
    }
    if (!descripcion.trim()) {
      Alert.alert('Falta información', 'Ingresa una descripción del problema.');
      return;
    }
    if (!usuario?.id) {
      Alert.alert('Error', 'No hay sesión activa.');
      return;
    }
    setGuardando(true);
    try {
      await crearIncidencia({
        titulo: titulo.trim(),
        descripcion,
        categoria,
        prioridad,
        ubicacionTexto: ubicacion?.texto || null,
        lat: ubicacion?.lat ?? null,
        lng: ubicacion?.lng ?? null,
        fotos,
        idReportante: usuario.id,
      });
      Alert.alert('Éxito', 'Incidencia registrada correctamente.', [
        { text: 'Aceptar', onPress: () => navigation.navigate('Incidencias') },
      ]);
      setCategoria(null);
      setPrioridad(null);
      setDescripcion('');
      setTitulo('');
      setUbicacion(null);
      setFotos([]);
    } catch (error) {
      if (__DEV__) console.error('Error al guardar incidencia:', error);
      Alert.alert('Error', 'No se pudo guardar la incidencia.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Text style={estilos.etiqueta}>Título *</Text>
      <TextInput
        style={estilos.tituloEntrada}
        placeholder="Ej. Luminaria sin funcionar en el patio"
        placeholderTextColor={COLORES.gris}
        value={titulo}
        onChangeText={setTitulo}
        maxLength={80}
      />

      <Text style={estilos.etiqueta}>Categoría *</Text>
      <View style={estilos.selectContenedor}>
        <Pressable style={estilos.select} onPress={() => setAbiertoCategoria((v) => !v)}>
          <Text style={categoria ? estilos.selectTexto : estilos.selectPlaceholder}>
            {categoria ?? 'Seleccionar categoría...'}
          </Text>
          <Ionicons name="chevron-down" size={20} style={estilos.selectFlecha} />
        </Pressable>
        {abiertoCategoria ? (
          <View style={estilos.opciones}>
            {CATEGORIAS.map((opcion) => (
              <Pressable
                key={opcion}
                style={estilos.opcion}
                onPress={() => {
                  setCategoria(opcion);
                  setAbiertoCategoria(false);
                }}
              >
                <Text style={estilos.opcionTexto}>{opcion}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Text style={estilos.etiqueta}>Prioridad</Text>
      <View style={estilos.selectContenedor}>
        <Pressable style={estilos.select} onPress={() => setAbiertaPrioridad((v) => !v)}>
          <Text style={prioridad ? estilos.selectTexto : estilos.selectPlaceholder}>
            {prioridad ?? 'Seleccionar prioridad...'}
          </Text>
          <Ionicons name="chevron-down" size={20} style={estilos.selectFlecha} />
        </Pressable>
        {abiertaPrioridad ? (
          <View style={estilos.opciones}>
            {PRIORIDADES.map((opcion) => (
              <Pressable
                key={opcion}
                style={estilos.opcion}
                onPress={() => {
                  setPrioridad(opcion);
                  setAbiertaPrioridad(false);
                }}
              >
                <Text style={estilos.opcionTexto}>{opcion}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Text style={estilos.etiqueta}>Descripción *</Text>
      <TextInput
        style={estilos.descripcion}
        multiline
        placeholder="Describe el problema detectado..."
        placeholderTextColor={COLORES.gris}
        value={descripcion}
        onChangeText={setDescripcion}
      />

      <Text style={estilos.etiqueta}>Ubicación</Text>
      {ubicacion ? (
        <View style={estilos.tarjetaUbicacion}>
          <MapaUbicacion
            lat={ubicacion.lat}
            lng={ubicacion.lng}
            titulo="Ubicación de la incidencia"
            style={estilos.mapaPrevia}
            vistaPrevia
          />
          <View style={estilos.detalleUbicacion}>
            <View style={estilos.textosUbicacion}>
              <Text style={estilos.ubicacionTexto}>Ubicación capturada</Text>
              <Text style={estilos.ubicacionNota}>{ubicacion.texto}</Text>
            </View>
            <Pressable
              style={estilos.botonActualizarUbicacion}
              onPress={capturarUbicacion}
              disabled={capturandoUbicacion}
              accessibilityRole="button"
              accessibilityLabel="Actualizar ubicación GPS"
            >
              {capturandoUbicacion ? (
                <ActivityIndicator color={COLORES.primario} size="small" />
              ) : (
                <Ionicons name="refresh" size={20} color={COLORES.primario} />
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          style={estilos.ubicacion}
          onPress={capturarUbicacion}
          disabled={capturandoUbicacion}
          accessibilityRole="button"
          accessibilityLabel="Capturar ubicación GPS"
        >
          {capturandoUbicacion ? (
            <ActivityIndicator color={COLORES.primario} />
          ) : (
            <Ionicons name="location-outline" size={28} color={COLORES.primario} />
          )}
          <Text style={estilos.ubicacionTexto}>
            {capturandoUbicacion ? 'Obteniendo ubicación...' : 'Capturar ubicación GPS'}
          </Text>
          <Text style={estilos.ubicacionNota}>Se mostrará una vista previa del mapa al capturarla</Text>
        </Pressable>
      )}

      <Text style={estilos.etiqueta}>Evidencia fotográfica</Text>
      <View style={estilos.fotos}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Pressable key={i} style={estilos.foto} onPress={() => agregarFoto(i)}>
            {fotos[i] ? (
              <Image source={{ uri: fotos[i] }} style={estilos.fotoImagen} />
            ) : (
              <Text style={estilos.fotoIcono}>+</Text>
            )}
          </Pressable>
        ))}
      </View>
      <Text style={estilos.notaFotos}>Fotos agregadas: {fotos.length} / 5</Text>

      <Pressable style={[estilos.botonGuardar, guardando && { opacity: 0.6 }]} onPress={guardar} disabled={guardando}>
        <Text style={estilos.textoGuardar}>{guardando ? 'Guardando...' : 'Guardar incidencia'}</Text>
      </Pressable>
      {/* [Navegación - Tab] Cancela el formulario y vuelve a la pestaña Inicio. */}
      <Pressable style={estilos.botonCancelar} onPress={() => navigation.navigate('Inicio')}>
        <Text style={estilos.textoCancelar}>Cancelar</Text>
      </Pressable>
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
  etiqueta: {
    marginBottom: 9,
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '600',
  },
  tituloEntrada: {
    minHeight: 52,
    marginBottom: 19,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORES.oscuro,
    fontSize: 15,
  },
  selectContenedor: {
    marginBottom: 19,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    minHeight: 52,
    paddingVertical: 13,
  },
  selectTexto: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  selectPlaceholder: {
    color: COLORES.gris,
    fontSize: 15,
  },
  selectFlecha: {
    color: COLORES.primario,
    width: 24,
    textAlign: 'center',
  },
  opciones: {
    marginTop: 6,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    overflow: 'hidden',
  },
  opcion: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  opcionTexto: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  descripcion: {
    minHeight: 110,
    marginBottom: 19,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
    color: COLORES.oscuro,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  ubicacion: {
    marginBottom: 16,
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    borderStyle: 'dashed',
    paddingVertical: 20,
    paddingHorizontal: 14,
  },
  ubicacionIcono: {
    color: COLORES.primario,
    fontSize: 28,
    fontWeight: '700',
  },
  ubicacionTexto: {
    marginTop: 6,
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  ubicacionNota: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 12,
  },
  tarjetaUbicacion: {
    marginBottom: 16,
    overflow: 'hidden',
    backgroundColor: COLORES.entrada,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  mapaPrevia: {
    height: 170,
    width: '100%',
  },
  detalleUbicacion: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  textosUbicacion: {
    flex: 1,
  },
  botonActualizarUbicacion: {
    width: 40,
    height: 40,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#EAF3F9',
  },
  fotos: {
    flexDirection: 'row',
    gap: 10,
  },
  foto: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    borderStyle: 'dashed',
  },
  fotoIcono: {
    color: COLORES.primario,
    fontSize: 26,
    fontWeight: '700',
  },
  fotoImagen: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  notaFotos: {
    marginTop: 6,
    color: COLORES.blanco,
    fontSize: 12,
  },
  botonGuardar: {
    marginTop: 24,
    backgroundColor: '#E8D68A',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoGuardar: {
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  botonCancelar: {
    marginTop: 10,
    backgroundColor: '#FCE8E6',
    borderWidth: 1,
    borderColor: '#E8B8B4',
    borderRadius: 8,
    alignItems: 'center',
    paddingVertical: 12,
  },
  textoCancelar: {
    color: '#9B2C27',
    fontSize: 15,
    fontWeight: '600',
  },
});
