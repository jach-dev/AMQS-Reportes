import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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
const FILTROS = ['Todos', 'Pendiente', 'En Proceso', 'Resuelta'];

// Datos y opciones constantes usados por la pantalla.
const ESTADO_COLORES = {
  Pendiente: { fondo: COLORES.secundario, texto: '#1F2937' },
  'En Proceso': { fondo: COLORES.primario, texto: COLORES.blanco },
  Resuelta: { fondo: COLORES.verde, texto: COLORES.blanco },
};

// Función - Renderiza la pantalla ListadoIncidenciasScreen.
export default function ListadoIncidenciasScreen({ navigation }) {
  // Estados que controlan los datos y la interacción de esta pantalla.
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('Todos');

  const encabezado = (
    <>
      <TextInput
        style={estilos.busqueda}
        placeholder="Buscar incidencia..."
        placeholderTextColor={COLORES.gris}
        value={busqueda}
        onChangeText={setBusqueda}
      />

      <View style={estilos.chips}>
        {FILTROS.map((opcion) => (
          <Pressable
            key={opcion}
            style={[estilos.chip, filtro === opcion ? estilos.chipActivo : null]}
            onPress={() => setFiltro(opcion)}
          >
            <Text style={filtro === opcion ? estilos.chipTextoActivo : estilos.chipTexto}>
              {opcion}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  // Función - Prepara el elemento visual de cada fila de la lista.
  const renderItem = ({ item }) => {
    const colores = ESTADO_COLORES[item.estado] ?? ESTADO_COLORES.Pendiente;
    return (
      <Pressable
        style={estilos.tarjeta}
        onPress={() => navigation.navigate('DetalleIncidencia')}
      >
        <View style={estilos.tarjetaFila}>
          <Text style={estilos.tarjetaCodigo}>INC-{String(item.id).padStart(3, '0')}</Text>
          <Text style={[estilos.badge, { color: colores.texto, backgroundColor: colores.fondo }]}>
            {item.estado}
          </Text>
        </View>
        <Text style={estilos.tarjetaTitulo}>{item.titulo}</Text>
        <Text style={estilos.tarjetaDetalle}>
          {item.categoria} · {item.fecha}
        </Text>
      </Pressable>
    );
  };

  // Vista principal: compone el contenido que verá el usuario.
  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={[]}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={encabezado}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <Text style={estilos.vacioIcono}>⌘</Text>
          <Text style={estilos.vacioTitulo}>Sin incidencias</Text>
          <Text style={estilos.vacioTexto}>
            Aún no hay incidencias registradas. Presiona &quot;+&quot; para reportar la primera.
          </Text>
          <Pressable
            style={estilos.vacioBoton}
            onPress={() => navigation.navigate('NuevaIncidencia')}
          >
            <Text style={estilos.vacioBotonTexto}>+ Nueva incidencia</Text>
          </Pressable>
        </View>
      }
      renderItem={renderItem}
    />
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
  busqueda: {
    backgroundColor: COLORES.entrada,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORES.borde,
    color: COLORES.oscuro,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chips: {
    marginTop: 12,
    marginBottom: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  chipActivo: {
    backgroundColor: COLORES.secundario,
    borderColor: COLORES.secundario,
  },
  chipTexto: {
    color: COLORES.gris,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextoActivo: {
    color: COLORES.oscuro,
    fontSize: 13,
    fontWeight: '600',
  },
  vacio: {
    marginTop: 24,
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  vacioIcono: {
    color: COLORES.gris,
    fontSize: 40,
  },
  vacioTitulo: {
    marginTop: 8,
    color: COLORES.oscuro,
    fontSize: 17,
    fontWeight: '700',
  },
  vacioTexto: {
    marginTop: 6,
    color: COLORES.gris,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  vacioBoton: {
    marginTop: 18,
    backgroundColor: COLORES.primario,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  vacioBotonTexto: {
    color: COLORES.blanco,
    fontSize: 14,
    fontWeight: '600',
  },
  tarjeta: {
    marginBottom: 10,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  tarjetaFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tarjetaCodigo: {
    color: COLORES.primario,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  tarjetaTitulo: {
    marginTop: 8,
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '600',
  },
  tarjetaDetalle: {
    marginTop: 6,
    color: COLORES.gris,
    fontSize: 13,
  },
});
