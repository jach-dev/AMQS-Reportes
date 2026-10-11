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

import { crearUsuario } from '../services/usuarios';
import {
  cumpleRequisitosPassword,
  MENSAJE_PASSWORD_REQUISITOS,
} from '../services/password';

// [Registro de usuario] Datos - Roles disponibles para asignar a una cuenta nueva.
const ROLES = [
  'director',
  'subdirector',
  'secretaria',
  'profesor',
  'auxiliar',
  'limpieza',
  'portero',
  'vigilante',
];

// [Registro de usuario] Estilos - Colores usados en el formulario y sus mensajes.
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
  oscuro: '#1F2937',
};

export default function RegistroUsuarioScreen({ navigation }) {
  // [Registro de usuario] Estado - Guarda los campos, el rol elegido y el estado del envío.
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // [Registro de usuario] Función 1 - Comprueba los datos antes de intentar crear la cuenta.
  const validar = () => {
    if (!nombreCompleto.trim()) {
      return 'Ingresa el nombre completo.';
    }
    if (usuario.trim().length < 3) {
      return 'El usuario debe tener al menos 3 caracteres.';
    }
    if (!correo.trim().includes('@')) {
      return 'Ingresa un correo válido.';
    }
    if (!rol) {
      return 'Selecciona un rol.';
    }
    if (!cumpleRequisitosPassword(password)) {
      return MENSAJE_PASSWORD_REQUISITOS;
    }
    if (password !== confirmacion) {
      return 'Las contraseñas no coinciden.';
    }
    return null;
  };

  // [Registro de usuario] Función 2 - Valida, guarda la cuenta y muestra el resultado del envío.
  const registrar = async () => {
    const mensaje = validar();
    if (mensaje) {
      setError(mensaje);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      // [Registro de usuario] Async/Await - Espera la creación en SQLite antes de volver a la lista.
      await crearUsuario({
        nombreCompleto: nombreCompleto.trim(),
        usuario: usuario.trim(),
        correo: correo.trim(),
        rol,
        password,
      });
      // [Navegación - Stack] Cierra el formulario y vuelve a Gestión de usuarios al terminar el registro.
      navigation.goBack();
    } catch (e) {
      // [Registro de usuario] Feedback - Traduce errores de permisos, datos duplicados o contraseña.
      const msg = e?.message ?? '';
      if (msg === 'SIN_PERMISO_ADMIN') {
        setError('No tienes permisos de administrador.');
      } else if (msg === 'ROL_INVALIDO') {
        setError('El rol seleccionado no es válido.');
      } else if (msg === 'PASSWORD_REQUISITOS_INVALIDOS') {
        setError(MENSAJE_PASSWORD_REQUISITOS);
      } else if (msg.includes('UNIQUE')) {
        setError('El usuario o el correo ya están registrados.');
      } else {
        setError('No se pudo crear el usuario. Revisa los datos e inténtalo nuevamente.');
      }
    } finally {
      // [Registro de usuario] Estado - Detiene el indicador tanto si el guardado termina bien como si falla.
      setCargando(false);
    }
  };

  // [Registro de usuario] Vista - Presenta los campos, selección de rol, errores y botón de envío.
  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Nombre completo</Text>
        <TextInput
          style={estilos.input}
          value={nombreCompleto}
          onChangeText={setNombreCompleto}
          placeholder="Nombre completo"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="words"
        />

        <Text style={estilos.etiqueta}>Usuario</Text>
        <TextInput
          style={estilos.input}
          value={usuario}
          onChangeText={setUsuario}
          placeholder="Usuario"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          autoCorrect={false}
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

        <Text style={estilos.etiqueta}>Rol</Text>
        <View style={estilos.contenedorRoles}>
          {ROLES.map((r) => {
            const activo = rol === r;
            return (
              <Pressable
                key={r}
                style={[estilos.chip, activo && estilos.chipActivo]}
                onPress={() => setRol(r)}
              >
                <Text
                  style={[estilos.textoChip, activo && estilos.textoChipActivo]}
                >
                  {r}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={estilos.etiqueta}>Contraseña inicial</Text>
        <TextInput
          style={estilos.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 6 caracteres"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          secureTextEntry
        />
        <Text style={estilos.textoAyudaPassword}>{MENSAJE_PASSWORD_REQUISITOS}</Text>

        <Text style={estilos.etiqueta}>Confirmar contraseña</Text>
        <TextInput
          style={estilos.input}
          value={confirmacion}
          onChangeText={setConfirmacion}
          placeholder="Repite la contraseña"
          placeholderTextColor={COLORES.gris}
          autoCapitalize="none"
          secureTextEntry
        />

        {error ? (
          <View style={estilos.alertaError} accessibilityRole="alert">
            <Text style={estilos.textoError}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={[estilos.boton, cargando && estilos.botonDeshabilitado]}
          onPress={registrar}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color={COLORES.blanco} />
          ) : (
            <Text style={estilos.textoBoton}>Crear usuario</Text>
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
  textoAyudaPassword: {
    color: '#EAF4FB',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
  contenedorRoles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActivo: {
    backgroundColor: '#F4E6B1',
    borderColor: '#E3CF82',
  },
  textoChip: {
    color: COLORES.gris,
    fontSize: 13,
  },
  textoChipActivo: {
    color: COLORES.oscuro,
    fontWeight: '600',
  },
  alertaError: {
    marginTop: 16,
    backgroundColor: '#FCE8E6',
    borderWidth: 1,
    borderColor: '#E8B8B4',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  textoError: {
    color: '#9B2C27',
    fontSize: 13,
    lineHeight: 18,
  },
  boton: {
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
});
