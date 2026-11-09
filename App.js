import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { actualizarSesion, cerrarSesion, leerSesion } from './src/services/sesion';
import { esAdmin } from './src/services/roles';
import { SesionProvider } from './src/contexto/SesionContext';
import { NotificacionesProvider } from './src/contexto/NotificacionesContext';
import { AMQSDatabaseProvider } from './src/db/db';
import {
  asegurarPermisoNotificaciones,
  configurarManejadorNotificaciones,
  prepararCanalNotificaciones,
} from './src/services/notificaciones';

import BotonNotificaciones from './src/componentes/BotonNotificaciones';
import CambiarEstadoScreen from './src/paginas/CambiarEstadoScreen';
import CambiarContrasenaScreen from './src/paginas/CambiarContrasenaScreen';
import DetalleIncidenciaScreen from './src/paginas/DetalleIncidenciaScreen';
import EditarPerfilScreen from './src/paginas/EditarPerfilScreen';
import EditarUsuarioScreen from './src/paginas/EditarUsuarioScreen';
import GestionUsuariosScreen from './src/paginas/GestionUsuariosScreen';
import InicioScreen from './src/paginas/InicioScreen';
import ListadoIncidenciasScreen from './src/paginas/ListadoIncidenciasScreen';
import LoginScreen from './src/paginas/LoginScreen';
import NuevaIncidenciaScreen from './src/paginas/NuevaIncidenciaScreen';
import NotificacionesScreen from './src/paginas/NotificacionesScreen';
import OpcionesScreen from './src/paginas/OpcionesScreen';
import PerfilScreen from './src/paginas/PerfilScreen';
import RecuperarNuevaScreen from './src/paginas/RecuperarNuevaScreen';
import RecuperarSolicitarScreen from './src/paginas/RecuperarSolicitarScreen';
import RecuperarVerificarScreen from './src/paginas/RecuperarVerificarScreen';
import RegistroUsuarioScreen from './src/paginas/RegistroUsuarioScreen';
import UbicacionScreen from './src/paginas/UbicacionScreen';

// [Notificaciones] Configuración - Deja listo el manejador antes de montar la navegación.
configurarManejadorNotificaciones();

// [Navegación - Stack] Crea el navegador de pantallas apiladas para Login y páginas secundarias.
const Stack = createNativeStackNavigator();
// [Navegación - Tab] Crea la barra inferior con las secciones principales autenticadas.
const Tab = createBottomTabNavigator();

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  blanco: '#FFFFFF',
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

function AvatarHeader({ usuario, navigation }) {
  const iniciales = inicialesDe(usuario?.nombreCompleto || usuario?.usuario);
  // [Navegación - Tab] Si Perfil es una ruta directa del navegador actual, cambia a esa pestaña.
  const irAlPerfil = () => {
    const rutas = navigation.getState?.()?.routeNames ?? [];
    if (rutas.includes('Perfil')) {
      navigation.navigate('Perfil');
    } else {
      // [Navegación - Stack] Desde una pantalla secundaria, entra a Principal y selecciona la pestaña Perfil.
      navigation.navigate('Principal', { screen: 'Perfil' });
    }
  };
  return (
    <Pressable
      onPress={irAlPerfil}
      style={estilos.pressableAvatar}
      accessibilityRole="button"
      accessibilityLabel="Abrir Mi perfil"
    >
      {usuario?.fotoPerfil ? (
        <Image source={{ uri: usuario.fotoPerfil }} style={estilos.imagenAvatar} />
      ) : (
        <Text style={estilos.textoAvatar}>{iniciales || 'U'}</Text>
      )}
    </Pressable>
  );
}

// [Notificaciones] Vista - Agrupa la campana y el avatar en el encabezado.
function AccionesHeader({ usuario, navigation }) {
  return (
    <View style={estilos.accionesHeader}>
      <BotonNotificaciones navigation={navigation} />
      <AvatarHeader usuario={usuario} navigation={navigation} />
    </View>
  );
}

function AuthStack() {
  // [Navegación - Stack] Login es la ruta inicial; recuperación avanza por pantallas apiladas.
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      {/* [Navegación - Stack] [Recuperación de contraseña] Registra solicitud, verificación y nueva contraseña. */}
      <Stack.Screen name="RecuperarSolicitar" component={RecuperarSolicitarScreen} />
      <Stack.Screen name="RecuperarVerificar" component={RecuperarVerificarScreen} />
      <Stack.Screen name="RecuperarNueva" component={RecuperarNuevaScreen} />
    </Stack.Navigator>
  );
}

