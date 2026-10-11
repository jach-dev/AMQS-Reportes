import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { obtenerPerfil } from '../services/perfil';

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

// Función - Calcula las iniciales que se muestran en el avatar.
function inicialesDe(nombre) {
  const limpias = (nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return limpias
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

// Función - Renderiza la pantalla PerfilScreen.
export default function PerfilScreen({ navigation, usuario, onCerrarSesion }) {
  // La sesión permite mostrar el perfil mientras SQLite se actualiza en segundo plano.
  // Estados que controlan los datos y la interacción de esta pantalla.
  const [perfil, setPerfil] = useState(() => usuario ? { ...usuario, telefono: usuario.telefono ?? null } : null);
  const [cargando, setCargando] = useState(() => !usuario?.id);
  const [error, setError] = useState(null);
  const perfilRef = useRef(perfil);

  const idUsuario = usuario?.id;
  // Función - Realiza la acción cargar dentro de la pantalla.
  const cargar = useCallback(async () => {
    if (!perfilRef.current) setCargando(true);
    setError(null);
    try {
      const datos = await obtenerPerfil(idUsuario);
      if (!datos) {
        setError('noEncontrado');
      } else {
        perfilRef.current = datos;
        setPerfil(datos);
      }
    } catch (error) {
      if (__DEV__) console.error('Error al cargar el perfil desde SQLite:', error);
      setError('errorCarga');
    } finally {
      setCargando(false);
    }
  }, [idUsuario]);

  // Efecto asociado al montaje o al foco de la pantalla.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={COLORES.blanco} />
      </View>
    );
  }

  if (error === 'errorCarga' && !perfil) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>No se pudo cargar el perfil.</Text>
        <Pressable style={estilos.botonReintentar} onPress={cargar}>
          <Text style={estilos.textoReintentar}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  if (error === 'noEncontrado' && !perfil) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>El usuario no existe.</Text>
      </View>
    );
  }

  if (!perfil) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.textoCentro}>No se pudo cargar el perfil.</Text>
        <Pressable style={estilos.botonReintentar} onPress={cargar}>
          <Text style={estilos.textoReintentar}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  const iniciales = inicialesDe(perfil.nombreCompleto || perfil.usuario);

  // Vista principal: compone el contenido que verá el usuario.
  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <View style={estilos.cabecera}>
        <View style={estilos.avatar}>
          {perfil.fotoPerfil ? (
            <Image source={{ uri: perfil.fotoPerfil }} style={estilos.imagenAvatar} />
          ) : (
            <Text style={estilos.textoAvatar}>{iniciales}</Text>
          )}
        </View>
        <Text style={estilos.nombre}>{perfil.nombreCompleto || perfil.usuario}</Text>
        <View style={estilos.badgeRol}>
          <Text style={estilos.textoRol}>{perfil.rol || 'Sin rol asignado'}</Text>
        </View>
      </View>

      <View style={estilos.tarjeta}>
        <View style={estilos.fila}>
          <Text style={estilos.etiqueta}>Usuario</Text>
          <Text style={estilos.valor}>{perfil.usuario}</Text>
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.fila}>
          <Text style={estilos.etiqueta}>Correo</Text>
          <Text style={estilos.valor}>{perfil.correo}</Text>
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.fila}>
          <Text style={estilos.etiqueta}>Teléfono</Text>
          <Text style={estilos.valor}>{perfil.telefono || 'No registrado'}</Text>
        </View>
      </View>

      <Pressable style={estilos.botonEditar} onPress={() => navigation.navigate('EditarPerfil')}>
        <Text style={estilos.textoBoton}>Editar perfil</Text>
      </Pressable>
      <Pressable
        style={estilos.botonSecundario}
        onPress={() => navigation.navigate('CambiarContrasena')}
      >
        <Text style={estilos.textoBotonSecundario}>Cambiar mi contraseña</Text>
      </Pressable>
      <Pressable style={estilos.botonOpciones} onPress={() => navigation.navigate('Opciones')}>
        <Text style={estilos.textoBotonOpciones}>Opciones</Text>
      </Pressable>
      <Pressable style={estilos.botonCerrarSesion} onPress={onCerrarSesion}>
        <Text style={estilos.textoBotonCerrarSesion}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

// Estilos visuales de la pantalla.
const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: COLORES.fondo },
  contenido: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
  },
  centro: {
    flex: 1,
    backgroundColor: COLORES.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  textoCentro: {
    color: COLORES.blanco,
    fontSize: 14,
    textAlign: 'center',
  },
  botonReintentar: {
    marginTop: 16,
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  textoReintentar: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
  },
  cabecera: {
    alignItems: 'center',
    marginTop: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORES.primario,
    borderWidth: 2,
    borderColor: '#034B7D',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagenAvatar: {
    width: '100%',
    height: '100%',
  },
  textoAvatar: {
    color: COLORES.blanco,
    fontSize: 34,
    fontWeight: '700',
  },
  nombre: {
    marginTop: 4,
    color: COLORES.blanco,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeRol: {
    marginTop: 8,
    backgroundColor: COLORES.secundario,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
  },
  textoRol: {
    color: COLORES.oscuro,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  tarjeta: {
    marginTop: 28,
    backgroundColor: COLORES.entrada,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  etiqueta: {
    color: COLORES.oscuro,
    fontSize: 14,
  },
  valor: {
    color: COLORES.oscuro,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
    marginLeft: 16,
    textAlign: 'right',
  },
  divisor: {
    height: 1,
    backgroundColor: COLORES.borde,
  },
  botonEditar: {
    marginTop: 24,
    backgroundColor: COLORES.verde,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonSecundario: {
    marginTop: 12,
    backgroundColor: COLORES.secundario,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonSecundario: {
    color: COLORES.oscuro,
    fontSize: 16,
    fontWeight: '600',
  },
  textoBoton: {
    color: COLORES.blanco,
    fontSize: 16,
    fontWeight: '600',
  },
  botonOpciones: {
    marginTop: 12,
    backgroundColor: '#EAF3FA',
    borderWidth: 1,
    borderColor: '#B8D3E8',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonOpciones: {
    color: '#034B7D',
    fontSize: 15,
    fontWeight: '600',
  },
  botonCerrarSesion: {
    marginTop: 12,
    backgroundColor: COLORES.rojo,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonCerrarSesion: {
    color: COLORES.blanco,
    fontSize: 15,
    fontWeight: '600',
  },
});
