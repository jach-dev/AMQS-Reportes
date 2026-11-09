import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { File } from 'expo-file-system';

import { avisarPermisoDenegado } from '../utils/permisos';

const COLORES = {
  primario: '#0565A9',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  gris: '#475569',
  borde: '#D1D5DB',
  entrada: '#FFFFFF',
  fondoAccion: '#EAF3F9',
};

function formatearSegundos(valor) {
  const total = Math.max(0, Math.floor(Number(valor) || 0));
  const minutos = String(Math.floor(total / 60)).padStart(2, '0');
  const segundos = String(total % 60).padStart(2, '0');
  return `${minutos}:${segundos}`;
}

function eliminarArchivo(uri) {
  if (!uri) return;
  try {
    const archivo = new File(uri);
    if (archivo.exists) {
      archivo.delete();
    }
  } catch (error) {
    if (__DEV__) console.warn('No se pudo eliminar el archivo de audio:', error);
  }
}

export default function GrabadorAudio({ uri, onChange, editable = true, style }) {
  // La grabación se guarda directamente en el directorio de documentos de la app.
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    directory: 'document',
  });
  const recorderState = useAudioRecorderState(recorder, 250);
  const recorderRef = useRef(recorder);
  const playerRef = useRef(null);
  const subscriptionRef = useRef(null);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [tiempo, setTiempo] = useState(0);
  const [duracion, setDuracion] = useState(0);

  recorderRef.current = recorder;

  const detenerReproductor = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
    if (playerRef.current) {
      try {
        playerRef.current.pause();
      } catch {
        // El reproductor pudo haber sido liberado antes.
      }
      try {
        playerRef.current.remove();
      } catch {
        // El reproductor pudo haber sido liberado antes.
      }
      playerRef.current = null;
    }
    setReproduciendo(false);
    setTiempo(0);
  }, []);

  useEffect(() => {
    detenerReproductor();
    setDuracion(0);
  }, [uri, detenerReproductor]);

  useEffect(
    () => () => {
      detenerReproductor();
      const actual = recorderRef.current;
      if (actual?.isRecording) {
        actual.stop().catch(() => {});
      }
    },
    [detenerReproductor],
  );

  const iniciarGrabacion = async () => {
    try {
      detenerReproductor();

      const permiso = await AudioModule.requestRecordingPermissionsAsync();
      if (!permiso.granted) {
        avisarPermisoDenegado('usar el micrófono', permiso.canAskAgain);
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (error) {
      if (__DEV__) console.error('Error al iniciar la grabación:', error);
      // [Grabador de audio] Si la grabación no inicia, se restaura el modo de audio normal.
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        // Se ignora para no ocultar el error original.
      }
      Alert.alert('Error', 'No se pudo iniciar la grabación.');
    }
  };

  const detenerGrabacion = async () => {
    try {
      // El archivo queda disponible en `recorder.uri` después de detener.
      await recorder.stop();
      const nuevaUri = recorder.uri;

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      if (!nuevaUri) {
        Alert.alert('Error', 'No se pudo obtener el archivo de audio.');
        return;
      }

      onChange?.(nuevaUri);
    } catch (error) {
      if (__DEV__) console.error('Error al detener la grabación:', error);
      Alert.alert('Error', 'No se pudo guardar la grabación.');
    }
  };

  const alternarReproduccion = async () => {
    if (!uri) return;

    if (reproduciendo && playerRef.current) {
      playerRef.current.pause();
      setReproduciendo(false);
      return;
    }

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      if (!playerRef.current) {
        const player = createAudioPlayer(uri);
        playerRef.current = player;

        subscriptionRef.current = player.addListener('playbackStatusUpdate', (status) => {
          setTiempo(status.currentTime || 0);
          if (Number.isFinite(status.duration) && status.duration > 0) {
            setDuracion(status.duration);
          }

          if (status.didJustFinish) {
            subscriptionRef.current?.remove();
            subscriptionRef.current = null;
            try {
              player.remove();
            } catch {
              // El reproductor pudo haber sido liberado antes.
            }
            if (playerRef.current === player) {
              playerRef.current = null;
            }
            setReproduciendo(false);
            setTiempo(0);
          }
        });
      }

      playerRef.current.play();
      setReproduciendo(true);
    } catch (error) {
      if (__DEV__) console.error('Error al reproducir el audio:', error);
      Alert.alert('Error', 'No se pudo reproducir la nota de voz.');
    }
  };

  const borrar = () => {
    Alert.alert('Eliminar nota de voz', '¿Deseas eliminar esta grabación?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          detenerReproductor();
          if (uri) {
            eliminarArchivo(uri);
          }
          setDuracion(0);
          onChange?.(null);
        },
      },
    ]);
  };

  if (!editable && !uri) {
    return null;
  }

  return (
    <View style={[estilos.contenedor, style]}>
      {recorderState.isRecording ? (
        <View style={estilos.fila}>
          <View style={estilos.puntoRojo} />
          <View style={estilos.info}>
            <Text style={estilos.titulo}>Grabando nota de voz...</Text>
            <Text style={estilos.tiempo}>
              {formatearSegundos(recorderState.durationMillis / 1000)}
            </Text>
          </View>
          <Pressable
            style={estilos.botonDetener}
            onPress={detenerGrabacion}
            accessibilityRole="button"
            accessibilityLabel="Detener grabación"
          >
            <Ionicons name="stop" size={16} color={COLORES.blanco} />
            <Text style={estilos.textoDetener}>Detener</Text>
          </Pressable>
        </View>
      ) : uri ? (
        <View style={estilos.fila}>
          <Pressable
            style={estilos.botonPlay}
            onPress={alternarReproduccion}
            accessibilityRole="button"
            accessibilityLabel={reproduciendo ? 'Pausar nota de voz' : 'Reproducir nota de voz'}
          >
            <Ionicons name={reproduciendo ? 'pause' : 'play'} size={18} color={COLORES.blanco} />
          </Pressable>

          <View style={estilos.info}>
            <Text style={estilos.titulo}>Nota de voz</Text>
            <Text style={estilos.tiempo}>
              {formatearSegundos(tiempo)}
              {duracion > 0 ? ` / ${formatearSegundos(duracion)}` : ''}
            </Text>
          </View>

          {editable ? (
            <View style={estilos.acciones}>
              <Pressable
                style={estilos.botonAccion}
                onPress={borrar}
                accessibilityRole="button"
                accessibilityLabel="Eliminar nota de voz"
              >
                <Ionicons name="trash-outline" size={18} color={COLORES.rojo} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : (
        <Pressable
          style={estilos.botonGrabar}
          onPress={iniciarGrabacion}
          accessibilityRole="button"
          accessibilityLabel="Grabar nota de voz"
        >
          <Ionicons name="mic-outline" size={20} color={COLORES.primario} />
          <Text style={estilos.textoGrabar}>Grabar nota de voz</Text>
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  botonGrabar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    borderStyle: 'dashed',
  },
  textoGrabar: {
    color: COLORES.primario,
    fontSize: 15,
    fontWeight: '600',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  info: {
    flex: 1,
  },
  titulo: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  tiempo: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 12,
  },
  puntoRojo: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORES.rojo,
  },
  botonDetener: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORES.rojo,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  textoDetener: {
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '700',
  },
  botonPlay: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: COLORES.primario,
  },
  acciones: {
    flexDirection: 'row',
    gap: 8,
  },
  botonAccion: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: COLORES.fondoAccion,
  },
});
