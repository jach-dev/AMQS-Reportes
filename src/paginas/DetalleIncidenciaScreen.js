import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { obtenerIncidencia } from '../services/incidencias';
import { crearComentario, eliminarComentario, listarComentarios } from '../services/comentarios';
import { esAdmin } from '../services/roles';
import { formatearFechaHora, formatearTiempoRelativo } from '../utils/fechas';
import GrabadorAudio from '../componentes/GrabadorAudio';
import VisorFoto from '../componentes/VisorFoto';
import { useNotificaciones } from '../contexto/NotificacionesContext';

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
  avatar: '#034B7D',
};

const ESTADO_PILL = {
  Pendiente: { fondo: '#CBA81C', texto: '#1F2937' },
  'En Proceso': { fondo: '#FFFFFF', texto: '#0565A9' },
  Resuelta: { fondo: '#298843', texto: '#FFFFFF' },
};

const PRIORIDAD_PILL = {
  Baja: { fondo: '#298843', texto: '#FFFFFF' },
  Media: { fondo: '#CBA81C', texto: '#1F2937' },
  Alta: { fondo: '#C62923', texto: '#FFFFFF' },
};

const PRIORIDAD_POR_DEFECTO = { fondo: '#64748B', texto: '#FFFFFF' };

const COMENTARIOS_POR_PAGINA = 10;

