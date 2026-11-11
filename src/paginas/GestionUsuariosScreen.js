import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import TarjetaUsuario from '../componentes/TarjetaUsuario';
import { listarUsuarios } from '../services/usuarios';
import { esAdmin } from '../services/roles';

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

export default function GestionUsuariosScreen({ navigation, rol, idActor }) {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);
  const [filtroRol, setFiltroRol] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const sinPermiso = !esAdmin(rol);

  // [Gestión de usuarios] Función 1 - Recarga en silencio; el spinner solo aparece en la primera carga.
  const cargar = useCallback(async () => {
    setError(null);
    try {
      const datos = await listarUsuarios({ rol: filtroRol, busqueda });
      setUsuarios(datos);
    } catch (e) {
      setError(e?.message === 'SIN_PERMISO_ADMIN' ? 'sinPermiso' : 'errorCarga');
    } finally {
      setCargando(false);
    }
  }, [filtroRol, busqueda]);

  useFocusEffect(
    useCallback(() => {
      if (!sinPermiso) {
        cargar();
      }
    }, [cargar, sinPermiso]),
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

  if (sinPermiso) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>
          No tienes permisos de administrador para gestionar usuarios.
        </Text>
      </View>
    );
  }

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.barraSuperior}>
        {/* [Navegación - Stack] [Registro de usuario] Abre el formulario para crear una cuenta nueva. */}
        <Pressable
          style={estilos.botonNuevo}
          onPress={() => navigation.navigate('RegistroUsuario')}
        >
          <Text style={estilos.textoBotonNuevo}>+ Nuevo usuario</Text>
        </Pressable>
        {/* [Navegación - Stack] [Gestión de usuarios] Abre la página con los usuarios inactivos. */}
        <Pressable
          style={estilos.botonInactivos}
          onPress={() => navigation.navigate('UsuariosInactivos')}
        >
          <Text style={estilos.textoBotonInactivos}>Ver inactivos</Text>
        </Pressable>
      </View>

      <TextInput
        style={estilos.busqueda}
        placeholder="Buscar por nombre, usuario o correo..."
        placeholderTextColor={COLORES.gris}
        value={busqueda}
        onChangeText={setBusqueda}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={estilos.scrollFiltros}
        contentContainerStyle={estilos.contenedorFiltros}
      >
        {[null, ...ROLES].map((r) => {
          const activo = filtroRol === r;
          const etiqueta = r === null ? 'Todos' : r;
          return (
            <Pressable
              key={etiqueta}
              style={[estilos.chip, activo && estilos.chipActivo]}
              onPress={() => setFiltroRol(r)}
            >
              <Text
                style={[estilos.textoChip, activo && estilos.textoChipActivo]}
              >
                {etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {cargando ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={COLORES.blanco} />
        </View>
      ) : error ? (
        <View style={estilos.centro}>
          <Text style={estilos.textoCentro}>
            {error === 'sinPermiso'
              ? 'No tienes permisos de administrador.'
              : 'No se pudieron cargar los usuarios.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={usuarios}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={estilos.contenidoLista}
          refreshing={refrescando}
          onRefresh={refrescarManual}
          ListEmptyComponent={
            <Text style={[estilos.textoCentro, estilos.textoVacio]}>
              No hay usuarios activos con los filtros seleccionados.
            </Text>
          }
          renderItem={({ item }) => (
            <TarjetaUsuario usuario={item} navigation={navigation} idActor={idActor} />
          )}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  barraSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  botonNuevo: {
    backgroundColor: '#F4E6B1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  textoBotonNuevo: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  botonInactivos: {
    backgroundColor: '#DCEAF5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  textoBotonInactivos: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  contenedorFiltros: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  busqueda: {
    backgroundColor: COLORES.entrada,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORES.borde,
    color: COLORES.oscuro,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 8,
  },
  scrollFiltros: {
    flexGrow: 0,
    flexShrink: 0,
    height: 52,
  },
  chip: {
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: COLORES.entrada,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  chipActivo: {
    backgroundColor: '#E9DDF7',
    borderColor: '#CDB9E8',
  },
  textoChip: {
    color: COLORES.gris,
    fontSize: 13,
  },
  textoChipActivo: {
    color: '#59477D',
    fontWeight: '600',
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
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