function MainTabs({ usuario, revisionPerfil, onCerrarSesion }) {
  // [Navegación - Tab] Agrupa las secciones principales; Gestión de usuarios aparece solo para administradores.
  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#034B7D' },
        headerTintColor: COLORES.blanco,
        headerTitleAlign: 'center',
        headerTitleStyle: { color: COLORES.blanco, fontSize: 20, fontWeight: '700' },
        headerRight: () => <AccionesHeader usuario={usuario} navigation={navigation} />,
        tabBarStyle: {
          backgroundColor: '#034B7D',
          borderTopColor: '#023A61',
        },
        tabBarActiveTintColor: COLORES.secundario,
        tabBarInactiveTintColor: '#DCEAF5',
      })}
    >
      <Tab.Screen
        name="Inicio"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
        }}
      >
        {({ navigation }) => (
          <InicioScreen navigation={navigation} rol={usuario.rol} usuario={usuario} />
        )}
      </Tab.Screen>
      <Tab.Screen
        name="NuevaIncidencia"
        options={{
          title: 'Nueva incidencia',
          tabBarLabel: 'Nueva',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle" size={size} color={color} />
          ),
        }}
      >
        {({ navigation }) => <NuevaIncidenciaScreen navigation={navigation} usuario={usuario} />}
      </Tab.Screen>
      <Tab.Screen
        name="Incidencias"
        options={{
          title: 'Lista de incidencias',
          tabBarLabel: 'Lista',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} />,
        }}
      >
        {({ navigation }) => <ListadoIncidenciasScreen navigation={navigation} />}
      </Tab.Screen>
      <Tab.Screen
        name="Perfil"
        options={{
          title: 'Mi perfil',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      >
        {({ navigation }) => (
          <PerfilScreen
            key={revisionPerfil}
            navigation={navigation}
            usuario={usuario}
            onCerrarSesion={onCerrarSesion}
          />
        )}
      </Tab.Screen>
      {esAdmin(usuario?.rol) ? (
        <Tab.Screen
          name="GestionUsuarios"
          options={{
            title: 'Gestión de usuarios',
            tabBarLabel: 'Usuarios',
            tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} />,
          }}
        >
          {({ navigation }) => (
            <GestionUsuariosScreen navigation={navigation} rol={usuario.rol} idActor={usuario.id} />
          )}
        </Tab.Screen>
      ) : null}
    </Tab.Navigator>
  );
}