function inicialesDe(nombre) {
  const partes = String(nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (
    partes
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join('') || 'U'
  );
}

export default function DetalleIncidenciaScreen({ navigation, route, usuario }) {
  const idIncidencia = route?.params?.idIncidencia;
  const [incidencia, setIncidencia] = useState(null);
  const [comentarios, setComentarios] = useState([]);
  const [textoComentario, setTextoComentario] = useState('');
  const [enviandoComentario, setEnviandoComentario] = useState(false);
  const [cargandoComentarios, setCargandoComentarios] = useState(false);
  const [comentariosVisibles, setComentariosVisibles] = useState(COMENTARIOS_POR_PAGINA);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const admin = esAdmin(usuario?.rol);
  const { refrescar } = useNotificaciones();

  const cargar = useCallback(async () => {
    if (!idIncidencia) return;
    try {
      const datos = await obtenerIncidencia(idIncidencia);
      setIncidencia(datos);
    } catch (error) {
      if (__DEV__) console.error('Error al obtener incidencia:', error);
    }
  }, [idIncidencia]);

  const cargarComentarios = useCallback(async () => {
    if (!idIncidencia) return;
    setCargandoComentarios(true);
    try {
      const filas = await listarComentarios(idIncidencia);
      setComentarios(filas);
    } catch (error) {
      if (__DEV__) console.error('Error al obtener comentarios:', error);
    } finally {
      setCargandoComentarios(false);
    }
  }, [idIncidencia]);

  useFocusEffect(
    useCallback(() => {
      cargar();
      cargarComentarios();
    }, [cargar, cargarComentarios]),
  );

  const enviarComentario = async () => {
    const texto = textoComentario.trim();
    if (!texto || enviandoComentario || !usuario?.id || !idIncidencia) return;

    setEnviandoComentario(true);
    try {
      await crearComentario({
        idIncidencia,
        idUsuario: usuario.id,
        contenido: texto,
      });
      setTextoComentario('');
      setComentariosVisibles(COMENTARIOS_POR_PAGINA);
      await cargarComentarios();
      await refrescar();
    } catch (error) {
      if (error.message === 'COMENTARIO_LARGO') {
        Alert.alert('Comentario demasiado largo', 'El comentario no puede superar los 500 caracteres.');
      } else {
        Alert.alert('Error', 'No se pudo publicar el comentario.');
      }
    } finally {
      setEnviandoComentario(false);
    }
  };

  const confirmarEliminarComentario = (comentario) => {
    Alert.alert('Eliminar comentario', '¿Deseas eliminar este comentario?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await eliminarComentario({
              idComentario: comentario.id,
              idUsuario: usuario?.id,
              rolActor: usuario?.rol,
            });
            await cargarComentarios();
          } catch (error) {
            if (error.message === 'SIN_PERMISO') {
              Alert.alert('Sin permiso', 'No puedes eliminar este comentario.');
            } else {
              Alert.alert('Error', 'No se pudo eliminar el comentario.');
            }
          }
        },
      },
    ]);
  };

  if (!incidencia) {
    return (
      <View style={estilos.cargandoPantalla}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  const fecha = formatearFechaHora(incidencia.fecha_creacion);
  const estadoPill = ESTADO_PILL[incidencia.estado] || ESTADO_PILL.Pendiente;
  const prioridadPill = PRIORIDAD_PILL[incidencia.prioridad] || PRIORIDAD_POR_DEFECTO;
  const prioridadTexto = incidencia.prioridad || null;

  const tieneUbicacion = incidencia.lat !== null && incidencia.lat !== undefined
    && incidencia.lng !== null && incidencia.lng !== undefined
    && Number.isFinite(Number(incidencia.lat))
    && Number.isFinite(Number(incidencia.lng));

  const comentariosMostrados = comentarios.slice(0, comentariosVisibles);
  const hayMasComentarios = comentarios.length > comentariosVisibles;
  const puedeMostrarMenos = comentariosVisibles > COMENTARIOS_POR_PAGINA;

  const puedeEliminar = (comentario) => (
    admin || comentario.id_usuario === usuario?.id
  );

  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={estilos.pantalla}
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.filaEncabezado}>
          <Text style={estilos.titulo}>{incidencia.titulo}</Text>

          {admin ? (
            <Pressable
              style={estilos.botonEstadoCircular}
              onPress={() => navigation.navigate('CambiarEstado', {
                idIncidencia: incidencia.id,
                incidencia,
              })}
              accessibilityRole="button"
              accessibilityLabel="Cambiar estado"
            >
              <Ionicons name="sync-outline" size={22} color={COLORES.blanco} />
            </Pressable>
          ) : null}
        </View>

        <View style={estilos.pills}>
          <View style={[estilos.pill, { backgroundColor: estadoPill.fondo }]}>
            <Text style={[estilos.pillTexto, { color: estadoPill.texto }]}>
              {incidencia.estado}
            </Text>
          </View>

          <View style={[estilos.pill, { backgroundColor: COLORES.avatar }]}>
            <Text style={[estilos.pillTexto, { color: COLORES.blanco }]}>
              {incidencia.categoria}
            </Text>
          </View>

          {prioridadTexto ? (
            <View style={[estilos.pill, { backgroundColor: prioridadPill.fondo }]}>
              <Text style={[estilos.pillTexto, { color: prioridadPill.texto }]}>
                {prioridadTexto}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={estilos.tarjeta}>
          <Text style={estilos.etiquetaSeccion}>Descripción</Text>
          <Text style={estilos.textoDescripcion}>{incidencia.descripcion}</Text>
        </View>

        {incidencia.fotos && incidencia.fotos.length > 0 ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.etiquetaSeccion}>Evidencia fotográfica</Text>
            <View style={estilos.fotos}>
              {incidencia.fotos.map((foto) => (
                <Pressable
                  key={foto.id}
                  style={estilos.fotoContenedor}
                  onPress={() => setFotoAmpliada(foto)}
                  accessibilityRole="button"
                  accessibilityLabel="Ver foto en pantalla completa"
                >
                  <Image
                    source={{ uri: foto.uri_foto }}
                    style={estilos.foto}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {incidencia.audio_uri ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.etiquetaSeccion}>Nota de voz</Text>
            <GrabadorAudio
              uri={incidencia.audio_uri}
              editable={false}
              style={estilos.audioDentroTarjeta}
            />
          </View>
        ) : null}

        <View style={estilos.tarjeta}>
          <Text style={estilos.etiquetaSeccion}>Reportante</Text>
          <Text style={estilos.textoValor}>
            {incidencia.reportante_nombre || incidencia.reportante_usuario}
          </Text>
        </View>

        <View style={estilos.tarjeta}>
          <Text style={estilos.etiquetaSeccion}>Fecha de reporte</Text>
          <Text style={estilos.textoValor}>{fecha}</Text>
        </View>

        {tieneUbicacion ? (
          <Pressable
            style={estilos.botonMapa}
            onPress={() => navigation.navigate('Ubicacion', {
              lat: incidencia.lat,
              lng: incidencia.lng,
              titulo: incidencia.titulo,
            })}
          >
            <Ionicons name="map-outline" size={18} color={COLORES.primario} />
            <Text style={estilos.textoMapa}>Ver ubicación en mapa</Text>
          </Pressable>
        ) : (
          <View style={estilos.ubicacionNoDisponible}>
            <Text style={estilos.textoUbicacionNoDisponible}>
              Esta incidencia no tiene una ubicación guardada.
            </Text>
          </View>
        )}

        <View style={estilos.tarjetaComentarios}>
          <Text style={estilos.tituloComentarios}>
            Comentarios ({comentarios.length})
          </Text>

          <View style={estilos.filaComentarioNuevo}>
            <View style={estilos.avatar}>
              <Text style={estilos.avatarTexto}>
                {inicialesDe(usuario?.nombreCompleto || usuario?.usuario)}
              </Text>
            </View>

            <TextInput
              style={estilos.entradaComentario}
              placeholder="Agrega un comentario..."
              placeholderTextColor={COLORES.gris}
              value={textoComentario}
              onChangeText={setTextoComentario}
              maxLength={500}
              multiline
              textAlignVertical="top"
            />

            <Pressable
              style={[
                estilos.botonEnviar,
                (!textoComentario.trim() || enviandoComentario) && estilos.botonEnviarDeshabilitado,
              ]}
              onPress={enviarComentario}
              disabled={!textoComentario.trim() || enviandoComentario}
              accessibilityRole="button"
              accessibilityLabel="Publicar comentario"
            >
              {enviandoComentario ? (
                <ActivityIndicator size="small" color={COLORES.primario} />
              ) : (
                <Ionicons name="send" size={18} color={COLORES.primario} />
              )}
            </Pressable>
          </View>

          {cargandoComentarios && comentarios.length === 0 ? (
            <ActivityIndicator style={estilos.cargandoComentarios} color={COLORES.blanco} />
          ) : comentarios.length === 0 ? (
            <View style={estilos.vacioComentarios}>
              <Ionicons name="chatbubble-outline" size={28} color={COLORES.gris} />
              <Text style={estilos.vacioTexto}>
                Aún no hay comentarios. Sé el primero en comentar.
              </Text>
            </View>
          ) : (
            <>
              {comentariosMostrados.map((comentario) => (
                <View key={comentario.id} style={estilos.comentario}>
                  <View style={estilos.avatar}>
                    <Text style={estilos.avatarTexto}>
                      {inicialesDe(comentario.autor_nombre || comentario.autor_usuario)}
                    </Text>
                  </View>

                  <View style={estilos.comentarioContenido}>
                    <View style={estilos.comentarioCabecera}>
                      <Text style={estilos.comentarioAutor} numberOfLines={1}>
                        {comentario.autor_nombre || comentario.autor_usuario}
                      </Text>
                      <Text style={estilos.comentarioFecha}>
                        {formatearTiempoRelativo(comentario.fecha_creacion)}
                      </Text>

                      {puedeEliminar(comentario) ? (
                        <Pressable
                          style={estilos.botonEliminarComentario}
                          onPress={() => confirmarEliminarComentario(comentario)}
                          accessibilityRole="button"
                          accessibilityLabel="Eliminar comentario"
                        >
                          <Ionicons name="trash-outline" size={16} color={COLORES.rojo} />
                        </Pressable>
                      ) : null}
                    </View>

                    <Text style={estilos.comentarioTexto}>{comentario.contenido}</Text>
                  </View>
                </View>
              ))}

              {hayMasComentarios ? (
                <Pressable
                  style={estilos.botonVerMas}
                  onPress={() => setComentariosVisibles((valor) => valor + COMENTARIOS_POR_PAGINA)}
                >
                  <Text style={estilos.textoVerMas}>
                    Ver más comentarios ({comentarios.length - comentariosVisibles})
                  </Text>
                </Pressable>
              ) : null}

              {puedeMostrarMenos ? (
                <Pressable
                  style={estilos.botonVerMas}
                  onPress={() => setComentariosVisibles(COMENTARIOS_POR_PAGINA)}
                >
                  <Text style={estilos.textoVerMas}>Mostrar menos</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <VisorFoto
        visible={!!fotoAmpliada}
        uri={fotoAmpliada?.uri_foto}
        caption={fotoAmpliada ? formatearFechaHora(fotoAmpliada.fecha_creacion) : ''}
        onClose={() => setFotoAmpliada(null)}
      />
    </KeyboardAvoidingView>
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
  cargandoPantalla: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.fondo,
  },
  filaEncabezado: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titulo: {
    flex: 1,
    color: COLORES.blanco,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  botonEstadoCircular: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  pills: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillTexto: {
    fontSize: 11,
    fontWeight: '700',
  },
  tarjeta: {
    marginTop: 14,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  etiquetaSeccion: {
    color: COLORES.gris,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 6,
  },
  textoDescripcion: {
    color: COLORES.oscuro,
    fontSize: 15,
    lineHeight: 22,
  },
  textoValor: {
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  fotos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  fotoContenedor: {
    width: 96,
    height: 96,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: COLORES.borde,
  },
  foto: {
    width: '100%',
    height: '100%',
  },
  audioDentroTarjeta: {
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
  },
  botonMapa: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    paddingVertical: 14,
  },
  textoMapa: {
    color: COLORES.primario,
    fontSize: 15,
    fontWeight: '600',
  },
  ubicacionNoDisponible: {
    marginTop: 14,
    padding: 14,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  textoUbicacionNoDisponible: {
    color: COLORES.gris,
    fontSize: 14,
  },
  tarjetaComentarios: {
    marginTop: 22,
  },
  tituloComentarios: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  filaComentarioNuevo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 16,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.avatar,
  },
  avatarTexto: {
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '700',
  },
  entradaComentario: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: COLORES.entrada,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORES.oscuro,
    fontSize: 14,
  },
  botonEnviar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  botonEnviarDeshabilitado: {
    opacity: 0.45,
  },
  cargandoComentarios: {
    marginVertical: 18,
  },
  vacioComentarios: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 18,
  },
  vacioTexto: {
    color: COLORES.gris,
    fontSize: 14,
    textAlign: 'center',
  },
  comentario: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORES.entrada,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 12,
    marginBottom: 10,
  },
  comentarioContenido: {
    flex: 1,
  },
  comentarioCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  comentarioAutor: {
    flexShrink: 1,
    color: COLORES.oscuro,
    fontSize: 13,
    fontWeight: '700',
  },
  comentarioFecha: {
    flex: 1,
    color: COLORES.gris,
    fontSize: 11,
  },
  botonEliminarComentario: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECEC',
  },
  comentarioTexto: {
    color: COLORES.oscuro,
    fontSize: 14,
    lineHeight: 20,
  },
  botonVerMas: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  textoVerMas: {
    color: COLORES.secundario,
    fontSize: 14,
    fontWeight: '700',
  },
});
