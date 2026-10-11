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
import { Ionicons } from '@expo/vector-icons';

import { cambiarPasswordConCodigo } from '../services/auth';
import {
  cumpleRequisitosPassword,
  MENSAJE_PASSWORD_REQUISITOS,
} from '../services/password';

// [Recuperación de contraseña] Estilos - Colores de nueva contraseña y feedback.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  gris: '#475569',
  oscuro: '#1F2937',
};

const SIN_MENSAJE = { tipo: 'ninguno', texto: '' };

export default function RecuperarNuevaScreen({ navigation, route }) {
  // [Recuperación de contraseña] Parámetros - Recibe el correo y el código verificado de la pantalla anterior.
  const { correo, codigo } = route.params ?? {};

  // [Recuperación de contraseña] Estado - Conserva las claves, visibilidad de campos, feedback y carga.
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [mensaje, setMensaje] = useState(SIN_MENSAJE);
  const [cargando, setCargando] = useState(false);

  // [Recuperación de contraseña] Función 1 - Valida la nueva clave y solicita actualizarla con el código.
  const guardar = async () => {
    if (cargando) return;

    if (!cumpleRequisitosPassword(nuevaPassword)) {
      setMensaje({
        tipo: 'error',
        texto: MENSAJE_PASSWORD_REQUISITOS,
      });
      return;
    }

    if (nuevaPassword !== confirmacion) {
      setMensaje({ tipo: 'error', texto: 'Las contraseñas no coinciden.' });
      return;
    }

    setCargando(true);
    setMensaje(SIN_MENSAJE);
    try {
      // [Recuperación de contraseña] Async/Await - Espera la validación final y el guardado de la contraseña.
      await cambiarPasswordConCodigo(correo, codigo, nuevaPassword);
      // [Navegación - Stack] [Recuperación de contraseña] Limpia recuperación y vuelve a Login con mensaje de éxito.
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'Login',
            params: { mensajeExito: 'Contraseña actualizada. Ya puedes iniciar sesión.' },
          },
        ],
      });
    } catch (error) {
      // [Recuperación de contraseña] Feedback - Convierte errores de código, usuario o contraseña en mensajes.
      const textoPorError = {
        CODIGO_INCORRECTO: 'El código es incorrecto. Vuelve a verificarlo.',
        CODIGO_INVALIDO: 'El código no es válido o expiró. Solicita uno nuevo.',
        USUARIO_NO_ENCONTRADO: 'No se encontró el usuario.',
        PASSWORD_REQUISITOS_INVALIDOS: MENSAJE_PASSWORD_REQUISITOS,
      };
      setMensaje({
        tipo: 'error',
        texto:
          textoPorError[error?.message] ??
          'No se pudo actualizar la contraseña. Inténtalo de nuevo.',
      });
    } finally {
      // [Recuperación de contraseña] Estado - Detiene el indicador tras guardar o recibir un error.
      setCargando(false);
    }
  };

  // [Recuperación de contraseña] Vista - Muestra los campos de clave, sus controles de visibilidad y feedback.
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
          <Text style={estilos.titulo}>Nueva contraseña</Text>
          <Text style={estilos.subtitulo}>
            {MENSAJE_PASSWORD_REQUISITOS}
          </Text>
        </View>

        {mensaje.tipo === 'error' ? (
          <View style={estilos.avisoError}>
            <Text style={estilos.textoAviso}>{mensaje.texto}</Text>
          </View>
        ) : null}

        <Text style={estilos.etiqueta}>Nueva contraseña</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.entradaPassword}
            placeholder="••••••••"
            placeholderTextColor={COLORES.gris}
            secureTextEntry={!mostrarPassword}
            value={nuevaPassword}
            onChangeText={setNuevaPassword}
            editable={!cargando}
          />
          <Pressable
            onPress={() => setMostrarPassword((prev) => !prev)}
            style={estilos.botonOjo}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Ionicons
              name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={COLORES.primario}
            />
          </Pressable>
        </View>

        <Text style={estilos.etiqueta}>Confirmar contraseña</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.entradaPassword}
            placeholder="••••••••"
            placeholderTextColor={COLORES.gris}
            secureTextEntry={!mostrarConfirmacion}
            value={confirmacion}
            onChangeText={setConfirmacion}
            editable={!cargando}
            onSubmitEditing={guardar}
          />
          <Pressable
            onPress={() => setMostrarConfirmacion((prev) => !prev)}
            style={estilos.botonOjo}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={mostrarConfirmacion ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Ionicons
              name={mostrarConfirmacion ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={COLORES.primario}
            />
          </Pressable>
        </View>

        <Pressable
          style={[estilos.botonGuardar, cargando && estilos.botonDeshabilitado]}
          onPress={guardar}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBotonGuardar}>Guardar contraseña</Text>
          )}
        </Pressable>

        {/* [Navegación - Stack] Vuelve a la pantalla de verificación para cambiar o corregir el código. */}
        <Pressable
          onPress={() => navigation.pop()}
          disabled={cargando}
          hitSlop={8}
        >
          <Text style={estilos.enlace}>Volver a verificar el código</Text>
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
  contenedorPassword: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.blanco,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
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
  botonGuardar: {
    marginTop: 22,
    backgroundColor: '#BFE3C8',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonGuardar: {
    color: '#174A27',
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
