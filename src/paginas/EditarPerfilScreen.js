import { useCallback, useEffect, useRef, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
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

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState(null);

  const temporalesRef = useRef(new Set());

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

  // [Usuario / Perfil] Función 3 - Aplica la foto al borrador y libera el temporal que reemplaza.
  const aplicarFoto = useCallback(
    (uri, esTemporal) => {
      if (fotoPerfil && fotoPerfil !== uri) liberarTemporal(fotoPerfil);
      if (esTemporal) temporalesRef.current.add(uri);
      setFotoPerfil(uri);
      setError(null);
    },
    [fotoPerfil, liberarTemporal],
  );

  // [Usuario / Perfil] Función 4 - Ofrece cámara o galería del sistema, como en Nueva incidencia.
  const cambiarFoto = () => {
    Alert.alert('Cambiar foto', 'Selecciona una opción', [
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
              aplicarFoto(resultado.assets[0].uri, true);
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
            const resultado = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: false,
              quality: 0.7,
            });
            if (!resultado.canceled && resultado.assets?.[0]?.uri) {
              aplicarFoto(resultado.assets[0].uri, false);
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

  // [Usuario / Perfil] Función 5 - Valida y guarda los datos y la foto del perfil en SQLite.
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

    const cambios = {
      nombreCompleto: nombreCompleto.trim(),
      correo: correoLimpio,
      telefono: telefono.trim() || null,
    };
    // La foto solo se persiste si el borrador difiere de la última foto guardada.
    const fotoCambio = !!fotoPerfil && fotoPerfil !== perfil?.fotoPerfil;
    let fotoGuardada = null;
    let errorFoto = null;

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
          // La sesión local no se actualizó, pero los datos ya quedaron guardados.
        }
      }
      if (onPerfilActualizado) onPerfilActualizado();

      // [Usuario / Perfil] Navegación - Si la foto falló se avisa; si todo salió bien, vuelve a Mi perfil.
      if (errorFoto) {
        setError(errorFoto);
        return;
      }

      navigation.goBack();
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
            <Pressable style={estilos.botonFoto} onPress={cambiarFoto}>
              <Text style={estilos.textoBotonFoto}>Cambiar foto</Text>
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
});
