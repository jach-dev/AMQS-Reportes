import 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { AMQSDatabaseProvider } from './src/db/db';
import { cerrarSesion, leerSesion } from './src/services/sesion';
import { esAdmin } from './src/services/roles';

import EditarUsuarioScreen from './src/paginas/EditarUsuarioScreen';
import GestionUsuariosScreen from './src/paginas/GestionUsuariosScreen';
import LoginScreen from './src/paginas/LoginScreen';
import RecuperarNuevaScreen from './src/paginas/RecuperarNuevaScreen';
import RecuperarSolicitarScreen from './src/paginas/RecuperarSolicitarScreen';
import RecuperarVerificarScreen from './src/paginas/RecuperarVerificarScreen';
import RegistroUsuarioScreen from './src/paginas/RegistroUsuarioScreen';
import SplashScreen from './src/paginas/SplashScreen';

const Stack = createNativeStackNavigator();
const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1A1A1A',
};

function AuthStack({ onSesionIniciada }) {
  return (
    <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} initialParams={{ onSesionIniciada }} />
      <Stack.Screen name="Login" component={LoginScreen} initialParams={{ onSesionIniciada }} />
      <Stack.Screen name="RecuperarSolicitar" component={RecuperarSolicitarScreen} />
      <Stack.Screen name="RecuperarVerificar" component={RecuperarVerificarScreen} />
      <Stack.Screen name="RecuperarNueva" component={RecuperarNuevaScreen} />
    </Stack.Navigator>
  );
}

function MainProvisional({ sesion, onCerrarSesion, navigation }) {
  const usuario = sesion?.usuario ?? null;
  const admin = esAdmin(usuario?.rol);

  const salir = async () => {
    try {
      await cerrarSesion();
    } finally {
      onCerrarSesion();
    }
  };

  return (
    <SafeAreaView style={estilos.safeArea}>
      <View style={estilos.main}>
        <Text style={estilos.tituloMain}>Sesión iniciada</Text>
        <Text style={estilos.usuarioMain}>{usuario?.usuario ?? ''}</Text>
        <Text style={estilos.rolMain}>{usuario?.rol ?? ''}</Text>
        <Text style={estilos.notaMain}>
          El módulo principal (MainTabs + Drawer) se construye en la Parte 8.
        </Text>
        {admin ? (
          <Pressable
            style={estilos.botonGestion}
            onPress={() => navigation.navigate('GestionUsuarios')}
          >
            <Text style={estilos.textoBotonGestion}>Gestión de usuarios</Text>
          </Pressable>
        ) : null}
        <Pressable style={estilos.botonSalir} onPress={salir}>
          <Text style={estilos.textoBotonSalir}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function MainStack({ sesion, onCerrarSesion }) {
  const usuario = sesion?.usuario ?? {};

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORES.oscuro },
        headerTintColor: COLORES.blanco,
        headerTitleStyle: { color: COLORES.blanco },
        contentStyle: { backgroundColor: COLORES.oscuro },
      }}
    >
      <Stack.Screen name="Menu" options={{ headerShown: false }}>
        {({ navigation }) => (
          <MainProvisional
            sesion={sesion}
            onCerrarSesion={onCerrarSesion}
            navigation={navigation}
          />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="GestionUsuarios"
        options={{ title: 'Gestión de usuarios' }}
      >
        {({ navigation }) => (
          <GestionUsuariosScreen
            navigation={navigation}
            rol={usuario.rol}
            idActor={usuario.id}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="RegistroUsuario" options={{ title: 'Nuevo usuario' }}>
        {({ navigation }) => <RegistroUsuarioScreen navigation={navigation} />}
      </Stack.Screen>
      <Stack.Screen name="EditarUsuario" options={{ title: 'Editar usuario' }}>
        {({ navigation, route }) => (
          <EditarUsuarioScreen navigation={navigation} route={route} />
        )}
      </Stack.Screen>
    </Stack.Navigator>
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
        <ActivityIndicator size="large" color={COLORES.primario} />
        <Text style={estilos.textoComprobando}>Cargando AMQS Reportes...</Text>
      </View>
    );
  }

  if (sesion) {
    return <MainStack sesion={sesion} onCerrarSesion={() => setSesion(null)} />;
  }

  return <AuthStack onSesionIniciada={(nuevaSesion) => setSesion(nuevaSesion)} />;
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
    backgroundColor: COLORES.oscuro,
  },
  comprobando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.oscuro,
  },
  textoComprobando: {
    marginTop: 12,
    color: COLORES.blanco,
    fontSize: 14,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORES.oscuro,
  },
  main: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  tituloMain: {
    color: COLORES.blanco,
    fontSize: 22,
    fontWeight: '700',
  },
  usuarioMain: {
    marginTop: 8,
    color: COLORES.secundario,
    fontSize: 16,
    fontWeight: '600',
  },
  rolMain: {
    marginTop: 4,
    color: COLORES.blanco,
    fontSize: 14,
  },
  notaMain: {
    marginTop: 24,
    color: COLORES.blanco,
    fontSize: 13,
    textAlign: 'center',
    opacity: 0.7,
  },
  botonSalir: {
    marginTop: 32,
    backgroundColor: COLORES.rojo,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  textoBotonSalir: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
  botonGestion: {
    marginTop: 24,
    backgroundColor: COLORES.primario,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  textoBotonGestion: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});