function AppStack({ usuario, onCerrarSesion, onSesionActualizada }) {
  // [Navegación - Stack] Contiene las pestañas principales y las pantallas secundarias autenticadas.
  // [Usuario / Perfil] Estado - Fuerza a Mi perfil a recargarse al regresar de edición.
  const [revisionPerfil, setRevisionPerfil] = useState(0);
  // [Usuario / Perfil] Función - Notifica a la pestaña Perfil que sus datos cambiaron.
  const notificarPerfilActualizado = () => setRevisionPerfil((revision) => revision + 1);

  return (
    <NotificacionesProvider usuarioId={usuario?.id}>
      <Stack.Navigator
        screenOptions={({ navigation }) => ({
          headerStyle: { backgroundColor: '#034B7D' },
          headerTintColor: COLORES.blanco,
          headerTitleAlign: 'center',
          headerTitleStyle: { color: COLORES.blanco, fontSize: 20, fontWeight: '700' },
          contentStyle: { backgroundColor: COLORES.primario },
          headerRight: () => <AccionesHeader usuario={usuario} navigation={navigation} />,
        })}
      >
      <Stack.Screen name="Principal" options={{ headerShown: false }}>
        {() => (
          <MainTabs
            usuario={usuario}
            revisionPerfil={revisionPerfil}
            onCerrarSesion={onCerrarSesion}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="DetalleIncidencia" options={{ title: 'Detalle de incidencia' }}>
        {({ navigation, route }) => <DetalleIncidenciaScreen navigation={navigation} route={route} usuario={usuario} />}
      </Stack.Screen>
      <Stack.Screen name="CambiarEstado" options={{ title: 'Cambiar estado' }}>
        {({ navigation, route }) => <CambiarEstadoScreen navigation={navigation} route={route} usuario={usuario} />}
      </Stack.Screen>
      <Stack.Screen name="Ubicacion" options={{ title: 'Ubicación' }}>
        {({ navigation, route }) => <UbicacionScreen navigation={navigation} route={route} />}
      </Stack.Screen>
      <Stack.Screen name="EditarPerfil" options={{ title: 'Editar perfil' }}>
        {/* [Navegación - Stack] [Usuario / Perfil] Abre la edición y conecta los callbacks de sincronización. */}
        {({ navigation }) => (
          <EditarPerfilScreen
            navigation={navigation}
            idUsuario={usuario.id}
            onSesionActualizada={onSesionActualizada}
            onPerfilActualizado={notificarPerfilActualizado}
          />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="CambiarContrasena"
        options={{
          title: 'Cambiar mi contraseña',
          headerTitleStyle: { color: COLORES.blanco, fontSize: 16, fontWeight: '700' },
        }}
      >
        {/* [Navegación - Stack] [Actualización de contraseña] Abre el formulario con el ID de la sesión. */}
        {() => <CambiarContrasenaScreen idUsuario={usuario.id} />}
      </Stack.Screen>
      <Stack.Screen name="Opciones" options={{ title: 'Opciones' }}>
        {() => <OpcionesScreen idUsuario={usuario.id} />}
      </Stack.Screen>
      <Stack.Screen name="Notificaciones" options={{ title: 'Notificaciones' }}>
        {({ navigation }) => (
          <NotificacionesScreen navigation={navigation} idUsuario={usuario.id} />
        )}
      </Stack.Screen>
      {/* [Navegación - Stack] [Registro de usuario] Las rutas administrativas solo se registran para administradores. */}
      {esAdmin(usuario?.rol) ? (
        <>
          <Stack.Screen name="RegistroUsuario" options={{ title: 'Nuevo usuario' }}>
            {({ navigation }) => <RegistroUsuarioScreen navigation={navigation} />}
          </Stack.Screen>
          <Stack.Screen name="EditarUsuario" options={{ title: 'Editar usuario' }}>
            {({ navigation, route }) => (
              <EditarUsuarioScreen navigation={navigation} route={route} />
            )}
          </Stack.Screen>
        </>
      ) : null}
      </Stack.Navigator>
    </NotificacionesProvider>
  );
}

function Raiz() {
  // [Gestión de sesión] Estado - Conserva la sesión leída y si la validación inicial sigue en curso.
  const [sesion, setSesion] = useState(null);
  const [comprobando, setComprobando] = useState(true);

  // [Gestión de sesión] useEffect - Lee AsyncStorage una vez al iniciar y cancela actualizaciones al desmontarse.
  useEffect(() => {
    let activo = true;
    // [Gestión de sesión] Promesa - then/catch/finally resuelven la lectura y finalizan la vista de arranque.
    leerSesion()
      .then((guardada) => {
        if (activo) setSesion(guardada);
      })
      .catch(() => {
        if (activo) setSesion(null);
      })
      .finally(() => {
        if (activo) setComprobando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  if (comprobando) {
    return (
      <View style={estilos.comprobando}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  if (sesion) {
    // [Gestión de sesión] Sesión existente - Abre la app autenticada cuando hay una sesión guardada.
    return (
      <AppStack
        usuario={sesion.usuario ?? {}}
        onCerrarSesion={async () => {
          // [Gestión de sesión] Async/Await - Borra AsyncStorage y después retira la sesión del estado de Raiz.
          try {
            await cerrarSesion();
          } finally {
            setSesion(null);
          }
        }}
        onSesionActualizada={async (camposUsuario = {}) => {
          // [Gestión de sesión] [Usuario / Perfil] Async/Await - Persiste cambios del perfil y actualiza el estado visible.
          const nueva = await actualizarSesion(camposUsuario);
          if (nueva) setSesion(nueva);
        }}
      />
    );
  }

  // [Login] [Gestión de sesión] Sin sesión - Muestra AuthStack y recibe el callback cuando Login autentica al usuario.
  return (
    <SesionProvider onSesionIniciada={(nuevaSesion) => setSesion(nuevaSesion)}>
      <AuthStack />
    </SesionProvider>
  );
}

export default function App() {
  // [Notificaciones] useEffect - Prepara el canal y pide el permiso en cada apertura de la app.
  useEffect(() => {
    let activo = true;

    // [Notificaciones] Retraso - Deja que la actividad esté lista para poder mostrar el diálogo del sistema.
    const temporizador = setTimeout(async () => {
      await prepararCanalNotificaciones();
      if (activo) await asegurarPermisoNotificaciones();
    }, 800);

    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, []);

  return (
    <GestureHandlerRootView style={estilos.flex}>
      <SafeAreaProvider>
        <AMQSDatabaseProvider>
          <NavigationContainer>
            <StatusBar style="light" />
            <Raiz />
          </NavigationContainer>
        </AMQSDatabaseProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const estilos = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORES.primario,
  },
  comprobando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.primario,
  },
  accionesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 4,
  },
  pressableAvatar: {
    marginRight: 12,
  },
  imagenAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 0.75,
    borderColor: 'rgba(0, 0, 0, 0.3)',
  },
  textoAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORES.primario,
    borderWidth: 0.75,
    borderColor: 'rgba(0, 0, 0, 0.3)',
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
  },
});
