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

// Función - Renderiza la pantalla UbicacionScreen.
export default function UbicacionScreen({ navigation }) {
  // Vista principal: compone el contenido que verá el usuario.
  return (
    <View style={estilos.pantalla}>
      <View style={estilos.mapaSimulado}>
        <View style={estilos.filaMapa}>
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
        </View>
        <View style={estilos.filaMapa}>
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
          <View style={estilos.bloque} />
        </View>
        <View style={estilos.pin}>
          <Text style={estilos.textoPin}>I.E. N.º 1140</Text>
        </View>
        <View style={estilos.zoom}>
          <Pressable style={estilos.zoomBoton}>
            <Text style={estilos.zoomTexto}>+</Text>
          </Pressable>
          <View style={estilos.zoomDivisor} />
          <Pressable style={estilos.zoomBoton}>
            <Text style={estilos.zoomTexto}>-</Text>
          </Pressable>
        </View>
      </View>

      <View style={estilos.hoja}>
        <Text style={estilos.hojaTitulo}>INCIDENCIA LOCALIZADA</Text>
        <Text style={estilos.hojaLugar}>Pabellón B, Aula 3B</Text>
        <Pressable style={estilos.botonDetalle} onPress={() => navigation.goBack()}>
          <Text style={estilos.textoDetalle}>Volver al detalle</Text>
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
  },
  mapaSimulado: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#DCEAF5',
    overflow: 'hidden',
  },
  filaMapa: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  bloque: {
    width: 64,
    height: 40,
    backgroundColor: '#9CC7E2',
    borderRadius: 6,
  },
  pin: {
    position: 'absolute',
    top: '42%',
    left: '50%',
    marginLeft: -60,
    backgroundColor: COLORES.rojo,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  textoPin: {
    color: COLORES.blanco,
    fontSize: 12,
    fontWeight: '700',
  },
  zoom: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: COLORES.fondo,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    overflow: 'hidden',
  },
  zoomBoton: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomTexto: {
    color: COLORES.blanco,
    fontSize: 18,
    fontWeight: '700',
  },
  zoomDivisor: {
    height: 1,
    backgroundColor: COLORES.borde,
  },
  hoja: {
    backgroundColor: COLORES.entrada,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    padding: 16,
  },
  hojaTitulo: {
    color: COLORES.verde,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  hojaLugar: {
    marginTop: 6,
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
  },
  botonDetalle: {
    marginTop: 14,
    alignItems: 'center',
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingVertical: 13,
  },
  textoDetalle: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});