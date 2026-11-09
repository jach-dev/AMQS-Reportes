import { useEffect, useState } from 'react';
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

import { enviarCodigoRecuperacion, obtenerSegundosEspera } from '../services/recuperacion';

// [Recuperación de contraseña] Estilos - Colores de la solicitud y sus mensajes.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  oscuro: '#1F2937',
  gris: '#475569',
  borde: '#D1D5DB',
};

const SIN_MENSAJE = { tipo: 'ninguno', texto: '' };

export default function RecuperarSolicitarScreen({ navigation }) {
  // [Recuperación de contraseña] Estado - Conserva el correo, feedback, envío y cuenta regresiva.
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState(SIN_MENSAJE);
  const [cargando, setCargando] = useState(false);
  const [segundosEspera, setSegundosEspera] = useState(0);

  // [Recuperación de contraseña] useEffect - Refresca la espera persistida cada vez que cambia el correo.
  useEffect(() => {
    let activo = true;
    const correoNormalizado = correo.trim().toLowerCase();

    if (!correoNormalizado) {
      setSegundosEspera(0);
      return () => {
        activo = false;
      };
    }

    const actualizar = async () => {
      const restante = await obtenerSegundosEspera(correoNormalizado);
      if (activo) setSegundosEspera(restante);
    };

    actualizar();
    const intervalo = setInterval(actualizar, 1000);

    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, [correo]);

  // [Recuperación de contraseña] Función 1 - Valida el correo, espera el envío completo y avanza a verificación.
  const enviar = async () => {
    if (cargando) return;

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

    // [Recuperación de contraseña] Espera - Bloquea solicitudes repetidas antes de llamar al servicio.
    const restante = await obtenerSegundosEspera(correoIngresado);
    setSegundosEspera(restante);
    if (restante > 0) {
      setMensaje({
        tipo: 'error',
        texto: `Espera ${restante} s antes de solicitar otro código.`,
      });
      return;
    }

    setCargando(true);
    setMensaje(SIN_MENSAJE);
    try {
      // [Recuperación de contraseña] Async/Await - Espera el envío. La UI no revela si la cuenta existe.
      const { correoExiste, correo: correoRegistrado } = await enviarCodigoRecuperacion(correoIngresado);
      // [Navegación - Stack] Avanza siempre con el correo como parámetro para no delatar cuentas inexistentes.
      navigation.navigate('RecuperarVerificar', {
        correo: correoExiste ? correoRegistrado : correoIngresado.toLowerCase(),
      });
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
            (cargando || segundosEspera > 0) && estilos.botonDeshabilitado,
          ]}
          onPress={enviar}
          disabled={cargando || segundosEspera > 0}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBotonEnviar}>
              {segundosEspera > 0 ? `Espera ${segundosEspera}s` : 'Enviar código'}
            </Text>
          )}
        </Pressable>

        {segundosEspera > 0 ? (
          <Text style={estilos.textoEspera}>
            Ya se solicitó un código para este correo. Intenta de nuevo en {segundosEspera} s.
          </Text>
        ) : null}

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
  textoEspera: {
    marginTop: 10,
    color: '#DCEAF5',
    fontSize: 12,
    textAlign: 'center',
  },
  enlace: {
    color: COLORES.secundario,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 18,
  },
});
