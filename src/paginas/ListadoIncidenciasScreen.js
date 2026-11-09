import { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { listarIncidencias } from '../services/incidencias';
import { formatearFechaHora } from '../utils/fechas';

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

const FILTROS = ['Todos', 'Pendiente', 'En Proceso', 'Resuelta'];

const ESTADO_COLORES = {
  Pendiente: { fondo: COLORES.secundario, texto: '#1F2937' },
  'En Proceso': { fondo: COLORES.primario, texto: COLORES.blanco },
  Resuelta: { fondo: COLORES.verde, texto: COLORES.blanco },
};

export default function ListadoIncidenciasScreen({ navigation }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [datos, setDatos] = useState([]);
  const [refrescando, setRefrescando] = useState(false);

  // [Listado Incidencias] Función 1 - Recarga en silencio (foco, filtro y búsqueda no muestran spinner).
  const cargar = useCallback(async () => {
    try {
      const filas = await listarIncidencias({ estado: filtro, busqueda });
      setDatos(filas);
    } catch (error) {
      if (__DEV__) console.error('Error al listar incidencias:', error);
    }
  }, [filtro, busqueda]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // [Listado Incidencias] Función 2 - Solo el gesto manual de jalar muestra el indicador.
  const refrescarManual = useCallback(async () => {
    setRefrescando(true);
    try {
      await cargar();
    } finally {
      setRefrescando(false);
    }
  }, [cargar]);

  const encabezado = (
    <>
      <Text style={estilos.tituloPantalla}>Lista de incidencias</Text>
      <TextInput
        style={estilos.busqueda}
        placeholder="Buscar incidencia..."
        placeholderTextColor={COLORES.gris}
        value={busqueda}
        onChangeText={setBusqueda}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={estilos.chips}
      >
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
      </ScrollView>
    </>
  );

  const renderItem = ({ item }) => {
    const colores = ESTADO_COLORES[item.estado] ?? ESTADO_COLORES.Pendiente;
    const fecha = formatearFechaHora(item.fecha_creacion);
    return (
      <Pressable
        style={estilos.tarjeta}
        onPress={() => navigation.navigate('DetalleIncidencia', { idIncidencia: item.id })}
      >
        {/* [Navegación - Stack] Abre el detalle de la incidencia seleccionada. */}
        <View style={estilos.tarjetaFila}>
          <Text style={estilos.tarjetaTitulo}>{item.titulo}</Text>
          <Text style={[estilos.badge, { color: colores.texto, backgroundColor: colores.fondo }]}>
            {item.estado}
          </Text>
        </View>
        <Text style={estilos.tarjetaDetalle}>
          {item.categoria} · {fecha}
        </Text>
      </Pressable>
    );
  };

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={datos}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={encabezado}
      refreshing={refrescando}
      onRefresh={refrescarManual}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <Text style={estilos.vacioIcono}>⌘</Text>
          {filtro === 'Todos' && !busqueda.trim() ? (
            <>
              <Text style={estilos.vacioTitulo}>Sin incidencias</Text>
              <Text style={estilos.vacioTexto}>
                Aún no hay incidencias registradas. Presiona &quot;+&quot; para reportar la primera.
              </Text>
              {/* [Navegación - Tab] Desde el estado vacío se puede cambiar a la pestaña Nueva. */}
              <Pressable
                style={estilos.vacioBoton}
                onPress={() => navigation.navigate('NuevaIncidencia')}
              >
                <Text style={estilos.vacioBotonTexto}>+ Nueva incidencia</Text>
              </Pressable>
            </>
          ) : busqueda.trim() ? (
            <>
              <Text style={estilos.vacioTitulo}>Sin resultados</Text>
              <Text style={estilos.vacioTexto}>
                No hay incidencias que coincidan con &quot;{busqueda.trim()}&quot;.
              </Text>
            </>
          ) : (
            <>
              <Text style={estilos.vacioTitulo}>
                {filtro === 'Pendiente'
                  ? '0 incidencias pendientes'
                  : filtro === 'En Proceso'
                    ? '0 incidencias en proceso'
                    : '0 incidencias resueltas'}
              </Text>
              <Text style={estilos.vacioTexto}>
                No hay incidencias con este estado.
              </Text>
            </>
          )}
        </View>
      }
      renderItem={renderItem}
    />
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
  tituloPantalla: {
    color: COLORES.blanco,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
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
    marginBottom: 16,
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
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
    alignItems: 'flex-start',
    gap: 10,
  },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
    flexShrink: 0,
  },
  tarjetaTitulo: {
    flex: 1,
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
