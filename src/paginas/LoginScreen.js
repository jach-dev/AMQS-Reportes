import { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';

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

  // [Login] [Gestión de sesión] Estado - Guarda credenciales y el estado necesario para autenticar la cuenta.
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [ocultarPassword, setOcultarPassword] = useState(true);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  // [Login] [Gestión de sesión] Función 1 - Valida credenciales, persiste la sesión y avisa a Raiz.
  const iniciarSesion = async () => {
    const usuarioLimpio = usuario.trim();
    const passwordLimpio = password.trim();
    // [Login] Validación - Comprueba que usuario y contraseña tengan contenido.
    if (!usuarioLimpio || !passwordLimpio) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }

    // [Login] Estado - Limpia errores anteriores y activa la carga antes de esperar la respuesta.
    setError(null);
    setCargando(true);
    // [Login] [Gestión de sesión] Async/Await - Espera autenticación y guardado; catch/finally cierran el flujo.
    try {
      // [Login] Llamada asíncrona - Espera a auth.js, que consulta SQLite y compara la contraseña.
      const datos = await login(usuarioLimpio, passwordLimpio);
      if (!datos) {
        setError('Usuario o contraseña incorrectos.');
        return;
      }
      // [Login] [Gestión de sesión] AsyncStorage - Persiste el usuario y entrega la sesión a Raiz.
      const sesion = await guardarSesion(datos);
      if (typeof onSesionIniciada === 'function') {
        onSesionIniciada(sesion);
      }
    } catch (error) {
      if (error?.message === 'LOGIN_BLOQUEADO') {
        const segundos = error.segundosRestantes ?? 60;
        setError(
          `Demasiados intentos. Espera ${segundos} segundo${segundos === 1 ? '' : 's'} para volver a intentarlo.`,
        );
      } else {
        setError('No se pudo iniciar sesión. Inténtalo de nuevo.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilos.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require('../../assets/iconoLimpio.png')}
          style={estilos.marca}
          resizeMode="contain"
          accessibilityLabel="Escudo de la institución educativa"
        />
        <Text style={estilos.titulo}>Iniciar sesión</Text>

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

        {/* [Login] Vista - Campos de acceso y controles para enviar las credenciales. */}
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
            autoCapitalize="none"
            autoCorrect={false}
            value={password}
            onChangeText={setPassword}
            editable={!cargando}
            onSubmitEditing={iniciarSesion}
          />
          <Pressable
            onPress={() => setOcultarPassword((prev) => !prev)}
            style={estilos.botonOjo}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={ocultarPassword ? 'Mostrar contraseña' : 'Ocultar contraseña'}
          >
            <Ionicons
              name={ocultarPassword ? 'eye-outline' : 'eye-off-outline'}
              size={22}
              color={COLORES.primario}
            />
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

        {/* [Navegación - Stack] [Recuperación de contraseña] Desde Login abre la pantalla de solicitud. */}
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
    width: 350,
    height: 300,
    alignSelf: 'center',
    marginBottom: 14,
  },
  titulo: {
    color: COLORES.blanco,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  avisoExito: {
    backgroundColor: '#E8F5EC',
    borderRadius: 8,
    padding: 12,
    marginTop: 14,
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
    marginTop: 14,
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
