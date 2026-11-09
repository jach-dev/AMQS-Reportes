import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';

import { actualizarPerfil, guardarFotoPerfil, obtenerPerfil } from '../services/perfil';
import { avisarPermisoDenegado } from '../utils/permisos';

// [Usuario / Perfil] Estilos - Colores de los campos, avatar y mensajes de edición.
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

// [Usuario / Perfil] Función 1 - Forma las iniciales de respaldo del avatar.
function inicialesDe(nombre) {
  const limpias = (nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return limpias
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function EditarPerfilScreen({
  navigation,
  idUsuario,
  onSesionActualizada,
  onPerfilActualizado,
}) {
  // [Usuario / Perfil] Estado - Conserva los datos editables, la foto y los estados de carga/feedback.
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState(null);

  const [permisoCamara, solicitarPermisoCamara, obtenerPermisoCamara] = useCameraPermissions();
  const [camaraAbierta, setCamaraAbierta] = useState(false);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [facing, setFacing] = useState('front');
  const [fotoPendiente, setFotoPendiente] = useState(null);
  const [origenFotoPendiente, setOrigenFotoPendiente] = useState(null);
  const refCamara = useRef(null);
  const temporalesRef = useRef(new Set());
  const insets = useSafeAreaInsets();

  // [Usuario / Perfil] Función - Elimina una captura temporal de la cámara que no se guardó.
  const liberarTemporal = useCallback((uri) => {
    if (!uri || !temporalesRef.current.has(uri)) return;
    try {
      const archivo = new File(uri);
      if (archivo.exists) {
        archivo.delete();
      }
    } catch (error) {
      if (__DEV__) console.warn('No se pudo eliminar la foto temporal:', error);
    }
    temporalesRef.current.delete(uri);
  }, []);

  // [Usuario / Perfil] useEffect - Limpia las capturas temporales que no llegaron a guardarse.
  useEffect(
    () => () => {
      for (const uri of temporalesRef.current) {
        try {
          const archivo = new File(uri);
          if (archivo.exists) {
            archivo.delete();
          }
        } catch {}
      }
      temporalesRef.current.clear();
    },
    [],
  );

  // [Usuario / Perfil] Función 2 - Lee desde SQLite los datos que se mostrarán en el formulario.
  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      // [Usuario / Perfil] Async/Await - Espera la lectura antes de llenar los campos de edición.
      const datos = await obtenerPerfil(idUsuario);
      if (!datos) {
        setError('noEncontrado');
      } else {
        setPerfil(datos);
        setNombreCompleto(datos.nombreCompleto ?? '');
        setCorreo(datos.correo ?? '');
        setTelefono(datos.telefono ?? '');
        setFotoPerfil(datos.fotoPerfil ?? null);
      }
    } catch (error) {
      if (__DEV__) console.error('Error al cargar el perfil desde SQLite:', error);
      setError('errorCarga');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // [Usuario / Perfil] useFocusEffect - Vuelve a cargar el perfil cada vez que la pantalla recibe el foco.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Usuario / Perfil] useEffect - Oculta el header durante la cámara y la vista previa de la foto.
  useEffect(() => {
    navigation.setOptions({ headerShown: !(camaraAbierta || fotoPendiente) });
    return () => {
      navigation.setOptions({ headerShown: true });
    };
  }, [camaraAbierta, fotoPendiente, navigation]);

  // [Usuario / Perfil] useEffect - Al volver de los ajustes del sistema, refresca el permiso de cámara.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        obtenerPermisoCamara();
      }
    });
    return () => suscripcion.remove();
  }, [obtenerPermisoCamara]);

  // [Usuario / Perfil] Función 3 - Abre la galería y deja la imagen en vista previa (sin guardarla aún).
  const elegirDeGaleria = async () => {
    setError(null);
    setMensaje(null);
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });
      if (!resultado.canceled && resultado.assets?.length) {
        setFotoPendiente(resultado.assets[0].uri);
        setOrigenFotoPendiente('galeria');
      }
    } catch {
      Alert.alert('Galería no disponible', 'No se pudo abrir la galería. Inténtalo de nuevo.');
    }
  };

  // [Usuario / Perfil] Función 4 - Solicita permiso si hace falta y muestra la cámara.
  const abrirCamara = async () => {
    setError(null);
    setMensaje(null);
    try {
      // [Usuario / Perfil] Permisos - Pide autorización del dispositivo antes de activar la cámara.
      let permiso = permisoCamara;
      if (!permiso?.granted) {
        permiso = await solicitarPermisoCamara();
      }
      if (!permiso?.granted) {
        avisarPermisoDenegado('usar la cámara', permiso?.canAskAgain);
        return;
      }
      setCamaraAbierta(true);
    } catch {
      setError('No se pudo verificar el permiso de la cámara.');
    }
  };

  // [Usuario / Perfil] Función 5 - Captura una foto y la muestra en vista previa (sin guardarla aún).
  const tomarFoto = async () => {
    if (!refCamara.current) return;
    setGuardandoFoto(true);
    try {
      const foto = await refCamara.current.takePictureAsync({ quality: 0.7 });
      setCamaraAbierta(false);
      if (foto?.uri) {
        temporalesRef.current.add(foto.uri);
        setFotoPendiente(foto.uri);
        setOrigenFotoPendiente('camara');
      } else {
        setError('No se pudo obtener la foto.');
      }
    } catch {
      setCamaraAbierta(false);
      setError('No se pudo tomar la foto.');
    } finally {
      setGuardandoFoto(false);
    }
  };

  // [Usuario / Perfil] Función 6 - Descarta la vista previa actual y vuelve al formulario.
  const descartarFotoPendiente = useCallback(() => {
    if (fotoPendiente && origenFotoPendiente === 'camara') {
      liberarTemporal(fotoPendiente);
    }
    setFotoPendiente(null);
    setOrigenFotoPendiente(null);
  }, [fotoPendiente, origenFotoPendiente, liberarTemporal]);

  // [Usuario / Perfil] Función 7 - Acepta la foto de la vista previa y la aplica al formulario.
  const aceptarFotoPendiente = () => {
    if (!fotoPendiente) return;
    setFotoPerfil(fotoPendiente);
    setFotoPendiente(null);
    setOrigenFotoPendiente(null);
    setError(null);
    setMensaje(null);
  };

  // [Usuario / Perfil] Función 8 - Rechaza la foto y reabre cámara o galería según su origen.
  const volverATomar = () => {
    const origen = origenFotoPendiente;
    descartarFotoPendiente();
    setError(null);
    setMensaje(null);
    if (origen === 'galeria') {
      elegirDeGaleria();
    } else {
      setCamaraAbierta(true);
    }
  };

  // [Usuario / Perfil] useEffect - El botón atrás cierra la cámara o la vista previa antes de salir.
  useEffect(() => {
    if (!camaraAbierta && !fotoPendiente) return undefined;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (fotoPendiente) {
        descartarFotoPendiente();
      } else {
        setCamaraAbierta(false);
      }
      return true;
    });
    return () => suscripcion.remove();
  }, [camaraAbierta, fotoPendiente, descartarFotoPendiente]);

  // [Usuario / Perfil] Función 9 - Valida y guarda los datos y la foto del perfil en SQLite.
  const guardar = async () => {
    // [Usuario / Perfil] Validación - Exige nombre y correo con formato antes de enviar los cambios.
    if (!nombreCompleto.trim()) {
      setError('Ingresa el nombre completo.');
      return;
    }
    const correoLimpio = correo.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setError('Ingresa un correo válido.');
      return;
    }
    setGuardando(true);
    setError(null);
    setMensaje(null);

    const cambios = {
      nombreCompleto: nombreCompleto.trim(),
      correo: correoLimpio,
      telefono: telefono.trim() || null,
    };
    // La foto solo se persiste si el borrador difiere de la última foto guardada.
    const fotoCambio = !!fotoPerfil && fotoPerfil !== perfil?.fotoPerfil;
    let fotoGuardada = null;
    let errorFoto = null;
    let mensajeFinal = 'Cambios guardados correctamente.';

    try {
      // [Usuario / Perfil] Async/Await - Primero los datos: si el correo está duplicado, no se guarda la foto.
      await actualizarPerfil(idUsuario, cambios);
      setPerfil((actual) => ({ ...actual, ...cambios }));

      if (fotoCambio) {
        try {
          // [Usuario / Perfil] Async/Await - Copia la foto y registra su ruta definitiva en SQLite.
          const resultado = await guardarFotoPerfil(idUsuario, fotoPerfil);
          fotoGuardada = resultado.uri;
          setFotoPerfil(resultado.uri);
          setPerfil((actual) => ({ ...actual, fotoPerfil: resultado.uri }));
          liberarTemporal(fotoPerfil);
        } catch (e) {
          const msg = e?.message ?? '';
          errorFoto = msg === 'FOTO_ORIGEN_INVALIDO'
            ? 'Los datos se guardaron, pero no se pudo leer la imagen seleccionada.'
            : 'Los datos se guardaron, pero no se pudo guardar la foto.';
        }
      }

      if (onSesionActualizada) {
        try {
          // [Gestión de sesión] [Usuario / Perfil] Async/Await - Sincroniza datos y foto con la sesión local.
          await onSesionActualizada({
            ...cambios,
            ...(fotoGuardada ? { fotoPerfil: fotoGuardada } : {}),
          });
        } catch {
          mensajeFinal = 'Cambios guardados; no se pudo actualizar la sesión.';
        }
      }
      if (onPerfilActualizado) onPerfilActualizado();

      if (errorFoto) {
        setError(errorFoto);
      } else {
        setMensaje(mensajeFinal);
      }
    } catch (e) {
      if (e?.message === 'USUARIO_NO_ENCONTRADO') {
        setError('noEncontrado');
      } else if (e?.message === 'CORREO_DUPLICADO') {
        setError('Este correo ya está registrado en otra cuenta.');
      } else {
        setError('No se pudieron guardar los cambios.');
      }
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

  if (error === 'errorCarga') {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>No se pudo cargar el perfil.</Text>
        <Pressable style={estilos.botonReintentar} onPress={cargar}>
          <Text style={estilos.textoReintentar}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  if (error === 'noEncontrado') {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>El usuario no existe.</Text>
      </View>
    );
  }

  if (!perfil) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>No se pudo cargar el perfil.</Text>
        <Pressable style={estilos.botonReintentar} onPress={cargar}>
          <Text style={estilos.textoReintentar}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  const iniciales = inicialesDe(nombreCompleto || perfil.usuario);

  if (fotoPendiente) {
    return (
      <View style={estilos.previaContenedor}>
        <Image
          source={{ uri: fotoPendiente }}
          style={estilos.previaImagen}
          resizeMode="contain"
        />
        <View
          pointerEvents="box-none"
          style={[estilos.camaraBarraSuperior, { top: insets.top + 16, left: 20, right: 20 }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar vista previa"
            style={estilos.botonCamaraCircular}
            onPress={descartarFotoPendiente}
          >
            <Ionicons name="close" size={28} color={COLORES.blanco} />
          </Pressable>
        </View>
        <View style={[estilos.previaAcciones, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Usar esta foto"
            style={estilos.botonUsarFoto}
            onPress={aceptarFotoPendiente}
          >
            <Ionicons name="checkmark" size={22} color={COLORES.blanco} />
            <Text style={estilos.textoUsarFoto}>Usar foto</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={origenFotoPendiente === 'galeria' ? 'Elegir otra foto' : 'Volver a tomar la foto'}
            style={estilos.botonRechazarFoto}
            onPress={volverATomar}
          >
            <Ionicons
              name={origenFotoPendiente === 'galeria' ? 'images-outline' : 'camera-outline'}
              size={20}
              color={COLORES.blanco}
            />
            <Text style={estilos.textoRechazarFoto}>
              {origenFotoPendiente === 'galeria' ? 'Elegir otra' : 'Volver a tomar'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (camaraAbierta) {
    return (
      <View style={estilos.camaraContenedor}>
        <CameraView ref={refCamara} style={estilos.camaraVista} facing={facing} />
        <View
          pointerEvents="box-none"
          style={[estilos.camaraBarraSuperior, { top: insets.top + 16, left: 20, right: 20 }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar cámara"
            style={estilos.botonCamaraCircular}
            onPress={() => setCamaraAbierta(false)}
            disabled={guardandoFoto}
          >
            <Ionicons name="close" size={28} color={COLORES.blanco} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={facing === 'back' ? 'Usar cámara frontal' : 'Usar cámara trasera'}
            style={estilos.botonCamaraCircular}
            onPress={() => setFacing((prev) => (prev === 'back' ? 'front' : 'back'))}
            disabled={guardandoFoto}
          >
            <Ionicons name="camera-reverse-outline" size={25} color={COLORES.blanco} />
          </Pressable>
        </View>
        <View
          style={[
            estilos.camaraControles,
            { paddingBottom: Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tomar foto"
            style={[estilos.botonObturador, guardandoFoto && estilos.botonDeshabilitado]}
            onPress={tomarFoto}
            disabled={guardandoFoto}
          >
            {guardandoFoto ? (
              <ActivityIndicator color={COLORES.blanco} />
            ) : (
              <View style={estilos.botonObturadorInterior} />
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  // [Usuario / Perfil] Vista - Muestra el formulario de datos y los controles para actualizar la foto.
  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.centroAvatar}>
          <View style={estilos.avatar}>
            {fotoPerfil ? (
              <Image source={{ uri: fotoPerfil }} style={estilos.imagenAvatar} />
            ) : (
              <Text style={estilos.textoAvatar}>{iniciales}</Text>
            )}
          </View>
          <View style={estilos.filaFoto}>
            <Pressable
              style={[estilos.botonFoto, guardandoFoto && estilos.botonDeshabilitado]}
              onPress={elegirDeGaleria}
              disabled={guardandoFoto}
            >
              <Text style={estilos.textoBotonFoto}>Galería</Text>
            </Pressable>
            <Pressable
              style={[estilos.botonFoto, guardandoFoto && estilos.botonDeshabilitado]}
              onPress={abrirCamara}
              disabled={guardandoFoto}
            >
              <Text style={estilos.textoBotonFoto}>Cámara</Text>
            </Pressable>
          </View>
        </View>

        <Text style={estilos.etiqueta}>Nombre completo</Text>
        <TextInput
          style={estilos.input}
          value={nombreCompleto}
          onChangeText={setNombreCompleto}
          placeholder="Nombre completo"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="words"
        />

        <Text style={estilos.etiqueta}>Teléfono</Text>
        <TextInput
          style={estilos.input}
          value={telefono}
          onChangeText={setTelefono}
          placeholderTextColor={COLORES.gris}
          keyboardType="phone-pad"
        />

        <Text style={estilos.etiqueta}>Correo electrónico</Text>
        <TextInput
          style={estilos.input}
          value={correo}
          onChangeText={setCorreo}
          placeholder="correo@ejemplo.com"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />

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
            <Text style={estilos.textoBoton}>Guardar cambios</Text>
          )}
        </Pressable>
        {/* [Navegación - Stack] Descarta los cambios locales y regresa a Mi perfil. */}
        <Pressable
          style={[estilos.botonCancelar, guardando && estilos.botonDeshabilitado]}
          onPress={() => navigation.goBack()}
          disabled={guardando}
        >
          <Text style={estilos.textoBotonCancelar}>Cancelar</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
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
  textoCentro: {
    color: COLORES.blanco,
    fontSize: 14,
    textAlign: 'center',
  },
  botonReintentar: {
    marginTop: 16,
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  textoReintentar: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  centroAvatar: {
    alignItems: 'center',
    marginTop: 8,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORES.primario,
    borderWidth: 2,
    borderColor: '#034B7D',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagenAvatar: {
    width: '100%',
    height: '100%',
  },
  textoAvatar: {
    color: COLORES.blanco,
    fontSize: 34,
    fontWeight: '700',
  },
  filaFoto: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  botonFoto: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  textoBotonFoto: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  etiqueta: {
    color: COLORES.blanco,
    fontSize: 13,
    marginBottom: 6,
    marginTop: 18,
  },
  input: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: COLORES.oscuro,
    fontSize: 15,
  },
  textoError: {
    marginTop: 16,
    color: COLORES.rojo,
    fontSize: 13,
  },
  textoExito: {
    marginTop: 16,
    color: '#DDF3E2',
    fontSize: 13,
  },
  botonGuardar: {
    marginTop: 20,
    backgroundColor: COLORES.verde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonCancelar: {
    marginTop: 12,
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonCancelar: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '600',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBoton: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '600',
  },
  previaContenedor: {
    flex: 1,
    backgroundColor: '#000000',
  },
  previaImagen: {
    flex: 1,
    width: '100%',
  },
  previaAcciones: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 0,
    gap: 12,
  },
  botonUsarFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORES.verde,
    borderRadius: 10,
    paddingVertical: 15,
  },
  textoUsarFoto: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '700',
  },
  botonRechazarFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 10,
    paddingVertical: 14,
  },
  textoRechazarFoto: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '600',
  },
  camaraContenedor: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camaraVista: {
    flex: 1,
  },
  camaraBarraSuperior: {
    position: 'absolute',
    zIndex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  botonCamaraCircular: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camaraControles: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    backgroundColor: '#000000',
  },
  botonObturador: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 5,
    borderColor: COLORES.blanco,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonObturadorInterior: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORES.blanco,
  },
});
