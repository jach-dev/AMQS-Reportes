import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { esAdmin } from '../services/roles';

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

const RESUMEN = [
  { etiqueta: 'Total', fondo: '#FFFFFF', numero: COLORES.primario, texto: COLORES.oscuro },
  { etiqueta: 'Pendientes', fondo: COLORES.secundario, numero: COLORES.oscuro, texto: COLORES.oscuro },
  { etiqueta: 'En Proceso', fondo: COLORES.primario, numero: COLORES.blanco, texto: COLORES.blanco },
  { etiqueta: 'Resueltas', fondo: COLORES.verde, numero: COLORES.blanco, texto: COLORES.blanco },
];

const ESTADOS = {
  Pendiente: { fondo: COLORES.secundario, texto: '#1F2937' },
  'En Proceso': { fondo: COLORES.primario, texto: COLORES.blanco },
  Resuelta: { fondo: COLORES.verde, texto: COLORES.blanco },
};

export default function InicioScreen({ navigation, rol }) {
  const admin = esAdmin(rol);
  const ahora = new Date();
  const hora = ahora.getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  const fecha = ahora.toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const encabezado = (
    <>
      <Text style={estilos.saludo}>{saludo}</Text>
      <Text style={estilos.fecha}>{fecha}</Text>

      <View style={estilos.grilla}>
        {RESUMEN.map((item) => (
          <View key={item.etiqueta} style={[estilos.tarjetaResumen, { backgroundColor: item.fondo }]}>
            <Text style={[estilos.numeroResumen, { color: item.numero }]}>0</Text>
            <Text style={[estilos.etiquetaResumen, { color: item.texto }]}>{item.etiqueta}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={estilos.accesoNueva}
        onPress={() => navigation.navigate('NuevaIncidencia')}
      >
        <Text style={estilos.simboloNueva}>+</Text>
        <View style={estilos.textoAcceso}>
          <Text style={estilos.tituloAccesoNueva}>Nueva incidencia</Text>
          <Text style={estilos.subAccesoNueva}>Registrar un nuevo problema</Text>
        </View>
      </Pressable>

      <Pressable
        style={estilos.accesoLista}
        onPress={() => navigation.navigate('Incidencias', { screen: 'ListadoIncidencias' })}
      >
        <Text style={estilos.simboloLista}>L</Text>
        <View style={estilos.textoAcceso}>
          <Text style={estilos.tituloAcceso}>Mis incidencias</Text>
          <Text style={estilos.subAcceso}>Ver el historial reportado</Text>
        </View>
      </Pressable>

      {admin ? (
        <Pressable
          style={estilos.tarjetaAdmin}
          onPress={() => navigation.navigate('GestionUsuarios')}
        >
          <Text style={estilos.tituloAccesoAdmin}>Gestión de Usuarios</Text>
          <Text style={estilos.subAccesoAdmin}>Administrar cuentas y roles</Text>
        </Pressable>
      ) : null}

      <Text style={estilos.tituloRecientes}>Recientes</Text>
    </>
  );

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={[]}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={encabezado}
      ListEmptyComponent={
        <View style={estilos.vacio}>
          <Text style={estilos.textoVacio}>
            Aún no hay incidencias reportadas.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const estado = ESTADOS[item.estado] ?? ESTADOS.Pendiente;
        return (
          <Pressable
            style={estilos.tarjetaReciente}
            onPress={() => navigation.navigate('Incidencias', { screen: 'DetalleIncidencia' })}
          >
            <View style={estilos.filaReciente}>
              <Text style={estilos.tituloReciente}>{item.titulo}</Text>
              <Text style={[estilos.badge, { color: estado.texto, backgroundColor: estado.fondo }]}>
                {item.estado}
              </Text>
            </View>
            <Text style={estilos.detalleReciente}>
              {item.fecha} · {item.categoria}
            </Text>
          </Pressable>
        );
      }}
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
    paddingBottom: 24,
  },
  saludo: {
    color: COLORES.blanco,
    fontSize: 24,
    fontWeight: '700',
  },
  fecha: {
    marginTop: 4,
    color: COLORES.blanco,
    fontSize: 14,
    textTransform: 'capitalize',
  },
  grilla: {
    marginTop: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tarjetaResumen: {
    width: '48%',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 14,
  },
  numeroResumen: {
    fontSize: 26,
    fontWeight: '700',
  },
  etiquetaResumen: {
    marginTop: 4,
    color: COLORES.oscuro,
    fontSize: 13,
  },
  accesoNueva: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.primario,
    borderRadius: 12,
    padding: 16,
  },
  simboloNueva: {
    color: COLORES.blanco,
    fontSize: 28,
    fontWeight: '700',
    marginRight: 14,
  },
  textoAcceso: {
    flex: 1,
  },
  tituloAccesoNueva: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '700',
  },
  subAccesoNueva: {
    marginTop: 2,
    color: COLORES.blanco,
    fontSize: 13,
    opacity: 0.8,
  },
  accesoLista: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 16,
  },
  simboloLista: {
    width: 34,
    height: 34,
    borderRadius: 17,
    textAlign: 'center',
    textAlignVertical: 'center',
    color: COLORES.primario,
    backgroundColor: '#DCEAF5',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 14,
    overflow: 'hidden',
  },
  tituloAcceso: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
  },
  subAcceso: {
    marginTop: 2,
    color: COLORES.gris,
    fontSize: 13,
  },
  tarjetaAdmin: {
    marginTop: 20,
    backgroundColor: COLORES.secundario,
    borderRadius: 12,
    padding: 16,
  },
  tituloAccesoAdmin: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  subAccesoAdmin: {
    marginTop: 2,
    color: COLORES.oscuro,
    fontSize: 13,
    opacity: 0.9,
  },
  tituloRecientes: {
    marginTop: 24,
    marginBottom: 4,
    color: COLORES.blanco,
    fontSize: 18,
    fontWeight: '700',
  },
  vacio: {
    marginTop: 8,
    padding: 24,
    borderRadius: 12,
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  textoVacio: {
    color: COLORES.gris,
    fontSize: 14,
    textAlign: 'center',
  },
  tarjetaReciente: {
    marginTop: 12,
    backgroundColor: COLORES.entrada,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 14,
  },
  filaReciente: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tituloReciente: {
    flex: 1,
    marginRight: 10,
    color: COLORES.oscuro,
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  detalleReciente: {
    marginTop: 8,
    color: COLORES.gris,
    fontSize: 13,
  },
});