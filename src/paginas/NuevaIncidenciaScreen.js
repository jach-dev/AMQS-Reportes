import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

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

const CATEGORIAS = [
  'Iluminación',
  'Infraestructura',
  'Saneamiento',
  'Mobiliario',
  'Equipos',
  'Otros',
];

const PRIORIDADES = ['Baja', 'Media', 'Alta'];

export default function NuevaIncidenciaScreen({ navigation }) {
  const [categoria, setCategoria] = useState(null);
  const [prioridad, setPrioridad] = useState(null);
  const [descripcion, setDescripcion] = useState('');
  const [abiertoCategoria, setAbiertoCategoria] = useState(false);
  const [abiertaPrioridad, setAbiertaPrioridad] = useState(false);

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Text style={estilos.etiqueta}>Categoría *</Text>
      <View style={estilos.selectContenedor}>
        <Pressable style={estilos.select} onPress={() => setAbiertoCategoria((v) => !v)}>
          <Text style={categoria ? estilos.selectTexto : estilos.selectPlaceholder}>
            {categoria ?? 'Seleccionar categoría...'}
          </Text>
          <Text style={estilos.selectFlecha}>⌄</Text>
        </Pressable>
        {abiertoCategoria ? (
          <View style={estilos.opciones}>
            {CATEGORIAS.map((opcion) => (
              <Pressable
                key={opcion}
                style={estilos.opcion}
                onPress={() => {
                  setCategoria(opcion);
                  setAbiertoCategoria(false);
                }}
              >
                <Text style={estilos.opcionTexto}>{opcion}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Text style={estilos.etiqueta}>Prioridad *</Text>
      <View style={estilos.selectContenedor}>
        <Pressable style={estilos.select} onPress={() => setAbiertaPrioridad((v) => !v)}>
          <Text style={prioridad ? estilos.selectTexto : estilos.selectPlaceholder}>
            {prioridad ?? 'Seleccionar prioridad...'}
          </Text>
          <Text style={estilos.selectFlecha}>⌄</Text>
        </Pressable>
        {abiertaPrioridad ? (
          <View style={estilos.opciones}>
            {PRIORIDADES.map((opcion) => (
              <Pressable
                key={opcion}
                style={estilos.opcion}
                onPress={() => {
                  setPrioridad(opcion);
                  setAbiertaPrioridad(false);
                }}
              >
                <Text style={estilos.opcionTexto}>{opcion}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Text style={estilos.etiqueta}>Descripción *</Text>
      <TextInput
        style={estilos.descripcion}
        multiline
        placeholder="Describe el problema detectado..."
        placeholderTextColor={COLORES.gris}
        value={descripcion}
        onChangeText={setDescripcion}
      />

      <Text style={estilos.etiqueta}>Ubicación</Text>
      <Pressable style={estilos.ubicacion}>
        <Text style={estilos.ubicacionIcono}>⌖</Text>
        <Text style={estilos.ubicacionTexto}>Capturar ubicación GPS</Text>
        <Text style={estilos.ubicacionNota}>Sin ubicación capturada aún</Text>
      </Pressable>

      <Text style={estilos.etiqueta}>Evidencia fotográfica</Text>
      <View style={estilos.fotos}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Pressable key={i} style={estilos.foto}>
            <Text style={estilos.fotoIcono}>+</Text>
          </Pressable>
        ))}
      </View>
      <Text style={estilos.notaFotos}>Máx. 5 fotos · JPG o PNG</Text>

      <Pressable style={estilos.botonGuardar}>
        <Text style={estilos.textoGuardar}>Guardar incidencia</Text>
      </Pressable>
      <Pressable style={estilos.botonCancelar} onPress={() => navigation.goBack()}>
        <Text style={estilos.textoCancelar}>Cancelar</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
  },
  contenido: {
    padding: 16,
    paddingBottom: 32,
  },
  etiqueta: {
    marginBottom: 6,
    color: COLORES.blanco,
    fontSize: 13,
    fontWeight: '600',
  },
  selectContenedor: {
    marginBottom: 16,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  selectTexto: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  selectPlaceholder: {
    color: COLORES.gris,
    fontSize: 15,
  },
  selectFlecha: {
    color: COLORES.primario,
    fontSize: 18,
  },
  opciones: {
    marginTop: 4,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    overflow: 'hidden',
  },
  opcion: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  opcionTexto: {
    color: COLORES.oscuro,
    fontSize: 15,
  },
  descripcion: {
    minHeight: 110,
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
    color: COLORES.oscuro,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  ubicacion: {
    marginBottom: 16,
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    borderStyle: 'dashed',
    paddingVertical: 20,
    paddingHorizontal: 14,
  },
  ubicacionIcono: {
    color: COLORES.primario,
    fontSize: 28,
    fontWeight: '700',
  },
  ubicacionTexto: {
    marginTop: 6,
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  ubicacionNota: {
    marginTop: 2,
    color: COLORES.blanco,
    fontSize: 12,
  },
  fotos: {
    flexDirection: 'row',
    gap: 10,
  },
  foto: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORES.primario,
    borderStyle: 'dashed',
  },
  fotoIcono: {
    color: COLORES.primario,
    fontSize: 26,
    fontWeight: '700',
  },
  notaFotos: {
    marginTop: 6,
    color: COLORES.blanco,
    fontSize: 12,
  },
  botonGuardar: {
    marginTop: 24,
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoGuardar: {
    color: COLORES.blanco,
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