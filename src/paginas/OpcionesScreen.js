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

const FILTROS = ['Todos', 'Pendiente', 'En Proceso', 'Resuelta'];
const ORDENES = ['Más recientes', 'Más antiguas'];

const COLORES = {
  primario: '#0565A9',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
};

const PREFERENCIAS_VACIAS = {
  notifCambioEstado: true,
  notifComentarios: true,
  filtroDefecto: 'Todos',
  ordenDefecto: 'Más recientes',
  temaOscuro: false,
};

export default function OpcionesScreen({ idUsuario }) {
  const [prefs, setPrefs] = useState({ ...PREFERENCIAS_VACIAS });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await leerPreferencias(idUsuario);
      setPrefs({ ...PREFERENCIAS_VACIAS, ...datos });
    } catch {
      setError('No se pudieron cargar las preferencias.');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const actualizar = (campo, valor) => {
    setPrefs((prev) => ({ ...prev, [campo]: valor }));
    setMensaje(null);
  };

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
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
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={estilos.contenido}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={estilos.tituloSeccion}>Notificaciones</Text>
      <View style={estilos.tarjeta}>
        <View style={estilos.filaOpcion}>
          <Text style={estilos.textoOpcion}>Cambio de estado</Text>
          <Switch
            value={prefs.notifCambioEstado}
            onValueChange={(v) => actualizar('notifCambioEstado', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.filaOpcion}>
          <Text style={estilos.textoOpcion}>Nuevos comentarios</Text>
          <Switch
            value={prefs.notifComentarios}
            onValueChange={(v) => actualizar('notifComentarios', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

      <Text style={estilos.tituloSeccion}>Filtro por defecto</Text>
      <View style={estilos.contenedorChips}>
        {FILTROS.map((f) => {
          const activo = prefs.filtroDefecto === f;
          return (
            <Pressable
              key={f}
              style={[estilos.chip, activo && estilos.chipActivo]}
              onPress={() => actualizar('filtroDefecto', f)}
            >
              <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>
                {f}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={estilos.tituloSeccion}>Orden por defecto</Text>
      <View style={estilos.contenedorChips}>
        {ORDENES.map((o) => {
          const activo = prefs.ordenDefecto === o;
          return (
            <Pressable
              key={o}
              style={[estilos.chip, activo && estilos.chipActivo]}
              onPress={() => actualizar('ordenDefecto', o)}
            >
              <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>
                {o}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={estilos.tituloSeccion}>Tema</Text>
      <View style={estilos.tarjeta}>
        <View style={estilos.filaOpcion}>
          <View style={estilos.columnaTema}>
            <Text style={estilos.textoOpcion}>Tema oscuro</Text>
            <Text style={estilos.textoSubtitulo}>Solo visual en esta etapa.</Text>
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
  contenedorChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario,
  },
  textoChip: {
    color: COLORES.gris,
    fontSize: 13,
  },
  textoChipActivo: {
    color: COLORES.blanco,
    fontWeight: '600',
  },
  textoError: {
    marginTop: 16,
    color: COLORES.rojo,
    fontSize: 13,
  },
  textoExito: {
    marginTop: 16,
    color: COLORES.verde,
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