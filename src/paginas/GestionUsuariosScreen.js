import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { listarUsuarios } from '../services/usuarios';
import { esAdmin } from '../services/roles';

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

// Función - Renderiza la pantalla GestionUsuariosScreen.
export default function GestionUsuariosScreen({ navigation, rol, idActor }) {
  // Estados que controlan los datos y la interacción de esta pantalla.
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtroRol, setFiltroRol] = useState(null);
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const sinPermiso = !esAdmin(rol);

  // Función - Realiza la acción cargar dentro de la pantalla.
  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await listarUsuarios({
        incluirInactivos,
        rol: filtroRol,
      });
      setUsuarios(datos);
    } catch (e) {
      setError(e?.message === 'SIN_PERMISO_ADMIN' ? 'sinPermiso' : 'errorCarga');
    } finally {
      setCargando(false);
    }
  }, [incluirInactivos, filtroRol]);

  // Efecto asociado al montaje o al foco de la pantalla.
  useFocusEffect(
    useCallback(() => {
      if (!sinPermiso) {
        cargar();
      }
    }, [cargar, sinPermiso]),
  );

  if (sinPermiso) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>
          No tienes permisos de administrador para gestionar usuarios.
        </Text>
      </View>
    );
  }

  // Vista principal: compone el contenido que verá el usuario.
  return (
    <View style={estilos.pantalla}>
      <View style={estilos.barraSuperior}>
        <Pressable
          style={estilos.botonNuevo}
          onPress={() => navigation.navigate('RegistroUsuario')}
        >
          <Text style={estilos.textoBotonNuevo}>+ Nuevo usuario</Text>
        </Pressable>
        <View style={estilos.contenedorInactivos}>
          <Text style={estilos.etiquetaInactivos}>Ver inactivos</Text>
          <Switch
            value={incluirInactivos}
            onValueChange={setIncluirInactivos}
            trackColor={{ false: COLORES.borde, true: COLORES.verde }}
            thumbColor={COLORES.blanco}
          />
        </View>
      </View>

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
          contentContainerStyle={
            usuarios.length === 0 ? estilos.centro : estilos.contenidoLista
          }
          ListEmptyComponent={
            <Text style={estilos.textoCentro}>
              No hay usuarios con los filtros seleccionados.
            </Text>
          }
          renderItem={({ item }) => {
            const activo = item.activo === 1;
            return (
              <Pressable
                style={estilos.tarjeta}
                onPress={() =>
                  navigation.navigate('EditarUsuario', {
                    idUsuario: item.id,
                    idActor,
                  })
                }
              >
                <View style={estilos.cabezaTarjeta}>
                  <Text style={estilos.nombreTarjeta}>
                    {item.nombre_completo}
                  </Text>
                </View>
                <Text style={estilos.usuarioTarjeta}>@{item.usuario}</Text>
                <Text style={estilos.correoTarjeta}>{item.correo}</Text>
                <View style={estilos.pieTarjeta}>
                  <View style={estilos.datosPieTarjeta}>
                    <Text style={estilos.rolTarjeta}>{item.rol}</Text>
                    <Text
                      style={[
                        estilos.badgeEstado,
                        activo ? estilos.badgeActivo : estilos.badgeInactivo,
                      ]}
                    >
                      {activo ? 'ACTIVO' : 'INACTIVO'}
                    </Text>
                  </View>
                  <Text style={estilos.flechaTarjeta}>Editar ›</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

// Estilos visuales de la pantalla.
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
  contenedorInactivos: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  etiquetaInactivos: {
    color: COLORES.blanco,
    fontSize: 13,
    marginRight: 8,
  },
  contenedorFiltros: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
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
  tarjeta: {
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  cabezaTarjeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nombreTarjeta: {
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  badgeEstado: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeActivo: {
    color: COLORES.blanco,
    backgroundColor: COLORES.verde,
  },
  badgeInactivo: {
    color: COLORES.blanco,
    backgroundColor: COLORES.rojo,
  },
  usuarioTarjeta: {
    marginTop: 6,
    color: COLORES.secundario,
    fontSize: 13,
    fontWeight: '600',
  },
  correoTarjeta: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 13,
  },
  pieTarjeta: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  datosPieTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rolTarjeta: {
    color: COLORES.blanco,
    fontSize: 12,
    backgroundColor: COLORES.primario,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  flechaTarjeta: {
    color: COLORES.gris,
    fontSize: 13,
  },
});
