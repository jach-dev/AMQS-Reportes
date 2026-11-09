import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { listarNotificaciones, marcarNotificacionLeida } from '../services/notificaciones';
import { useNotificaciones } from '../contexto/NotificacionesContext';
import { formatearTiempoRelativo } from '../utils/fechas';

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

// [Notificaciones] Vista - Centro de avisos guardados para la cuenta actual.
export default function NotificacionesScreen({ navigation, idUsuario }) {
  const [avisos, setAvisos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const { refrescar, marcarTodas } = useNotificaciones();

  // [Notificaciones] Función 1 - Carga los avisos del usuario desde SQLite.
  const cargar = useCallback(async () => {
    if (!idUsuario) {
      setAvisos([]);
      setCargando(false);
      return;
    }

    setCargando(true);
    try {
      setAvisos(await listarNotificaciones(idUsuario));
    } catch (error) {
      if (__DEV__) console.error('Error al listar notificaciones:', error);
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // [Notificaciones] useFocusEffect - Recarga los avisos cada vez que se abre la pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Notificaciones] Función 2 - Marca el aviso como leído y abre la incidencia relacionada.
  const abrirAviso = async (aviso) => {
    if (!aviso.leida) {
      try {
        await marcarNotificacionLeida(aviso.id);
        setAvisos((prev) =>
          prev.map((item) => (item.id === aviso.id ? { ...item, leida: 1 } : item)),
        );
        await refrescar();
      } catch (error) {
        if (__DEV__) console.error('Error al marcar la notificación:', error);
      }
    }

    if (aviso.incidencia_id) {
      navigation.navigate('DetalleIncidencia', { idIncidencia: aviso.incidencia_id });
    }
  };

  // [Notificaciones] Función 3 - Marca todos los avisos como leídos.
  const marcarTodo = async () => {
    await marcarTodas();
    setAvisos((prev) => prev.map((item) => ({ ...item, leida: 1 })));
  };

  const haySinLeer = avisos.some((aviso) => !aviso.leida);

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={avisos}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={estilos.contenido}
        ListHeaderComponent={
          haySinLeer ? (
            <Pressable style={estilos.botonMarcarTodo} onPress={marcarTodo}>
              <Ionicons name="checkmark-done" size={18} color={COLORES.primario} />
              <Text style={estilos.textoMarcarTodo}>Marcar todas como leídas</Text>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          <View style={estilos.vacio}>
            <Ionicons name="notifications-off-outline" size={40} color={COLORES.gris} />
            <Text style={estilos.tituloVacio}>No tienes avisos por ahora</Text>
            <Text style={estilos.textoVacio}>
              Aquí aparecerán los cambios de estado y los comentarios de tus incidencias.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const sinLeer = !item.leida;
          const esLocal = item.origen === 'local';
          const icono = item.tipo === 'comentario' ? 'chatbubble-outline' : 'sync-outline';

          return (
            <Pressable
              style={[estilos.tarjeta, sinLeer && estilos.tarjetaSinLeer]}
              onPress={() => abrirAviso(item)}
              accessibilityRole="button"
              accessibilityLabel={item.titulo}
            >
              <View style={[estilos.icono, sinLeer && estilos.iconoSinLeer]}>
                <Ionicons name={icono} size={20} color={COLORES.primario} />
              </View>

              <View style={estilos.cuerpo}>
                <View style={estilos.filaTitulo}>
                  <Text style={[estilos.titulo, sinLeer && estilos.tituloSinLeer]}>
                    {item.titulo}
                  </Text>
                  {sinLeer ? <View style={estilos.punto} /> : null}
                </View>

                <Text style={estilos.mensaje}>{item.mensaje}</Text>

                <View style={estilos.filaPie}>
                  <Text style={estilos.fecha}>{formatearTiempoRelativo(item.fecha_creacion)}</Text>
                  {esLocal ? (
                    <View style={estilos.etiquetaLocal}>
                      <Text style={estilos.textoEtiquetaLocal}>Local</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.fondo,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  botonMarcarTodo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORES.entrada,
  },
  textoMarcarTodo: {
    color: COLORES.primario,
    fontSize: 14,
    fontWeight: '600',
  },
  tarjeta: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.entrada,
  },
  tarjetaSinLeer: {
    borderColor: COLORES.primario,
    backgroundColor: '#EAF4FB',
  },
  icono: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDF2F7',
  },
  iconoSinLeer: {
    backgroundColor: '#D6EAF8',
  },
  cuerpo: {
    flex: 1,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titulo: {
    flex: 1,
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  tituloSinLeer: {
    fontWeight: '700',
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORES.rojo,
  },
  mensaje: {
    marginTop: 4,
    color: COLORES.gris,
    fontSize: 13,
    lineHeight: 19,
  },
  filaPie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  fecha: {
    color: COLORES.gris,
    fontSize: 11,
  },
  etiquetaLocal: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#FFF3C4',
  },
  textoEtiquetaLocal: {
    color: '#7A5B00',
    fontSize: 10,
    fontWeight: '700',
  },
  vacio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 60,
  },
  tituloVacio: {
    marginTop: 12,
    color: COLORES.blanco,
    fontSize: 17,
    fontWeight: '700',
  },
  textoVacio: {
    marginTop: 6,
    color: '#DCEAF5',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
