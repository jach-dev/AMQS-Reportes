import 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DrawerActions, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator, DrawerItem, DrawerItemList } from '@react-navigation/drawer';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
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
const Drawer = createDrawerNavigator();

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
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
  return (
    <Pressable
      onPress={() => navigation.navigate('Menu', { screen: 'Perfil' })}
      style={estilos.pressableAvatar}
    >
      {usuario?.fotoPerfil ? (
        <Image source={{ uri: usuario.fotoPerfil }} style={estilos.imagenAvatar} />
      ) : (
        <Text style={estilos.textoAvatar}>{iniciales || 'U'}</Text>
      )}
    </Pressable>
  );
}

function BotonMenu({ navigation }) {
  return (
    <Pressable
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      style={estilos.botonMenu}
    >
      <Ionicons name="menu" size={24} color={COLORES.blanco} />
    </Pressable>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="RecuperarSolicitar" component={RecuperarSolicitarScreen} />
      <Stack.Screen name="RecuperarVerificar" component={RecuperarVerificarScreen} />
      <Stack.Screen name="RecuperarNueva" component={RecuperarNuevaScreen} />
    </Stack.Navigator>
  );
}

function IncidenciasStack({ usuario }) {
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
      <Stack.Screen
        name="ListadoIncidencias"
        options={({ navigation }) => ({
          title: 'Incidencias',
          headerLeft: () => <BotonMenu navigation={navigation} />,
        })}
      >
        {({ navigation }) => <ListadoIncidenciasScreen navigation={navigation} />}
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
    </Stack.Navigator>
  );
}

