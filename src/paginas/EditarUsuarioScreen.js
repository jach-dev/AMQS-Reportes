import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { obtenerPerfil } from '../services/perfil';
import {
  activarDesactivarUsuario,
  actualizarUsuario,
  resetearContrasenaUsuario,
} from '../services/usuarios';

// Datos y opciones constantes usados por la pantalla.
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

// Paleta de colores propia de esta pantalla.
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

// Función - Renderiza la pantalla EditarUsuarioScreen.
export default function EditarUsuarioScreen({ navigation, route }) {
  const { idUsuario, idActor } = route.params ?? {};
  const esTuCuenta = idUsuario === idActor;

  // Estados que controlan los datos y la interacción de esta pantalla.
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [rol, setRol] = useState(null);

  const [modalPassword, setModalPassword] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [cargandoReset, setCargandoReset] = useState(false);
  const [errorPassword, setErrorPassword] = useState(null);

  // Función - Realiza la acción cargar dentro de la pantalla.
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
        setUsuario(datos.usuario ?? '');
        setCorreo(datos.correo ?? '');
        setTelefono(datos.telefono ?? '');
        setRol(datos.rol ?? null);
      }
    } catch {
      setError('errorCarga');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // Efecto asociado al montaje o al foco de la pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // Función - Valida y guarda los cambios de la pantalla.
  const guardar = async () => {
    if (!nombreCompleto.trim()) {
      setError('Ingresa el nombre completo.');
      return;
    }
    if (usuario.trim().length < 3) {
      setError('El usuario debe tener al menos 3 caracteres.');
      return;
    }
    if (!correo.trim().includes('@')) {
      setError('Ingresa un correo válido.');
      return;
    }
    if (!rol) {
      setError('Selecciona un rol.');
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const cambios = {
        nombreCompleto: nombreCompleto.trim(),
        usuario: usuario.trim(),
        correo: correo.trim(),
        telefono: telefono.trim() || null,
      };
      if (!esTuCuenta) {
        cambios.rol = rol;
      }
      await actualizarUsuario(idUsuario, cambios);
      setMensaje('Cambios guardados correctamente.');
    } catch (e) {
      const msg = e?.message ?? '';
      if (msg === 'SIN_PERMISO_ADMIN') {
        setError('No tienes permisos de administrador.');
      } else if (msg === 'ROL_INVALIDO') {
        setError('El rol seleccionado no es válido.');
      } else if (msg.includes('UNIQUE')) {
        setError('El usuario o el correo ya están registrados.');
      } else {
        setError('No se pudieron guardar los cambios.');
      }
    } finally {
      setGuardando(false);
    }
  };

  // Función - Activa o desactiva la cuenta seleccionada.
  const alternarEstado = () => {
    if (esTuCuenta && perfil?.activo === 1) {
      Alert.alert('Acción no permitida', 'No puedes desactivar tu propia cuenta.');
      return;
    }
    Alert.alert(
      perfil?.activo === 1 ? 'Desactivar usuario' : 'Activar usuario',
      perfil?.activo === 1
        ? 'El usuario no podrá iniciar sesión mientras esté inactivo. ¿Continuar?'
        : 'El usuario podrá iniciar sesión nuevamente. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: perfil?.activo === 1 ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await activarDesactivarUsuario(idUsuario);
              await cargar();
              setMensaje(
                perfil?.activo === 1
                  ? 'Usuario desactivado.'
                  : 'Usuario activado.',
              );
            } catch (e) {
              setError(
                e?.message === 'SIN_PERMISO_ADMIN'
                  ? 'No tienes permisos de administrador.'
                  : 'No se pudo actualizar el estado.',
              );
            }
          },
        },
      ],
    );
  };

  // Función - Prepara el formulario para restablecer la contraseña.
  const abrirModalPassword = () => {
    setNuevaPassword('');
    setConfirmacion('');
    setErrorPassword(null);
    setModalPassword(true);
  };

  // Función - Valida y restablece la contraseña del usuario.
  const resetearPassword = async () => {
    if (nuevaPassword.length < 6) {
      setErrorPassword('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (nuevaPassword !== confirmacion) {
      setErrorPassword('Las contraseñas no coinciden.');
      return;
    }

    setCargandoReset(true);
    setErrorPassword(null);
    try {
      await resetearContrasenaUsuario(idUsuario, nuevaPassword);
      setModalPassword(false);
      setMensaje('Contraseña actualizada correctamente.');
    } catch (e) {
      setErrorPassword(
        e?.message === 'SIN_PERMISO_ADMIN'
          ? 'No tienes permisos de administrador.'
          : 'No se pudo actualizar la contraseña.',
      );
    } finally {
      setCargandoReset(false);
    }
  };

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.primario} />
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

  // Vista principal: compone el contenido que verá el usuario.
  return (
    <KeyboardAvoidingView
      style={estilos.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        {esTuCuenta ? (
          <Text style={estilos.notaCuenta}>Es tu propia cuenta</Text>
        ) : null}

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

        <Text style={estilos.etiqueta}>Teléfono</Text>
        <TextInput
          style={estilos.input}
          value={telefono}
          onChangeText={setTelefono}
          placeholder="Opcional"
          placeholderTextColor={COLORES.gris}
          keyboardType="phone-pad"
        />

        <Text style={estilos.etiqueta}>Rol</Text>
        {esTuCuenta ? (
          <Text style={estilos.notaCuenta}>
            No puedes cambiar el rol de tu propia cuenta.
          </Text>
        ) : null}
        <View style={estilos.contenedorRoles}>
          {ROLES.map((r) => {
            const activo = rol === r;
            const deshabilitado = esTuCuenta && perfil?.rol !== r;
            return (
              <Pressable
                key={r}
                disabled={esTuCuenta}
                style={[estilos.chip, activo && estilos.chipActivo, deshabilitado && estilos.chipDeshabilitado]}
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

        <Pressable style={estilos.botonSecundario} onPress={abrirModalPassword}>
          <Text style={estilos.textoBotonSecundario}>Resetear contraseña</Text>
        </Pressable>

        <Pressable
          style={[
            estilos.botonEstado,
            perfil?.activo === 1 ? estilos.botonDesactivar : estilos.botonActivar,
          ]}
          onPress={alternarEstado}
        >
          <Text style={estilos.textoBoton}>
            {perfil?.activo === 1 ? 'Desactivar usuario' : 'Activar usuario'}
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={modalPassword}
        transparent
        animationType="slide"
        onRequestClose={() => setModalPassword(false)}
      >
        <View style={estilos.mascaraModal}>
          <View style={estilos.contenedorModal}>
            <Text style={estilos.tituloModal}>Resetear contraseña</Text>
            <Text style={estilos.notaModal}>
              El usuario podrá iniciar sesión con la nueva contraseña.
            </Text>

            <Text style={estilos.etiqueta}>Nueva contraseña</Text>
            <TextInput
              style={estilos.input}
              value={nuevaPassword}
              onChangeText={setNuevaPassword}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={COLORES.gris}
            />

            <Text style={estilos.etiqueta}>Confirmar contraseña</Text>
            <TextInput
              style={estilos.input}
              value={confirmacion}
              onChangeText={setConfirmacion}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Repite la contraseña"
              placeholderTextColor={COLORES.gris}
            />

            {errorPassword ? (
              <Text style={estilos.textoError}>{errorPassword}</Text>
            ) : null}

            <Pressable
              style={[
                estilos.botonGuardar,
                cargandoReset && estilos.botonDeshabilitado,
              ]}
              onPress={resetearPassword}
              disabled={cargandoReset}
            >
              {cargandoReset ? (
                <ActivityIndicator color={COLORES.blanco} />
              ) : (
                <Text style={estilos.textoBoton}>Confirmar nuevo contraseña</Text>
              )}
            </Pressable>
            <Pressable
              style={estilos.botonCancelar}
              onPress={() => setModalPassword(false)}
            >
              <Text style={estilos.textoBotonSecundario}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// Estilos visuales de la pantalla.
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
  notaCuenta: {
    color: COLORES.secundario,
    fontSize: 12,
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
  chipDeshabilitado: {
    opacity: 0.4,
  },
  textoChip: {
    color: COLORES.gris,
    fontSize: 13,
  },
  textoChipActivo: {
    color: COLORES.oscuro,
    fontWeight: '600',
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
  botonSecundario: {
    marginTop: 12,
    backgroundColor: '#F4E6B1',
    borderWidth: 1,
    borderColor: '#E3CF82',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonSecundario: {
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  botonEstado: {
    marginTop: 12,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDesactivar: {
    backgroundColor: COLORES.rojo,
  },
  botonActivar: {
    backgroundColor: COLORES.verde,
  },
  mascaraModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  contenedorModal: {
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 20,
  },
  tituloModal: {
    color: COLORES.oscuro,
    fontSize: 18,
    fontWeight: '700',
  },
  notaModal: {
    color: COLORES.gris,
    fontSize: 13,
    marginTop: 6,
  },
  botonCancelar: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 10,
  },
});
