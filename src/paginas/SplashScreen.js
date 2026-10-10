import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { leerSesion } from '../services/sesion';
import { useSesion } from '../contexto/SesionContext';

const COLORES = {
  primario: '#0565A9',
  secundario: '#CBA81C',
  blanco: '#FFFFFF',
  fondo: '#1A1A1A',
};

export default function SplashScreen({ navigation }) {
  const { onSesionIniciada } = useSesion();

  useEffect(() => {
    let activo = true;

    const decidir = async () => {
      let sesion = null;
      try {
        sesion = await leerSesion();
      } catch {
        sesion = null;
      }

      if (!activo) return;

      if (sesion && typeof onSesionIniciada === 'function') {
        onSesionIniciada(sesion);
      } else {
        navigation.replace('Login');
      }
    };

    decidir();

    return () => {
      activo = false;
    };
  }, [navigation, onSesionIniciada]);

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.marca}>
        <Text style={estilos.siglas}>AMQS</Text>
      </View>
      <Text style={estilos.titulo}>Reportes</Text>
      <Text style={estilos.subtitulo}>Gestión de Incidencias</Text>
      <Text style={estilos.escuela}>I.E. N.° 1140 Aurelio Miró Quesada Sosa</Text>
      <ActivityIndicator size="large" color={COLORES.secundario} style={estilos.cargando} />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.fondo,
    padding: 24,
  },
  marca: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORES.primario,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  siglas: {
    color: COLORES.blanco,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 1,
  },
  titulo: {
    color: COLORES.blanco,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitulo: {
    color: COLORES.secundario,
    fontSize: 15,
    marginTop: 4,
  },
  escuela: {
    color: COLORES.blanco,
    fontSize: 12,
    marginTop: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
  cargando: {
    marginTop: 40,
  },
});