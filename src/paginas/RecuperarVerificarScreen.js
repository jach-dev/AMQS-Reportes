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

import { enviarCodigoRecuperacion, verificarCodigoRecuperacion } from '../services/recuperacion';

// [Recuperación de contraseña] Estilos - Colores de la verificación y sus mensajes.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  oscuro: '#1F2937',
  gris: '#475569',
  borde: '#D1D5DB',
};

// [Recuperación de contraseña] Configuración - Espera mínima entre reenvíos del código.
const REINTENTO_SEGUNDOS = 60;
const SIN_MENSAJE = { tipo: 'ninguno', texto: '' };

export default function RecuperarVerificarScreen({ navigation, route }) {
  const correo = route.params?.correo ?? '';

  // [Recuperación de contraseña] Estado - Conserva el código, el feedback y los estados de verificación/reenvío.
  const [codigo, setCodigo] = useState('');
  const [mensaje, setMensaje] = useState(SIN_MENSAJE);
  const [cargando, setCargando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [cuentaRegresiva, setCuentaRegresiva] = useState(0);

  const momentoReintento = useRef(0);
  const intervalo = useRef(null);

  // [Recuperación de contraseña] useEffect - Limpia el temporizador cuando se cierra esta pantalla.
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

  // [Recuperación de contraseña] Función 2 - Activa el plazo antes de permitir reenviar el código.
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

  // [Recuperación de contraseña] Función 3 - Envía el código al servicio y abre la pantalla de nueva contraseña si es válido.
  const verificar = async () => {
    if (cargando || reenviando) return;

    if (!codigo.trim()) {
      setMensaje({ tipo: 'error', texto: 'Ingresa el código de 6 dígitos.' });
      return;
    }

    setCargando(true);
    setMensaje(SIN_MENSAJE);
    try {
      // [Recuperación de contraseña] Async/Await - Espera la validación del código y recibe su estado.
      const { estado, intentosRestantes } = await verificarCodigoRecuperacion(
        correo,
        codigo.trim(),
      );

      if (estado === 'valido') {
        // [Navegación - Stack] Pasa correo y código verificado a la pantalla de nueva contraseña.
        navigation.navigate('RecuperarNueva', { correo, codigo: codigo.trim() });
        return;
      }

      const textoPorEstado = {
        incorrecto:
          intentosRestantes > 0
            ? `Código incorrecto. Te quedan ${intentosRestantes} intento(s).`
            : 'Agotaste los intentos. Solicita un nuevo código.',
        expirado: 'El código expiró. Solicita uno nuevo.',
        usado: 'Este código ya fue utilizado. Solicita uno nuevo.',
        sin_codigo: 'No hay un código vigente. Solicita uno nuevo.',
        sin_usuario: 'El correo no está registrado.',
      };
      setMensaje({
        tipo: 'error',
        texto:
          textoPorEstado[estado] ?? 'No se pudo verificar el código. Inténtalo de nuevo.',
      });
    } catch {
      // [Recuperación de contraseña] Feedback - Informa si falla la consulta de verificación.
      setMensaje({
        tipo: 'error',
        texto: 'Ocurrió un error al verificar el código. Inténtalo de nuevo.',
      });
    } finally {
      // [Recuperación de contraseña] Estado - Termina el indicador de verificación.
      setCargando(false);
    }
  };

  // [Recuperación de contraseña] Función 4 - Solicita otro código cuando termina la espera.
  const reenviar = async () => {
    if (cargando || reenviando || cuentaRegresiva > 0) return;

    setReenviando(true);
    setMensaje(SIN_MENSAJE);
    try {
      // [Recuperación de contraseña] Async/Await - Espera el nuevo envío antes de iniciar otra cuenta regresiva.
      const { correoExiste } = await enviarCodigoRecuperacion(correo);
      iniciarCuentaRegresiva();
      if (correoExiste) {
        setMensaje({ tipo: 'info', texto: 'Te enviamos un nuevo código.' });
      } else {
        setMensaje({
          tipo: 'info',
          texto: 'Si el correo está registrado, recibirás un código.',
        });
      }
    } catch (error) {
      // [Recuperación de contraseña] Feedback - Muestra el error específico del reenvío.
      const texto =
        error?.message === 'EMAILJS_NO_CONFIGURADO'
          ? 'El envío de correos aún no está configurado (src/config/emailjs.js).'
          : error?.message === 'EMAILJS_ERROR'
          ? 'No se pudo reenviar el correo. Inténtalo de nuevo.'
          : 'Ocurrió un error al reenviar. Inténtalo de nuevo.';
      setMensaje({ tipo: 'error', texto });
    } finally {
      // [Recuperación de contraseña] Estado - Finaliza el indicador de reenvío.
      setReenviando(false);
    }
  };

  const textoReenviar = reenviando
    ? 'Reenviando...'
    : cuentaRegresiva > 0
    ? `Reenviar en ${cuentaRegresiva}s`
    : 'Reenviar código';

  // [Recuperación de contraseña] Vista - Presenta el código, verificación, reenvío y navegación atrás.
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
          <Text style={estilos.titulo}>Código de verificación</Text>
          <Text style={estilos.subtitulo}>
            Ingresa el código de 6 dígitos que enviamos a {correo || 'tu correo'}.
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

        <Text style={estilos.etiqueta}>Código</Text>
        <TextInput
          style={estilos.entrada}
          placeholder="000000"
          placeholderTextColor={COLORES.gris}
          keyboardType="number-pad"
          maxLength={6}
          value={codigo}
          onChangeText={setCodigo}
          editable={!cargando && !reenviando}
          onSubmitEditing={verificar}
        />

        <Pressable
          style={[estilos.botonVerificar, cargando && estilos.botonDeshabilitado]}
          onPress={verificar}
          disabled={cargando || reenviando}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBotonVerificar}>Verificar código</Text>
          )}
        </Pressable>

        <Pressable
          style={[
            estilos.botonReenviar,
            (reenviando || cuentaRegresiva > 0) && estilos.botonDeshabilitado,
          ]}
          onPress={reenviar}
          disabled={cargando || reenviando || cuentaRegresiva > 0}
        >
          <Text style={estilos.textoBotonReenviar}>{textoReenviar}</Text>
        </Pressable>

        {/* [Navegación - Stack] Retira la verificación para volver a ingresar otro correo. */}
        <Pressable onPress={() => navigation.pop()} disabled={cargando} hitSlop={8}>
          <Text style={estilos.enlace}>Usar otro correo</Text>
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
    fontSize: 18,
    letterSpacing: 4,
    textAlign: 'center',
    color: COLORES.fondo,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  botonVerificar: {
    marginTop: 22,
    backgroundColor: COLORES.verde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonVerificar: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '700',
  },
  botonReenviar: {
    marginTop: 12,
    backgroundColor: '#E8D68A',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonReenviar: {
    color: COLORES.oscuro,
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
