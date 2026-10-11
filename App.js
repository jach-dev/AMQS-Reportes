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
import { AMQSDatabaseProvider } from './src/db/db';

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
import OpcionesScreen from './src/paginas/OpcionesScreen';
import PerfilScreen from './src/paginas/PerfilScreen';
import RecuperarNuevaScreen from './src/paginas/RecuperarNuevaScreen';
import RecuperarSolicitarScreen from './src/paginas/RecuperarSolicitarScreen';
import RecuperarVerificarScreen from './src/paginas/RecuperarVerificarScreen';
import RegistroUsuarioScreen from './src/paginas/RegistroUsuarioScreen';
import UbicacionScreen from './src/paginas/UbicacionScreen';

const Stack = createNativeStackNavigator();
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
  const irAlPerfil = () => {
    const rutas = navigation.getState?.()?.routeNames ?? [];
    if (rutas.includes('Perfil')) {
      navigation.navigate('Perfil');
    } else {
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

function AuthStack() {
  // [Login] Navegación - Login es la ruta inicial cuando Raiz no encuentra una sesión.
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      {/* [Recuperación de contraseña] Navegación - Registra las pantallas para solicitar, verificar y cambiar la clave. */}
      <Stack.Screen name="RecuperarSolicitar" component={RecuperarSolicitarScreen} />
      <Stack.Screen name="RecuperarVerificar" component={RecuperarVerificarScreen} />
      <Stack.Screen name="RecuperarNueva" component={RecuperarNuevaScreen} />
    </Stack.Navigator>
  );
}

function MainTabs({ usuario, revisionPerfil, onCerrarSesion }) {
  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#034B7D' },
        headerTintColor: COLORES.blanco,
        headerTitleStyle: { color: COLORES.blanco },
        headerRight: () => <AvatarHeader usuario={usuario} navigation={navigation} />,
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
        {({ navigation }) => <NuevaIncidenciaScreen navigation={navigation} />}
      </Tab.Screen>
      <Tab.Screen
        name="Incidencias"
        options={{
          title: 'Incidencias',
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
  // [Usuario / Perfil] Estado - Fuerza a Mi perfil a recargarse al regresar de edición.
  const [revisionPerfil, setRevisionPerfil] = useState(0);
  // [Usuario / Perfil] Función - Notifica a la pestaña Perfil que sus datos cambiaron.
  const notificarPerfilActualizado = () => setRevisionPerfil((revision) => revision + 1);

  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#034B7D' },
        headerTintColor: COLORES.blanco,
        headerTitleStyle: { color: COLORES.blanco },
        contentStyle: { backgroundColor: COLORES.primario },
        headerRight: () => <AvatarHeader usuario={usuario} navigation={navigation} />,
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
        {({ navigation }) => <DetalleIncidenciaScreen navigation={navigation} />}
      </Stack.Screen>
      <Stack.Screen name="CambiarEstado" options={{ title: 'Cambiar estado' }}>
        {({ navigation }) => <CambiarEstadoScreen navigation={navigation} />}
      </Stack.Screen>
      <Stack.Screen name="Ubicacion" options={{ title: 'Ubicación' }}>
        {({ navigation }) => <UbicacionScreen navigation={navigation} />}
      </Stack.Screen>
      <Stack.Screen name="EditarPerfil" options={{ title: 'Editar perfil' }}>
        {/* [Usuario / Perfil] Navegación - Proporciona acceso al perfil y callbacks para sincronizar los cambios. */}
        {({ navigation }) => (
          <EditarPerfilScreen
            navigation={navigation}
            idUsuario={usuario.id}
            onSesionActualizada={onSesionActualizada}
            onPerfilActualizado={notificarPerfilActualizado}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="CambiarContrasena" options={{ title: 'Cambiar mi contraseña' }}>
        {/* [Actualización de contraseña] Navegación - Entrega el ID de la sesión al formulario de cambio. */}
        {() => <CambiarContrasenaScreen idUsuario={usuario.id} />}
      </Stack.Screen>
      <Stack.Screen name="Opciones" options={{ title: 'Opciones' }}>
        {() => <OpcionesScreen idUsuario={usuario.id} />}
      </Stack.Screen>
      {/* [Registro de usuario] Acceso - La ruta de creación solo existe para administradores. */}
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
