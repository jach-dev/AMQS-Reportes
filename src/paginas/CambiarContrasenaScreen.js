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

import { cambiarPassword } from '../services/auth';
import {
  cumpleRequisitosPassword,
  MENSAJE_PASSWORD_REQUISITOS,
} from '../services/password';

// [Actualización de contraseña] Estilos - Colores de los campos y mensajes del formulario.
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

export default function CambiarContrasenaScreen({ idUsuario }) {
  // [Actualización de contraseña] Estado - Conserva las contraseñas ingresadas y el estado del guardado.
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  // [Actualización de contraseña] Estado - Controla por separado la visibilidad de cada campo.
  const [ocultarActual, setOcultarActual] = useState(true);
  const [ocultarNueva, setOcultarNueva] = useState(true);
  const [ocultarConfirmacion, setOcultarConfirmacion] = useState(true);

  // [Actualización de contraseña] Función 1 - Valida los campos y solicita el cambio de contraseña.
  const guardar = async () => {
    // [Actualización de contraseña] Validación - Exige la clave actual, los requisitos de la nueva y su confirmación.
    if (!actual.trim()) {
      setError('Ingresa tu contraseña actual.');
      return;
    }
    if (!cumpleRequisitosPassword(nueva)) {
      setError(MENSAJE_PASSWORD_REQUISITOS);
      return;
    }
    if (nueva !== confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      // [Actualización de contraseña] Async/Await - Espera la verificación y actualización en SQLite.
      await cambiarPassword(idUsuario, actual, nueva);
      setActual('');
      setNueva('');
      setConfirmacion('');
      setMensaje('Contraseña actualizada correctamente.');
    } catch (e) {
      // [Actualización de contraseña] Feedback - Muestra el motivo conocido o un error general.
      const msg = e?.message ?? '';
      if (msg === 'CONTRASEÑA_ACTUAL_INCORRECTA') {
        setError('La contraseña actual es incorrecta.');
      } else if (msg === 'USUARIO_NO_ENCONTRADO') {
        setError('El usuario no existe.');
      } else if (msg === 'PASSWORD_REQUISITOS_INVALIDOS') {
        setError(MENSAJE_PASSWORD_REQUISITOS);
      } else {
        setError('No se pudo cambiar la contraseña.');
      }
    } finally {
      // [Actualización de contraseña] Estado - Finaliza el indicador de guardado tras éxito o error.
      setGuardando(false);
    }
  };

  // [Actualización de contraseña] Vista - Presenta los campos, el resultado y el botón de guardar.
  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Contraseña actual</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.inputPassword}
            value={actual}
            onChangeText={setActual}
            secureTextEntry={ocultarActual}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Tu contraseña actual"
            placeholderTextColor={COLORES.gris}
          />
          <Pressable
            style={estilos.botonOjo}
            onPress={() => setOcultarActual((oculta) => !oculta)}
            accessibilityRole="button"
            accessibilityLabel={ocultarActual ? 'Mostrar contraseña actual' : 'Ocultar contraseña actual'}
            hitSlop={8}
          >
            <Ionicons name={ocultarActual ? 'eye-outline' : 'eye-off-outline'} size={22} color={COLORES.primario} />
          </Pressable>
        </View>

        <Text style={estilos.etiqueta}>Nueva contraseña</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.inputPassword}
            value={nueva}
            onChangeText={setNueva}
            secureTextEntry={ocultarNueva}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Mínimo 6 caracteres"
            placeholderTextColor={COLORES.gris}
          />
          <Pressable
            style={estilos.botonOjo}
            onPress={() => setOcultarNueva((oculta) => !oculta)}
            accessibilityRole="button"
            accessibilityLabel={ocultarNueva ? 'Mostrar nueva contraseña' : 'Ocultar nueva contraseña'}
            hitSlop={8}
          >
            <Ionicons name={ocultarNueva ? 'eye-outline' : 'eye-off-outline'} size={22} color={COLORES.primario} />
          </Pressable>
        </View>
        <Text style={estilos.textoAyudaPassword}>{MENSAJE_PASSWORD_REQUISITOS}</Text>

        <Text style={estilos.etiqueta}>Confirmar nueva contraseña</Text>
        <View style={estilos.contenedorPassword}>
          <TextInput
            style={estilos.inputPassword}
            value={confirmacion}
            onChangeText={setConfirmacion}
            secureTextEntry={ocultarConfirmacion}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Repite la nueva contraseña"
            placeholderTextColor={COLORES.gris}
          />
          <Pressable
            style={estilos.botonOjo}
            onPress={() => setOcultarConfirmacion((oculta) => !oculta)}
            accessibilityRole="button"
            accessibilityLabel={ocultarConfirmacion ? 'Mostrar confirmación de contraseña' : 'Ocultar confirmación de contraseña'}
            hitSlop={8}
          >
            <Ionicons name={ocultarConfirmacion ? 'eye-outline' : 'eye-off-outline'} size={22} color={COLORES.primario} />
          </Pressable>
        </View>

        {error ? <Text style={estilos.textoError}>{error}</Text> : null}
        {mensaje ? <Text style={estilos.textoExito}>{mensaje}</Text> : null}

        <Pressable
          style={[estilos.botonGuardar, guardando && estilos.botonDeshabilitado]}
          onPress={guardar}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color={COLORES.oscuro} />
          ) : (
            <Text style={estilos.textoBoton}>Cambiar contraseña</Text>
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
  etiqueta: {
    color: COLORES.blanco,
    fontSize: 13,
    marginBottom: 6,
    marginTop: 14,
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
  contenedorPassword: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 8,
  },
  inputPassword: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: COLORES.oscuro,
    fontSize: 15,
  },
  botonOjo: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textoAyudaPassword: {
    color: '#EAF4FB',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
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
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoBoton: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '600',
  },
});
