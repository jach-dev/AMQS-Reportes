import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

// Paleta de colores propia de esta pantalla.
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

// Datos y opciones constantes usados por la pantalla.
const ESTADOS = [
  { id: 'en_proceso', nombre: 'En Proceso', descripcion: 'La incidencia está siendo atendida.' },
  { id: 'resuelta', nombre: 'Resuelta', descripcion: 'La incidencia fue solucionada.' },
];

// Función - Renderiza la pantalla CambiarEstadoScreen.
export default function CambiarEstadoScreen({ navigation }) {
  // Estados que controlan los datos y la interacción de esta pantalla.
  const [seleccion, setSeleccion] = useState(null);

  // Vista principal: compone el contenido que verá el usuario.
  return (
    <View style={estilos.pantalla}>
      <View style={estilos.tarjeta}>
        <Text style={estilos.codigo}>INC-001</Text>
        <Text style={estilos.titulo}>Lámpara fundida en pasillo del Aula 3B</Text>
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
          style={[estilos.botonConfirmar, seleccion && estilos.botonConfirmarActivo]}
          onPress={() => {
            if (seleccion) {
              navigation.goBack();
            }
          }}
        >
          <Text style={estilos.textoConfirmar}>
            {seleccion ? `Confirmar cambio a "${seleccion.nombre}"` : 'Selecciona un estado'}
          </Text>
        </Pressable>
        <Pressable style={estilos.botonCancelar} onPress={() => navigation.goBack()}>
          <Text style={estilos.textoCancelar}>Cancelar</Text>
        </Pressable>
      </View>
    </View>
  );
}

// Estilos visuales de la pantalla.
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