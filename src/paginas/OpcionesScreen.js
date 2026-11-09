import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { guardarPreferencias, leerPreferencias } from '../services/preferencias';
import {
  asegurarPermisoNotificaciones,
  consultarPermisoNotificaciones,
  prepararCanalNotificaciones,
} from '../services/notificaciones';

// [Usuario / Perfil] Estilos - Colores de las tarjetas y el feedback de preferencias.
const COLORES = {
  primario: '#0565A9',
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
  notifLocales: true,
  temaOscuro: false,
};

export default function OpcionesScreen({ idUsuario }) {
  // [Usuario / Perfil] Estado - Conserva las opciones, el permiso real del sistema y los errores.
  const [prefs, setPrefs] = useState({ ...PREFERENCIAS_VACIAS });
  const [cargando, setCargando] = useState(true);
  const [permisoConcedido, setPermisoConcedido] = useState(false);
  const [error, setError] = useState(null);

  // [Usuario / Perfil] Función 1 - Vuelve a leer el permiso sin abrir diálogos.
  const cargarPermiso = useCallback(async () => {
    const estado = await consultarPermisoNotificaciones();
    setPermisoConcedido(estado.granted);
  }, []);

  // [Usuario / Perfil] Función 2 - Carga las preferencias guardadas y el permiso actual.
  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      // [Usuario / Perfil] Async/Await - Espera la lectura local antes de actualizar los controles.
      const [datos, permiso] = await Promise.all([
        leerPreferencias(idUsuario),
        consultarPermisoNotificaciones(),
      ]);
      setPrefs({ ...PREFERENCIAS_VACIAS, ...datos });
      setPermisoConcedido(permiso.granted);
    } catch {
      setError('No se pudieron cargar las preferencias.');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // [Usuario / Perfil] useFocusEffect - Recarga preferencias y permiso al volver a abrir la pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Notificaciones] useEffect - Revalida el permiso al regresar de los ajustes del sistema.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') cargarPermiso();
    });

    return () => suscripcion.remove();
  }, [cargarPermiso]);

  // [Usuario / Perfil] Función 3 - Guarda un cambio al instante y revierte si falla.
  const guardarCambio = async (campo, valor) => {
    const anterior = prefs[campo];
    setPrefs((prev) => ({ ...prev, [campo]: valor }));
    setError(null);

    try {
      await guardarPreferencias(idUsuario, { [campo]: valor });
    } catch {
      setPrefs((prev) => ({ ...prev, [campo]: anterior }));
      setError('No se pudo guardar el cambio.');
    }
  };

  // [Notificaciones] Función 4 - Pide permiso (o abre ajustes) y activa los avisos del dispositivo.
  const activarNotificaciones = async () => {
    setError(null);
    try {
      await prepararCanalNotificaciones();
      const concedido = await asegurarPermisoNotificaciones();
      setPermisoConcedido(concedido);
      if (!concedido) return;

      setPrefs((prev) => ({ ...prev, notifLocales: true }));
      await guardarPreferencias(idUsuario, { notifLocales: true });
    } catch {
      setError('No se pudieron activar las notificaciones.');
    }
  };

  // [Notificaciones] Función 5 - Controla el interruptor maestro con guardado inmediato.
  const cambiarNotificaciones = (valor) => {
    if (valor) {
      activarNotificaciones();
    } else {
      guardarCambio('notifLocales', false);
    }
  };

  if (cargando) {
    return (
      <View style={[estilos.centro, estilos.pantalla]}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  const notificacionesActivas = permisoConcedido && prefs.notifLocales;

  const textoEstadoNotificaciones = !permisoConcedido
    ? 'Permiso del sistema desactivado. Actívalo para recibir avisos en este dispositivo.'
    : prefs.notifLocales
      ? 'Los avisos se mostrarán en este dispositivo.'
      : 'Avisos silenciados en este dispositivo.';

  // [Usuario / Perfil] Vista - Las opciones se guardan al instante al cambiar cada interruptor.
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
            <Text style={estilos.textoOpcion}>Activar notificaciones</Text>
            <Text style={estilos.textoSubtitulo}>{textoEstadoNotificaciones}</Text>
          </View>
          <Switch
            value={notificacionesActivas}
            onValueChange={cambiarNotificaciones}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.filaOpcion}>
          <View style={estilos.columnaTema}>
            <Text style={estilos.textoOpcion}>Cambio de estado</Text>
            <Text style={estilos.textoSubtitulo}>
              Recibe un aviso cuando cambie el estado de una incidencia que reportaste.
            </Text>
          </View>
          <Switch
            value={prefs.notifCambioEstado}
            onValueChange={(v) => guardarCambio('notifCambioEstado', v)}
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
            onValueChange={(v) => guardarCambio('notifComentarios', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

      <Text style={estilos.textoAyuda}>
        Para probar las notificaciones, comenta o cambia el estado de una incidencia. El aviso
        aparecerá en la campana y, si el permiso está activo, también en el sistema.
      </Text>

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
            onValueChange={(v) => guardarCambio('temaOscuro', v)}
            trackColor={{ false: COLORES.borde, true: COLORES.primario }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

      {error ? <Text style={estilos.textoError}>{error}</Text> : null}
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
  textoAyuda: {
    marginTop: 10,
    color: '#DCEAF5',
    fontSize: 12,
    textAlign: 'center',
  },
});
