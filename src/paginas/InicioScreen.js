import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { esAdmin } from '../services/roles';
import { obtenerConteos, obtenerRecientes } from '../services/incidencias';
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

const RESUMEN = [
  { etiqueta: 'Total', fondo: '#FFFFFF', numero: COLORES.primario, texto: COLORES.oscuro },
  { etiqueta: 'Pendientes', fondo: '#FFF3C4', numero: COLORES.oscuro, texto: COLORES.oscuro },
  { etiqueta: 'En Proceso', fondo: '#DCEEFF', numero: COLORES.primario, texto: COLORES.oscuro },
  { etiqueta: 'Resueltas', fondo: '#DDF3E2', numero: COLORES.verde, texto: COLORES.oscuro },
];

const ESTADOS = {
  Pendiente: { fondo: COLORES.secundario, texto: '#1F2937' },
  'En Proceso': { fondo: COLORES.primario, texto: COLORES.blanco },
  Resuelta: { fondo: COLORES.verde, texto: COLORES.blanco },
};

export default function InicioScreen({ navigation, rol, usuario }) {
  const admin = esAdmin(rol);
  const primerNombre = (usuario?.nombreCompleto || '')
    .trim()
    .split(/\s+/)[0];
  const hora = new Date().getHours();
  const saludoTemporal = hora < 12
    ? 'Buenos días'
    : hora < 18
      ? 'Buenas tardes'
      : 'Buenas noches';

  const [conteos, setConteos] = useState({ total: 0, pendientes: 0, enProceso: 0, resueltas: 0 });
  const [recientes, setRecientes] = useState([]);

  const cargar = useCallback(async () => {
    try {
      const [c, r] = await Promise.all([obtenerConteos(), obtenerRecientes(5)]);
      setConteos(c);
      setRecientes(r);
    } catch (error) {
      if (__DEV__) console.error('Error al cargar dashboard:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const valores = [
    conteos.total,
    conteos.pendientes,
    conteos.enProceso,
    conteos.resueltas,
  ];

  const encabezado = (
    <>
      <Text style={estilos.saludo}>
        {saludoTemporal}{primerNombre ? `, ${primerNombre}` : ''}
      </Text>

      <View style={estilos.grilla}>
        {RESUMEN.map((item, index) => (
          <View key={item.etiqueta} style={[estilos.tarjetaResumen, { backgroundColor: item.fondo }]}>
            <Text style={[estilos.numeroResumen, { color: item.numero }]}>{valores[index]}</Text>
            <Text style={[estilos.etiquetaResumen, { color: item.texto }]}>{item.etiqueta}</Text>
          </View>
        ))}
      </View>

      {/* [Navegación - Tab] Cambia a la pestaña para crear una incidencia. */}
      <Pressable
        style={estilos.accesoNueva}
        onPress={() => navigation.navigate('NuevaIncidencia')}
      >
        <View style={estilos.iconoNueva}>
          <Ionicons name="add-circle-outline" size={30} color="#A94D24" />
        </View>
        <View style={estilos.textoAcceso}>
          <Text style={estilos.tituloAccesoNueva}>Nueva incidencia</Text>
          <Text style={estilos.subAccesoNueva}>Registrar un nuevo problema</Text>
        </View>
      </Pressable>

      {/* [Navegación - Tab] Abre la pestaña con la lista de incidencias. */}
      <Pressable
        style={estilos.accesoLista}
        onPress={() => navigation.navigate('Incidencias')}
      >
        <View style={estilos.iconoLista}>
          <Ionicons name="list-outline" size={23} color="#59477D" />
        </View>
        <View style={estilos.textoAcceso}>
          <Text style={estilos.tituloAcceso}>Lista de incidencias</Text>
          <Text style={estilos.subAcceso}>Ver el historial reportado</Text>
        </View>
      </Pressable>

      {admin ? (
        <Pressable
          style={estilos.tarjetaAdmin}
          onPress={() => navigation.navigate('GestionUsuarios')}
        >
          {/* [Navegación - Tab] Esta ruta es otra pestaña, visible solo para el administrador. */}
          <View style={estilos.iconoAdmin}>
            <Ionicons name="people-outline" size={23} color="#267044" />
          </View>
          <View style={estilos.textoAcceso}>
            <Text style={estilos.tituloAccesoAdmin}>Gestión de Usuarios</Text>
            <Text style={estilos.subAccesoAdmin}>Administrar cuentas y roles</Text>
          </View>
        </Pressable>
      ) : null}

      {admin ? (
        <Pressable
          style={estilos.tarjetaReportes}
          onPress={() => navigation.navigate('Reportes')}
        >
          {/* [Navegación - Stack] [Reportes] Abre las estadísticas de incidencias. */}
          <View style={estilos.iconoReportes}>
            <Ionicons name="bar-chart-outline" size={23} color="#0B3B63" />
          </View>
          <View style={estilos.textoAcceso}>
            <Text style={estilos.tituloAccesoReportes}>Reportes</Text>
            <Text style={estilos.subAccesoReportes}>Estadísticas de incidencias</Text>
          </View>
        </Pressable>
      ) : null}

      <Text style={estilos.tituloRecientes}>Recientes</Text>
    </>
  );

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={recientes}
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
        const fechaHora = formatearFechaHora(item.fecha_creacion);
        return (
          <Pressable
            style={estilos.tarjetaReciente}
            onPress={() => navigation.navigate('DetalleIncidencia', { idIncidencia: item.id })}
          >
            {/* [Navegación - Stack] Abre el detalle de la incidencia seleccionada. */}
            <View style={estilos.filaReciente}>
              <Text style={estilos.tituloReciente}>{item.titulo}</Text>
              <Text style={[estilos.badge, { color: estado.texto, backgroundColor: estado.fondo }]}>
                {item.estado}
              </Text>
            </View>
            <Text style={estilos.detalleReciente}>
              {fechaHora} · {item.categoria}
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
    fontSize: 18,
    fontWeight: '700',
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
    backgroundColor: '#FBE4D8',
    borderRadius: 12,
    padding: 16,
  },
  iconoNueva: {
    width: 40,
    alignItems: 'center',
    marginRight: 14,
  },
  textoAcceso: {
    flex: 1,
  },
  tituloAccesoNueva: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '700',
  },
  subAccesoNueva: {
    marginTop: 2,
    color: COLORES.oscuro,
    fontSize: 13,
  },
  accesoLista: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAE5F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D5CBEA',
    padding: 16,
  },
  iconoLista: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#D6CDED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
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
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DFF0E5',
    borderRadius: 12,
    padding: 16,
  },
  iconoAdmin: {
    width: 34,
    height: 34,
    marginRight: 14,
    borderRadius: 17,
    backgroundColor: '#C9E5D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloAccesoAdmin: {
    color: '#244A34',
    fontSize: 16,
    fontWeight: '700',
  },
  subAccesoAdmin: {
    marginTop: 2,
    color: '#3D5B48',
    fontSize: 13,
    opacity: 0.9,
  },
  tarjetaReportes: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCEAF5',
    borderRadius: 12,
    padding: 16,
  },
  iconoReportes: {
    width: 34,
    height: 34,
    marginRight: 14,
    borderRadius: 17,
    backgroundColor: '#C5DCF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloAccesoReportes: {
    color: '#0B3B63',
    fontSize: 16,
    fontWeight: '700',
  },
  subAccesoReportes: {
    marginTop: 2,
    color: '#31556F',
    fontSize: 13,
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
