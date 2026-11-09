import { Pressable, StyleSheet, Text, View } from 'react-native';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
  oscuro: '#1F2937',
};

// [Gestión de usuarios] Vista - Tarjeta compartida por el listado principal y el de inactivos.
export default function TarjetaUsuario({ usuario, navigation, idActor }) {
  const activo = usuario.activo === 1;

  return (
    <Pressable
      style={estilos.tarjeta}
      onPress={() =>
        navigation.navigate('EditarUsuario', {
          idUsuario: usuario.id,
          idActor,
        })
      }
    >
      {/* [Navegación - Stack] [Gestión de usuarios] Abre la cuenta seleccionada para editarla. */}
      <View style={estilos.cabezaTarjeta}>
        <Text style={estilos.nombreTarjeta}>{usuario.nombre_completo}</Text>
      </View>
      <Text style={estilos.usuarioTarjeta}>@{usuario.usuario}</Text>
      <Text style={estilos.correoTarjeta}>{usuario.correo}</Text>
      <View style={estilos.pieTarjeta}>
        <View style={estilos.datosPieTarjeta}>
          <Text style={estilos.rolTarjeta}>{usuario.rol}</Text>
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
}

const estilos = StyleSheet.create({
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
