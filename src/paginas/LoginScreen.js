import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { login } from '../services/auth';
import { guardarSesion } from '../services/sesion';
import { useSesion } from '../contexto/SesionContext';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
  oscuro: '#1F2937',
};

export default function LoginScreen({ navigation, route }) {
  const { mensajeExito } = route.params ?? {};
  const { onSesionIniciada } = useSesion();

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [ocultarPassword, setOcultarPassword] = useState(true);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async () => {
    if (!usuario.trim() || !password) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }

    setError(null);
    setCargando(true);
    try {
      const datos = await login(usuario.trim(), password);
      if (!datos) {
        setError('Usuario o contraseña incorrectos.');
        return;
      }
      const sesion = await guardarSesion(datos);
      if (typeof onSesionIniciada === 'function') {
        onSesionIniciada(sesion);
      }
    } catch {
      setError('No se pudo iniciar sesión. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilos.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.marca}>
          <Text style={estilos.siglas}>AMQS</Text>
        </View>
        <Text style={estilos.titulo}>Iniciar sesión</Text>
        <Text style={estilos.subtitulo}>I.E. N.° 1140 Aurelio Miró Quesada Sosa</Text>

        {mensajeExito ? (
          <View style={estilos.avisoExito}>
            <Text style={estilos.textoAvisoExito}>{mensajeExito}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={estilos.avisoError}>
            <Text style={estilos.textoAvisoError}>{error}</Text>
          </View>
        ) : null}

        <Text style={estilos.etiqueta}>Usuario</Text>
        <TextInput
          style={estilos.entrada}
          placeholder="Nombre de usuario"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          autoCorrect={false}
          value={usuario}
          onChangeText={setUsuario}
          editable={!cargando}
        />

        <Text style={estilos.etiqueta}>Contraseña</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.entradaPassword}
            placeholder="••••••••"
            placeholderTextColor={COLORES.gris}
            secureTextEntry={ocultarPassword}
            value={password}
            onChangeText={setPassword}
            editable={!cargando}
            onSubmitEditing={iniciarSesion}
          />
          <Pressable
            onPress={() => setOcultarPassword((prev) => !prev)}
            style={estilos.botonOjo}
            hitSlop={8}
          >
            <Text style={estilos.textoOjo}>{ocultarPassword ? 'Mostrar' : 'Ocultar'}</Text>
          </Pressable>
        </View>

        <Pressable
          style={[estilos.botonIngresar, cargando && estilos.botonDeshabilitado]}
          onPress={iniciarSesion}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBotonIngresar}>Ingresar</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('RecuperarSolicitar')}
          disabled={cargando}
          hitSlop={8}
        >
          <Text style={estilos.enlace}>¿Olvidaste tu contraseña?</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  contenido: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  marca: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORES.primario,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  siglas: {
    color: COLORES.blanco,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: 1,
  },
  titulo: {
    color: COLORES.blanco,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitulo: {
    color: COLORES.secundario,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  avisoExito: {
    backgroundColor: '#E8F5EC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  textoAvisoExito: {
    color: COLORES.oscuro,
    fontSize: 13,
    textAlign: 'center',
  },
  avisoError: {
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  textoAvisoError: {
    color: COLORES.oscuro,
    fontSize: 13,
    textAlign: 'center',
  },
  etiqueta: {
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  entrada: {
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORES.fondo,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  contenedorPassword: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  entradaPassword: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORES.fondo,
  },
  botonOjo: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  textoOjo: {
    color: COLORES.primario,
    fontSize: 13,
    fontWeight: '600',
  },
  botonIngresar: {
    marginTop: 22,
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonIngresar: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
  },
  enlace: {
    color: COLORES.secundario,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 18,
  },
});