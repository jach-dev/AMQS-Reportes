import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { cambiarEstado } from '../services/incidencias';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  verde: '#298843',
  rojo: '#C62923',
  blanco: '#FFFFFF',
  oscuro: '#1F2937',
  fondo: '#0565A9',
  entrada: '#FFFFFF',
  gris: '#475569',
  borde: '#D1D5DB',
};

const ESTADOS = [
  { id: 'En Proceso', nombre: 'En Proceso', descripcion: 'La incidencia está siendo atendida.' },
  { id: 'Resuelta', nombre: 'Resuelta', descripcion: 'La incidencia fue solucionada.' },
];

export default function CambiarEstadoScreen({ navigation, route, usuario }) {
  const [seleccion, setSeleccion] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const incidencia = route?.params?.incidencia;
  const idIncidencia = route?.params?.idIncidencia || incidencia?.id;

  const confirmar = async () => {
    if (!seleccion || !idIncidencia) return;
    setGuardando(true);
    try {
      await cambiarEstado(idIncidencia, seleccion.id, usuario?.rol);
      Alert.alert('Éxito', `Estado actualizado a "${seleccion.nombre}".`, [
        { text: 'Aceptar', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      if (error.message === 'SIN_PERMISO') {
        Alert.alert('Sin permiso', 'Solo los administradores pueden cambiar el estado.');
      } else {
        Alert.alert('Error', 'No se pudo cambiar el estado.');
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.tarjeta}>
        <Text style={estilos.codigo}>INC-{String(idIncidencia || 0).padStart(3, '0')}</Text>
        <Text style={estilos.titulo}>{incidencia?.titulo || 'Incidencia'}</Text>
        {incidencia?.estado ? <Text style={estilos.estadoActual}>Estado actual: {incidencia.estado}</Text> : null}
      </View>

      <Text style={estilos.seccion}>Selecciona el nuevo estado</Text>
      {ESTADOS.map((estado) => {
        const activo = seleccion?.id === estado.id;
        return (
          <Pressable
            key={estado.id}
            style={[estilos.tarjetaEstado, activo && estilos.tarjetaEstadoActiva]}
            onPress={() => setSeleccion(estado)}
          >
            <View style={[estilos.radio, activo && estilos.radioActivo]}>
              {activo && <View style={estilos.radioPunto} />}
            </View>
            <View style={estilos.contenidoEstado}>
              <Text style={estilos.nombreEstado}>{estado.nombre}</Text>
              <Text style={estilos.descripcionEstado}>{estado.descripcion}</Text>
            </View>
          </Pressable>
        );
      })}

      <View style={estilos.botones}>
        <Pressable
          style={[estilos.botonConfirmar, seleccion && !guardando && estilos.botonConfirmarActivo]}
          onPress={confirmar}
          disabled={!seleccion || guardando}
        >
          <Text style={estilos.textoConfirmar}>
            {guardando ? 'Guardando...' : seleccion ? `Confirmar cambio a "${seleccion.nombre}"` : 'Selecciona un estado'}
          </Text>
        </Pressable>
        {/* [Navegación - Stack] Cancela el formulario y vuelve al detalle de incidencia. */}
        <Pressable style={estilos.botonCancelar} onPress={() => navigation.goBack()}>
          <Text style={estilos.textoCancelar}>Cancelar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
    padding: 16,
  },
  tarjeta: {
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  codigo: {
    color: COLORES.primario,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  titulo: {
    marginTop: 8,
    color: COLORES.oscuro,
    fontSize: 17,
    fontWeight: '700',
  },
  estadoActual: {
    marginTop: 6,
    color: COLORES.gris,
    fontSize: 13,
  },
  seccion: {
    marginTop: 22,
    marginBottom: 6,
    color: COLORES.blanco,
    fontSize: 14,
    fontWeight: '600',
  },
  tarjetaEstado: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORES.entrada,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 12,
  },
  tarjetaEstadoActiva: {
    borderColor: COLORES.verde,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORES.gris,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActivo: {
    borderColor: COLORES.verde,
  },
  radioPunto: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORES.verde,
  },
  contenidoEstado: {
    flex: 1,
    marginLeft: 12,
  },
  nombreEstado: {
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  descripcionEstado: {
    marginTop: 3,
    color: COLORES.gris,
    fontSize: 13,
    lineHeight: 18,
  },
  botones: {
    marginTop: 24,
  },
  botonConfirmar: {
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingVertical: 14,
  },
  botonConfirmarActivo: {
    backgroundColor: COLORES.verde,
    borderColor: COLORES.verde,
  },
  textoConfirmar: {
    color: COLORES.gris,
    fontSize: 15,
    fontWeight: '600',
  },
  botonCancelar: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  textoCancelar: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});
