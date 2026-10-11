import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { guardarPreferencias, leerPreferencias } from '../services/preferencias';

// [Usuario / Perfil] Estilos - Colores de las tarjetas y el feedback de preferencias.
const COLORES = {
  primario: '#0565A9',
  verde: '#298843',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
};

// [Usuario / Perfil] Estado inicial - Preferencias predeterminadas antes de leer AsyncStorage.
const PREFERENCIAS_VACIAS = {
  notifCambioEstado: true,
  notifComentarios: true,
  filtroDefecto: 'Todos',
  ordenDefecto: 'Más recientes',
  temaOscuro: false,
};

export default function OpcionesScreen({ idUsuario }) {
  // [Usuario / Perfil] Estado - Conserva las opciones editadas, la carga y los mensajes de resultado.
  const [prefs, setPrefs] = useState({ ...PREFERENCIAS_VACIAS });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  // [Usuario / Perfil] Función 1 - Carga las preferencias guardadas para la cuenta actual.
  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setMensaje(null);
    try {
      // [Usuario / Perfil] Async/Await - Espera la lectura local antes de actualizar los controles.
      const datos = await leerPreferencias(idUsuario);
      setPrefs({ ...PREFERENCIAS_VACIAS, ...datos });
    } catch {
      setError('No se pudieron cargar las preferencias.');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // [Usuario / Perfil] useFocusEffect - Recarga preferencias al volver a abrir la pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Usuario / Perfil] Función 2 - Actualiza una opción en el estado mientras se edita.
  const actualizar = (campo, valor) => {
    setPrefs((prev) => ({ ...prev, [campo]: valor }));
    setMensaje(null);
  };

  // [Usuario / Perfil] Función 3 - Persiste las preferencias y comunica el resultado.
  const guardar = async () => {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      // [Usuario / Perfil] Async/Await - Espera guardar las opciones antes de mostrar confirmación.
      await guardarPreferencias(idUsuario, prefs);
      setMensaje('Preferencias guardadas correctamente.');
    } catch {
      setError('No se pudieron guardar las preferencias.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <View style={[estilos.centro, estilos.pantalla]}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  // [Usuario / Perfil] Vista - Presenta las opciones de notificación y tema, junto al botón de guardado.
  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={estilos.tituloSeccion}>Notificaciones</Text>
      <View style={estilos.tarjeta}>
        <View style={estilos.filaOpcion}>
          <View style={estilos.columnaTema}>
            <Text style={estilos.textoOpcion}>Cambio de estado</Text>
            <Text style={estilos.textoSubtitulo}>
              Recibe un aviso cuando cambie el estado de una incidencia que reportaste.
            </Text>
          </View>
          <Switch
            value={prefs.notifCambioEstado}
            onValueChange={(v) => actualizar('notifCambioEstado', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.filaOpcion}>
          <View style={estilos.columnaTema}>
            <Text style={estilos.textoOpcion}>Nuevos comentarios</Text>
            <Text style={estilos.textoSubtitulo}>
              Recibe un aviso cuando agreguen un comentario a tus incidencias.
            </Text>
          </View>
          <Switch
            value={prefs.notifComentarios}
            onValueChange={(v) => actualizar('notifComentarios', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

      <Text style={estilos.tituloSeccion}>Tema</Text>
      <View style={estilos.tarjeta}>
        <View style={estilos.filaOpcion}>
          <View style={estilos.columnaTema}>
            <Text style={estilos.textoOpcion}>Tema oscuro</Text>
            <Text style={estilos.textoSubtitulo}>
              Cambia los colores para facilitar la lectura en ambientes con poca luz.
            </Text>
          </View>
          <Switch
            value={prefs.temaOscuro}
            onValueChange={(v) => actualizar('temaOscuro', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

      {error ? <Text style={estilos.textoError}>{error}</Text> : null}
      {mensaje ? <Text style={estilos.textoExito}>{mensaje}</Text> : null}

      <Pressable
        style={[estilos.botonGuardar, guardando && estilos.botonDeshabilitado]}
        onPress={guardar}
        disabled={guardando}
      >
        {guardando ? (
          <ActivityIndicator color={COLORES.blanco} />
        ) : (
          <Text style={estilos.textoBoton}>Guardar preferencias</Text>
        )}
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
    padding: 20,
    paddingBottom: 40,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  tituloSeccion: {
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  tarjeta: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  filaOpcion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  columnaTema: {
    flexShrink: 1,
    paddingRight: 16,
  },
  textoOpcion: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  textoSubtitulo: {
    color: COLORES.gris,
    fontSize: 12,
    marginTop: 3,
  },
  divisor: {
    height: 1,
    backgroundColor: COLORES.borde,
  },
  textoError: {
    marginTop: 16,
    color: '#FFD6D3',
    fontSize: 13,
  },
  textoExito: {
    marginTop: 16,
    color: '#DDF3E2',
    fontSize: 13,
  },
  botonGuardar: {
    marginTop: 24,
    backgroundColor: COLORES.verde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBoton: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '600',
  },
});