function PerfilStack({ usuario, onSesionActualizada }) {
  const [revisionPerfil, setRevisionPerfil] = useState(0);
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
      <Stack.Screen
        name="MiPerfil"
        options={({ navigation }) => ({
          title: 'Mi perfil',
          headerLeft: () => <BotonMenu navigation={navigation} />,
        })}
      >
        {({ navigation }) => (
          <PerfilScreen
            key={revisionPerfil}
            navigation={navigation}
            usuario={usuario}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="EditarPerfil" options={{ title: 'Editar perfil' }}>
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
        {() => <CambiarContrasenaScreen idUsuario={usuario.id} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function MainTabs({ usuario, onSesionActualizada }) {
  return (
    <Tab.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#034B7D' },
        headerTintColor: COLORES.blanco,
        headerTitleStyle: { color: COLORES.blanco },
        headerLeft: () => <BotonMenu navigation={navigation} />,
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
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} />,
        }}
      >
        {() => <IncidenciasStack usuario={usuario} />}
      </Tab.Screen>
      <Tab.Screen
        name="Perfil"
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      >
        {() => (
          <PerfilStack usuario={usuario} onSesionActualizada={onSesionActualizada} />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function ContenidoDrawer({ navigation, usuario, onSalir, ...otras }) {
  return (
    <SafeAreaView style={estilos.drawerContenido}>
      <View style={estilos.bloqueUsuario}>
        {usuario?.fotoPerfil ? (
          <Image source={{ uri: usuario.fotoPerfil }} style={estilos.avatarDrawer} />
        ) : (
          <View style={estilos.avatarDrawer}>
            <Text style={estilos.textoAvatarDrawer}>
              {inicialesDe(usuario?.nombreCompleto || usuario?.usuario) || 'U'}
            </Text>
          </View>
        )}
        <Text style={estilos.nombreUsuario}>{usuario?.nombreCompleto || usuario?.usuario}</Text>
        <Text style={estilos.rolUsuario}>{usuario?.rol ?? ''}</Text>
      </View>

      <DrawerItemList {...otras} />

      <DrawerItem
        label="Perfil"
        icon={({ color, size }) => <Ionicons name="person" size={size} color={color} />}
        inactiveTintColor={COLORES.blanco}
        onPress={() => {
          navigation.navigate('Menu', { screen: 'Perfil' });
          navigation.closeDrawer();
        }}
        style={estilos.itemPerfil}
      />
      <DrawerItem
        label="Cerrar sesión"
        icon={({ color, size }) => (
          <Ionicons name="log-out-outline" size={size} color={color} />
        )}
        inactiveTintColor={COLORES.blanco}
        onPress={onSalir}
      />
    </SafeAreaView>
  );
}

function AppDrawer({ usuario, onCerrarSesion, onSesionActualizada }) {
  const admin = esAdmin(usuario?.rol);

  const salir = async () => {
    try {
      await cerrarSesion();
    } finally {
      onCerrarSesion();
    }
  };

  return (
    <Drawer.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#034B7D' },
        headerTintColor: COLORES.blanco,
        headerTitleStyle: { color: COLORES.blanco },
        headerRight: () => <AvatarHeader usuario={usuario} navigation={navigation} />,
        drawerStyle: { backgroundColor: COLORES.primario },
        drawerActiveTintColor: COLORES.blanco,
        drawerActiveBackgroundColor: COLORES.primario,
        drawerInactiveTintColor: COLORES.blanco,
      })}
      drawerContent={(props) => (
        <ContenidoDrawer {...props} usuario={usuario} onSalir={salir} />
      )}
    >
      <Drawer.Screen
        name="Menu"
        options={{
          title: 'Inicio',
          headerShown: false,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      >
        {() => (
          <MainTabs usuario={usuario} onSesionActualizada={onSesionActualizada} />
        )}
      </Drawer.Screen>

      <Drawer.Screen
        name="Opciones"
        options={{
          title: 'Opciones',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      >
        {() => <OpcionesScreen idUsuario={usuario.id} />}
      </Drawer.Screen>

      {admin ? (
        <>
          <Drawer.Screen
            name="GestionUsuarios"
            options={{
              title: 'Gestión de usuarios',
              drawerIcon: ({ color, size }) => (
                <Ionicons name="people-outline" size={size} color={color} />
              ),
            }}
          >
            {({ navigation }) => (
              <GestionUsuariosScreen
                navigation={navigation}
                rol={usuario.rol}
                idActor={usuario.id}
              />
            )}
          </Drawer.Screen>
          <Drawer.Screen
            name="RegistroUsuario"
            options={{
              title: 'Nuevo usuario',
              drawerItemStyle: { display: 'none' },
            }}
          >
            {({ navigation }) => <RegistroUsuarioScreen navigation={navigation} />}
          </Drawer.Screen>
          <Drawer.Screen
            name="EditarUsuario"
            options={{
              title: 'Editar usuario',
              drawerItemStyle: { display: 'none' },
            }}
          >
            {({ navigation, route }) => (
              <EditarUsuarioScreen navigation={navigation} route={route} />
            )}
          </Drawer.Screen>
        </>
      ) : null}
    </Drawer.Navigator>
  );
}

function Raiz() {
  const [sesion, setSesion] = useState(null);
  const [comprobando, setComprobando] = useState(true);

  useEffect(() => {
    let activo = true;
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
    return (
      <AppDrawer
        usuario={sesion.usuario ?? {}}
        onCerrarSesion={() => setSesion(null)}
        onSesionActualizada={async (camposUsuario = {}) => {
          const nueva = await actualizarSesion(camposUsuario);
          if (nueva) setSesion(nueva);
        }}
      />
    );
  }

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
  botonMenu: {
    marginLeft: 12,
    padding: 4,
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
  drawerContenido: {
    flex: 1,
    backgroundColor: COLORES.primario,
  },
  bloqueUsuario: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde,
    backgroundColor: '#034B7D',
  },
  avatarDrawer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORES.primario,
    borderWidth: 0.75,
    borderColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAvatarDrawer: {
    color: COLORES.blanco,
    fontSize: 20,
    fontWeight: '700',
  },
  nombreUsuario: {
    marginTop: 10,
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '600',
  },
  rolUsuario: {
    marginTop: 2,
    color: COLORES.secundario,
    fontSize: 13,
    textTransform: 'capitalize',
  },
  itemPerfil: {
    marginTop: 4,
  },
});
