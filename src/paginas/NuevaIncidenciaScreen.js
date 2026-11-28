import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';

import { crearIncidencia } from '../services/incidencias';
import GrabadorAudio from '../componentes/GrabadorAudio';
import { avisarPermisoDenegado } from '../utils/permisos';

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
  const [fotos, setFotos] = useState([]);
  const [audioUri, setAudioUri] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [claveGrabador, setClaveGrabador] = useState(0);
  const audioUriRef = useRef(null);
  const guardandoRef = useRef(false);

  const actualizarAudio = useCallback((uri) => {
    audioUriRef.current = uri;
    setAudioUri(uri);
  }, []);

  const reiniciarFormulario = useCallback(({ eliminarAudio = true } = {}) => {
    const audioActual = audioUriRef.current;
    if (eliminarAudio && audioActual) {
      try {
        const archivo = new File(audioActual);
        if (archivo.exists) {
          archivo.delete();
        }
      } catch (error) {
        if (__DEV__) console.warn('No se pudo eliminar el audio temporal:', error);
      }
    }

    audioUriRef.current = null;
    setTitulo('');
    setCategoria(null);
    setPrioridad(null);
    setDescripcion('');
    setAbiertoCategoria(false);
    setAbiertaPrioridad(false);
    setFotos([]);
    setAudioUri(null);
    setGuardando(false);
    setClaveGrabador((valor) => valor + 1);
  }, []);

  // Al salir de la pestaña se descarta el formulario para que no reaparezca al volver.
  // No se reinicia mientras se está guardando para no borrar el audio que se está copiando.
  useFocusEffect(
    useCallback(() => () => {
      if (!guardandoRef.current) {
        reiniciarFormulario();
      }
    }, [reiniciarFormulario]),
  );

  const agregarFoto = async () => {
    Alert.alert('Agregar foto', 'Selecciona una opción', [
      {
        text: 'Tomar foto',
        onPress: async () => {
          try {
            const permiso = await ImagePicker.requestCameraPermissionsAsync();
            if (!permiso.granted) {
              avisarPermisoDenegado('usar la cámara', permiso.canAskAgain);
              return;
            }
            const resultado = await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.7,
            });
            if (!resultado.canceled && resultado.assets?.[0]?.uri) {
              setFotos((prev) => [...prev, resultado.assets[0].uri]);
            }
          } catch (error) {
            if (__DEV__) console.error('Error al tomar la foto:', error);
            Alert.alert('Error', 'No se pudo abrir la cámara.');
          }
        },
      },
      {
        text: 'Elegir de galería',
        onPress: async () => {
          try {
            // [Nueva Incidencia] Galería - El selector del sistema no necesita permiso de almacenamiento.
            const resultado = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: false,
              quality: 0.7,
            });
            if (!resultado.canceled && resultado.assets?.[0]?.uri) {
              setFotos((prev) => [...prev, resultado.assets[0].uri]);
            }
          } catch (error) {
            if (__DEV__) console.error('Error al elegir la foto:', error);
            Alert.alert('Error', 'No se pudo abrir la galería.');
          }
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  // [Nueva Incidencia] Fotos - Quita una miniatura después de confirmar, sin tocar los archivos temporales.
  const quitarFoto = (indice) => {
    Alert.alert('Quitar foto', '¿Deseas quitar esta foto de la incidencia?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => setFotos((prev) => prev.filter((_, posicion) => posicion !== indice)),
      },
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
    guardandoRef.current = true;
    setGuardando(true);
    try {
      await crearIncidencia({
        titulo: titulo.trim(),
        descripcion,
        categoria,
        prioridad,
        fotos,
        audioUri,
        idReportante: usuario.id,
      });
      Alert.alert('Éxito', 'Incidencia registrada correctamente.', [
        { text: 'Aceptar', onPress: () => navigation.navigate('Incidencias') },
      ]);
      // No se elimina el audio original: la incidencia guardada puede apuntar a él si la copia falló.
      reiniciarFormulario({ eliminarAudio: false });
    } catch (error) {
      if (__DEV__) console.error('Error al guardar incidencia:', error);
      Alert.alert('Error', 'No se pudo guardar la incidencia.');
    } finally {
      guardandoRef.current = false;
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

      <Text style={estilos.etiqueta}>Nota de voz</Text>
      <GrabadorAudio
        key={claveGrabador}
        uri={audioUri}
        onChange={actualizarAudio}
        style={estilos.grabador}
      />

      <Text style={estilos.etiqueta}>Evidencia fotográfica</Text>
      <View style={estilos.fotos}>
        {fotos.map((foto, indice) => (
          <Pressable
            key={`${foto}-${indice}`}
            style={estilos.foto}
            onPress={() => quitarFoto(indice)}
            accessibilityRole="button"
            accessibilityLabel={`Quitar foto ${indice + 1}`}
          >
            <Image source={{ uri: foto }} style={estilos.fotoImagen} />
            <View style={estilos.fotoQuitar}>
              <Ionicons name="close" size={14} color={COLORES.blanco} />
            </View>
          </Pressable>
        ))}
        <Pressable
          style={estilos.foto}
          onPress={agregarFoto}
          accessibilityRole="button"
          accessibilityLabel="Agregar foto"
        >
          <Text style={estilos.fotoIcono}>+</Text>
        </Pressable>
      </View>

      <Pressable style={[estilos.botonGuardar, guardando && { opacity: 0.6 }]} onPress={guardar} disabled={guardando}>
        <Text style={estilos.textoGuardar}>{guardando ? 'Guardando...' : 'Guardar incidencia'}</Text>
      </Pressable>
      {/* [Navegación - Tab] Descarta el formulario y vuelve a la pestaña Inicio. */}
      <Pressable
        style={estilos.botonCancelar}
        onPress={() => {
          reiniciarFormulario();
          navigation.navigate('Inicio');
        }}
      >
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
  fotos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  fotoQuitar: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31, 41, 55, 0.82)',
  },
  grabador: {
    marginBottom: 19,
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
