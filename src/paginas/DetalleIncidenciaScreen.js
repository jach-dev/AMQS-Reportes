import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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
const INFORMACION = [
  { etiqueta: 'DESCRIPCIÓN', valor: 'Lámpara fundida en Aula 3B del Pabellón B.' },
  { etiqueta: 'REPORTANTE', valor: 'Carlos Mendoza' },
  { etiqueta: 'FECHA DE REPORTE', valor: '10/10/2026' },
];

// Función - Renderiza la pantalla DetalleIncidenciaScreen.
export default function DetalleIncidenciaScreen({ navigation }) {
  // Vista principal: compone el contenido que verá el usuario.
  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <View style={estilos.encabezado}>
        <Text style={estilos.codigo}>INC-001</Text>
        <View style={estilos.pills}>
          <Text style={estilos.pill}>Pendiente</Text>
          <Text style={estilos.pill}>Iluminación</Text>
        </View>
      </View>

      <Text style={estilos.titulo}>Lámpara fundida en pasillo del Aula 3B</Text>

      <Text style={estilos.seccion}>Evidencia complementaria</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={estilos.foto}>
            <Text style={estilos.fotoIcono}>+</Text>
          </View>
        ))}
      </ScrollView>

      <View style={estilos.tarjetaInfo}>
        {INFORMACION.map((fila) => (
          <View key={fila.etiqueta} style={estilos.filaInfo}>
            <Text style={estilos.etiquetaInfo}>{fila.etiqueta}</Text>
            <Text style={estilos.valorInfo}>{fila.valor}</Text>
          </View>
        ))}
      </View>

      <Pressable style={estilos.botonMapa} onPress={() => navigation.navigate('Ubicacion')}>
        <Text style={estilos.textoMapa}>Ver ubicación en mapa</Text>
      </Pressable>
      <Pressable style={estilos.botonEstado} onPress={() => navigation.navigate('CambiarEstado')}>
        <Text style={estilos.textoEstado}>Cambiar estado</Text>
      </Pressable>

      <Text style={estilos.seccion}>Comentarios (0)</Text>
      <View style={estilos.vacioComentarios}>
        <Text style={estilos.vacioTexto}>Aún no hay comentarios.</Text>
      </View>
    </ScrollView>
  );
}

// Estilos visuales de la pantalla.
const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codigo: {
    color: COLORES.primario,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pills: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    color: COLORES.blanco,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORES.primario,
    borderWidth: 1,
    borderColor: COLORES.primario,
    overflow: 'hidden',
  },
  titulo: {
    marginTop: 10,
    color: COLORES.blanco,
    fontSize: 20,
    fontWeight: '700',
  },
  seccion: {
    marginTop: 22,
    marginBottom: 8,
    color: COLORES.blanco,
    fontSize: 14,
    fontWeight: '600',
  },
  foto: {
    width: 96,
    height: 80,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  fotoIcono: {
    color: COLORES.gris,
    fontSize: 24,
    fontWeight: '700',
  },
  tarjetaInfo: {
    marginTop: 22,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  filaInfo: {
    marginBottom: 14,
  },
  etiquetaInfo: {
    color: COLORES.gris,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  valorInfo: {
    color: COLORES.oscuro,
    fontSize: 15,
    lineHeight: 21,
  },
  botonMapa: {
    marginTop: 22,
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    paddingVertical: 14,
  },
  textoMapa: {
    color: COLORES.primario,
    fontSize: 15,
    fontWeight: '600',
  },
  botonEstado: {
    marginTop: 10,
    alignItems: 'center',
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingVertical: 14,
  },
  textoEstado: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
  vacioComentarios: {
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 18,
  },
  vacioTexto: {
    color: COLORES.gris,
    fontSize: 14,
    textAlign: 'center',
  },
});