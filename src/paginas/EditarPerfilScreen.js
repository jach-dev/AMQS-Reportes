import { useCallback, useRef, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { actualizarPerfil, guardarFotoPerfil, obtenerPerfil } from '../services/perfil';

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

export default function EditarPerfilScreen({ idUsuario, onSesionActualizada }) {
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState(null);

  const [permisoCamara, solicitarPermisoCamara] = useCameraPermissions();
  const [camaraAbierta, setCamaraAbierta] = useState(false);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const refCamara = useRef(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await obtenerPerfil(idUsuario);
      if (!datos) {
        setError('noEncontrado');
      } else {
        setPerfil(datos);
        setNombreCompleto(datos.nombreCompleto ?? '');
        setTelefono(datos.telefono ?? '');
        setFotoPerfil(datos.fotoPerfil ?? null);
      }
    } catch {
      setError('errorCarga');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const guardarFoto = async (uri) => {
    setError(null);
    try {
      const resultado = await guardarFotoPerfil(idUsuario, uri);
      setFotoPerfil(resultado.uri);
      if (onSesionActualizada) await onSesionActualizada();
    } catch (e) {
      const msg = e?.message ?? '';
      setError(
        msg === 'FOTO_ORIGEN_INVALIDO'
          ? 'No se pudo leer la imagen seleccionada.'
          : 'No se pudo guardar la foto.',
      );
    }
  };

  const elegirDeGaleria = async () => {
    setError(null);
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (!resultado.canceled && resultado.assets?.length) {
        await guardarFoto(resultado.assets[0].uri);
      }
    } catch {
      setError('No se pudo abrir la galería.');
    }
  };

  const abrirCamara = async () => {
    setError(null);
    if (!permisoCamara?.granted) {
      const resultado = await solicitarPermisoCamara();
      if (!resultado?.granted) {
        setError('Se necesita permiso para usar la cámara.');
        return;
      }
    }
    setCamaraAbierta(true);
  };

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

  const guardar = async () => {
    if (!nombreCompleto.trim()) {
      setError('Ingresa el nombre completo.');
      return;
    }
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      await actualizarPerfil(idUsuario, {
        nombreCompleto: nombreCompleto.trim(),
        telefono: telefono.trim() || null,
      });
      setMensaje('Cambios guardados correctamente.');
      if (onSesionActualizada) await onSesionActualizada();
    } catch {
      setError('No se pudieron guardar los cambios.');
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

  if (error === 'noEncontrado' || !perfil) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>El usuario no existe.</Text>
      </View>
    );
  }

  const iniciales = inicialesDe(nombreCompleto || perfil.usuario);

  if (camaraAbierta) {
    return (
      <View style={estilos.camaraContenedor}>
        <CameraView ref={refCamara} style={estilos.camaraVista} facing="back" />
        <View style={estilos.camaraControles}>
          <Pressable
            style={[estilos.botonCapturar, guardandoFoto && estilos.botonDeshabilitado]}
            onPress={tomarFoto}
            disabled={guardandoFoto}
          >
            {guardandoFoto ? (
              <ActivityIndicator color={COLORES.blanco} />
            ) : (
              <Text style={estilos.textoBoton}>Capturar</Text>
            )}
          </Pressable>
          <Pressable
            style={estilos.botonCancelarCamara}
            onPress={() => setCamaraAbierta(false)}
          >
            <Text style={estilos.textoBotonSecundario}>Cancelar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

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
          placeholder="Opcional"
          placeholderTextColor={COLORES.gris}
          keyboardType="phone-pad"
        />

        <Text style={estilos.etiqueta}>Correo electrónico</Text>
        <View style={estilos.inputBloqueado}>
          <Text style={estilos.textoBloqueado}>{perfil.correo}</Text>
        </View>
        <Text style={estilos.notaBloqueado}>El correo no se puede modificar.</Text>

        <Text style={estilos.etiqueta}>Rol</Text>
        <View style={estilos.inputBloqueado}>
          <Text style={estilos.textoBloqueado}>{perfil.rol}</Text>
        </View>
        <Text style={estilos.notaBloqueado}>El rol solo lo cambia un administrador.</Text>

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
  centroAvatar: {
    alignItems: 'center',
    marginTop: 8,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORES.primario,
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
  inputBloqueado: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    opacity: 0.6,
  },
  textoBloqueado: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  notaBloqueado: {
    color: COLORES.gris,
    fontSize: 12,
    marginTop: 6,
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
    marginTop: 20,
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
  camaraContenedor: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  camaraVista: {
    flex: 1,
  },
  camaraControles: {
    padding: 20,
    gap: 12,
  },
  botonCapturar: {
    backgroundColor: COLORES.verde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonCancelarCamara: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  textoBotonSecundario: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});