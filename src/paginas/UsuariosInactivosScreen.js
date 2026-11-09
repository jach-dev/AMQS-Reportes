import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import TarjetaUsuario from '../componentes/TarjetaUsuario';
import { listarUsuarios } from '../services/usuarios';

const COLORES = {
  blanco: '#FFFFFF',
  fondo: '#0565A9',
};

// [Gestión de usuarios] Vista - Listado dedicado a las cuentas desactivadas.
export default function UsuariosInactivosScreen({ navigation, idActor }) {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);

  // [Gestión de usuarios] Función 1 - Recarga en silencio; el spinner solo aparece en la primera carga.
  const cargar = useCallback(async () => {
    setError(null);
    try {
      const datos = await listarUsuarios({ soloInactivos: true });
      setUsuarios(datos);
    } catch (e) {
      setError(
        e?.message === 'SIN_PERMISO_ADMIN'
          ? 'No tienes permisos de administrador.'
          : 'No se pudieron cargar los usuarios inactivos.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Gestión de usuarios] Función 2 - Solo el gesto manual de jalar muestra el indicador.
  const refrescarManual = useCallback(async () => {
    setRefrescando(true);
    try {
      await cargar();
    } finally {
      setRefrescando(false);
    }
  }, [cargar]);

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={usuarios}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={estilos.contenidoLista}
        refreshing={refrescando}
        onRefresh={refrescarManual}
        ListEmptyComponent={
          <Text style={[estilos.textoCentro, estilos.textoVacio]}>
            No hay usuarios inactivos.
          </Text>
        }
        renderItem={({ item }) => (
          <TarjetaUsuario usuario={item} navigation={navigation} idActor={idActor} />
        )}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORES.fondo,
  },
  contenidoLista: {
    padding: 16,
    gap: 12,
  },
  textoCentro: {
    color: COLORES.blanco,
    fontSize: 14,
    textAlign: 'center',
  },
  textoVacio: {
    marginTop: 40,
  },
});
