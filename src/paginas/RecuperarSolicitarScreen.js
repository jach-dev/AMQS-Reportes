import { useEffect, useRef, useState } from 'react';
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

import { enviarCodigoRecuperacion } from '../services/recuperacion';

// [Recuperación de contraseña] Estilos - Colores de la solicitud y sus mensajes.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  gris: '#475569',
  borde: '#D1D5DB',
};

// [Recuperación de contraseña] Configuración - Tiempo de espera antes de permitir otro envío.
const REINTENTO_SEGUNDOS = 60;
const SIN_MENSAJE = { tipo: 'ninguno', texto: '' };

export default function RecuperarSolicitarScreen({ navigation }) {
  // [Recuperación de contraseña] Estado - Conserva el correo, feedback, envío y cuenta regresiva.
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState(SIN_MENSAJE);
  const [cargando, setCargando] = useState(false);
  const [cuentaRegresiva, setCuentaRegresiva] = useState(0);

  const momentoReintento = useRef(0);
  const intervalo = useRef(null);

  // [Recuperación de contraseña] useEffect - Limpia el temporizador al salir de la pantalla.
  useEffect(() => {
    return () => {
      if (intervalo.current) {
        clearInterval(intervalo.current);
      }
    };
  }, []);

  // [Recuperación de contraseña] Función 1 - Detiene y libera el intervalo de reintento.
  const detenerCuentaRegresiva = () => {
    if (intervalo.current) {
      clearInterval(intervalo.current);
      intervalo.current = null;
    }
  };

  // [Recuperación de contraseña] Función 2 - Inicia la cuenta regresiva para reenviar el código.
  const iniciarCuentaRegresiva = () => {
    detenerCuentaRegresiva();
    momentoReintento.current = Date.now() + REINTENTO_SEGUNDOS * 1000;
    setCuentaRegresiva(REINTENTO_SEGUNDOS);
    intervalo.current = setInterval(() => {
      const restante = Math.max(
        0,
        Math.round((momentoReintento.current - Date.now()) / 1000),
      );
      setCuentaRegresiva(restante);
      if (restante === 0) {
        detenerCuentaRegresiva();
      }
    }, 1000);
  };

  // [Recuperación de contraseña] Función 3 - Valida el correo, solicita el código y avanza a verificación.
  const enviar = async () => {
    if (cargando || cuentaRegresiva > 0) return;

    const correoIngresado = correo.trim();
    if (!correoIngresado) {
      setMensaje({ tipo: 'error', texto: 'Ingresa tu correo electrónico.' });
      return;
    }

    const formatoCorreoValido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correoIngresado);
    if (!formatoCorreoValido) {
      setMensaje({
        tipo: 'error',
        texto: 'Escribe un correo válido, por ejemplo: nombre@dominio.com.',
      });
      return;
    }

    setCargando(true);
    setMensaje(SIN_MENSAJE);
    try {
      // [Recuperación de contraseña] Async/Await - Espera el envío y solo navega si el correo existe.
      const { correoExiste } = await enviarCodigoRecuperacion(correoIngresado);
      iniciarCuentaRegresiva();
      if (correoExiste) {
        // [Navegación - Stack] Envía el correo como parámetro a la pantalla de verificación.
        navigation.navigate('RecuperarVerificar', { correo: correoIngresado });
      } else {
        setMensaje({
          tipo: 'info',
          texto: 'Si el correo está registrado, recibirás un código.',
        });
      }
    } catch (error) {
      // [Recuperación de contraseña] Feedback - Traduce errores de configuración, correo o conexión.
      if (__DEV__) console.error('Error al solicitar recuperación:', error);
      const texto =
        error?.message === 'EMAILJS_NO_CONFIGURADO'
          ? 'El envío de correos aún no está configurado (src/config/emailjs.js).'
          : error?.message === 'EMAILJS_ERROR'
          ? 'No se pudo enviar el correo. Inténtalo de nuevo.'
          : error instanceof TypeError
          ? 'No se pudo conectar con el servicio de correo. Comprueba tu conexión e inténtalo de nuevo.'
          : 'Ocurrió un error. Inténtalo de nuevo.';
      setMensaje({ tipo: 'error', texto });
    } finally {
      // [Recuperación de contraseña] Estado - Finaliza el indicador de carga después de la solicitud.
      setCargando(false);
    }
  };

  const botonTexto = cargando
    ? 'Enviando...'
    : cuentaRegresiva > 0
    ? `Reenviar en ${cuentaRegresiva}s`
    : 'Enviar código';

  // [Recuperación de contraseña] Vista - Muestra el campo de correo, los avisos y la acción de envío.
  return (
    <KeyboardAvoidingView
      style={estilos.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={estilos.cabecera}>
          <Text style={estilos.titulo}>Recuperar contraseña</Text>
          <Text style={estilos.subtitulo}>
            Ingresa el correo electrónico con el que te registraron. Si no puedes
            usarlo, contacta con un administrador para que restablezca tu contraseña.
          </Text>
        </View>

        {mensaje.tipo === 'error' ? (
          <View style={estilos.avisoError}>
            <Text style={estilos.textoAviso}>{mensaje.texto}</Text>
          </View>
        ) : null}

        {mensaje.tipo === 'info' ? (
          <View style={estilos.avisoInfo}>
            <Text style={estilos.textoAviso}>{mensaje.texto}</Text>
          </View>
        ) : null}

        <Text style={estilos.etiqueta}>Correo</Text>
        <TextInput
          style={estilos.entrada}
          placeholder="correo@ejemplo.edu.pe"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={correo}
          onChangeText={setCorreo}
          editable={!cargando}
          onSubmitEditing={enviar}
        />

        <Pressable
          style={[
            estilos.botonEnviar,
            (cargando || cuentaRegresiva > 0) && estilos.botonDeshabilitado,
          ]}
          onPress={enviar}
          disabled={cargando || cuentaRegresiva > 0}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBotonEnviar}>{botonTexto}</Text>
          )}
        </Pressable>

        {/* [Navegación - Stack] Regresa a la pantalla anterior del flujo de autenticación. */}
        <Pressable
          onPress={() => navigation.goBack()}
          disabled={cargando}
          hitSlop={8}
        >
          <Text style={estilos.enlace}>Volver al inicio de sesión</Text>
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
  cabecera: {
    marginBottom: 20,
  },
  titulo: {
    color: COLORES.blanco,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitulo: {
    color: COLORES.blanco,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  avisoError: {
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  avisoInfo: {
    backgroundColor: '#EAF4FB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  textoAviso: {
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
    backgroundColor: COLORES.blanco,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORES.fondo,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  botonEnviar: {
    marginTop: 22,
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonEnviar: {
    color: COLORES.fondo,
    fontSize: 15,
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
