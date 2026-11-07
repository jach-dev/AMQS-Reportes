import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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

import { actualizarPerfil, guardarFotoPerfil, obtenerPerfil } from '../services/perfil';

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

  const [permisoCamara, solicitarPermisoCamara] = useCameraPermissions();
  const [camaraAbierta, setCamaraAbierta] = useState(false);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [facing, setFacing] = useState('front');
  const refCamara = useRef(null);
  const insets = useSafeAreaInsets();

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

  // [Usuario / Perfil] useEffect - Oculta el header durante la cámara sin alterar el orden de hooks.
  useEffect(() => {
    navigation.setOptions({ headerShown: !camaraAbierta });
    return () => {
      navigation.setOptions({ headerShown: true });
    };
  }, [camaraAbierta, navigation]);

  // [Usuario / Perfil] Función 3 - Guarda la imagen, actualiza el avatar y sincroniza sus datos visibles.
  const guardarFoto = async (uri) => {
    setError(null);
    try {
      // [Usuario / Perfil] Async/Await - Espera guardar la imagen localmente y registrar su ruta en SQLite.
      const resultado = await guardarFotoPerfil(idUsuario, uri);
      setFotoPerfil(resultado.uri);
      setPerfil((actual) => ({ ...actual, fotoPerfil: resultado.uri }));
      if (onSesionActualizada) {
        try {
          // [Gestión de sesión] [Usuario / Perfil] Async/Await - Sincroniza la foto nueva con la sesión local.
          await onSesionActualizada({ fotoPerfil: resultado.uri });
        } catch {
          setError('La foto se guardó, pero no se pudo actualizar la sesión.');
        }
      }
      if (onPerfilActualizado) onPerfilActualizado();
    } catch (e) {
      const msg = e?.message ?? '';
      if (msg === 'USUARIO_NO_ENCONTRADO') {
        setError('noEncontrado');
      } else {
        setError(
          msg === 'FOTO_ORIGEN_INVALIDO'
            ? 'No se pudo leer la imagen seleccionada.'
            : 'No se pudo guardar la foto.',
        );
      }
    }
  };

  // [Usuario / Perfil] Función 4 - Abre la galería y pasa la imagen elegida al guardado del perfil.
  const elegirDeGaleria = async () => {
    setError(null);
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });
      if (!resultado.canceled && resultado.assets?.length) {
        await guardarFoto(resultado.assets[0].uri);
      }
    } catch {
      setError('No se pudo abrir la galería.');
    }
  };

  // [Usuario / Perfil] Función 5 - Solicita permiso si hace falta y muestra la cámara.
  const abrirCamara = async () => {
    setError(null);
    // [Usuario / Perfil] Permisos - Pide autorización del dispositivo antes de activar la cámara.
    if (!permisoCamara?.granted) {
      const resultado = await solicitarPermisoCamara();
      if (!resultado?.granted) {
        setError('Se necesita permiso para usar la cámara.');
        return;
      }
    }
    setCamaraAbierta(true);
  };

  // [Usuario / Perfil] Función 6 - Captura una foto y la envía al proceso de guardado.
  const tomarFoto = async () => {
    if (!refCamara.current) return;
    setGuardandoFoto(true);
    try {
      const foto = await refCamara.current.takePictureAsync({ quality: 0.7 });
      setCamaraAbierta(false);
      if (foto?.uri) await guardarFoto(foto.uri);
    } catch {
      setCamaraAbierta(false);
      setError('No se pudo tomar la foto.');
    } finally {
      setGuardandoFoto(false);
    }
  };

  // [Usuario / Perfil] Función 7 - Valida y guarda los campos del perfil en SQLite.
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
    let mensajeFinal = null;
    try {
      const cambios = {
        nombreCompleto: nombreCompleto.trim(),
        correo: correoLimpio,
        telefono: telefono.trim() || null,
      };
      // [Usuario / Perfil] Async/Await - Espera actualizar SQLite antes de sincronizar la sesión.
      await actualizarPerfil(idUsuario, cambios);
      setPerfil((actual) => ({ ...actual, ...cambios }));
      mensajeFinal = 'Cambios guardados correctamente.';
      if (onSesionActualizada) {
        try {
          // [Gestión de sesión] [Usuario / Perfil] Async/Await - Sincroniza nombre, correo y teléfono con la sesión.
          await onSesionActualizada(cambios);
        } catch {
          mensajeFinal = 'Cambios guardados; no se pudo actualizar la sesión.';
        }
      }
      if (onPerfilActualizado) onPerfilActualizado();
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
      if (mensajeFinal) setMensaje(mensajeFinal);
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
