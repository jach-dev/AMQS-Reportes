import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

const COLORES = {
  blanco: '#FFFFFF',
  avatar: '#034B7D',
};

// [Comentarios] Función - Obtiene las iniciales cuando el usuario no tiene foto de perfil.
function inicialesDe(nombre) {
  const partes = String(nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (
    partes
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join('') || 'U'
  );
}

// [Comentarios] Vista - Avatar circular compartido por la lista de comentarios y la caja de escritura.
export default function AvatarUsuario({ nombre, foto, size = 36 }) {
  const [fotoFallida, setFotoFallida] = useState(false);
  const mostrarFoto = Boolean(foto) && !fotoFallida;
  const radio = size / 2;

  // [Comentarios] useEffect - Si la foto cambia (por ejemplo tras editar el perfil), reintenta mostrarla.
  useEffect(() => {
    setFotoFallida(false);
  }, [foto]);

  return (
    <View
      style={[
        estilos.avatar,
        { width: size, height: size, borderRadius: radio },
      ]}
    >
      {mostrarFoto ? (
        <Image
          source={{ uri: foto }}
          style={estilos.imagen}
          onError={() => setFotoFallida(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={[estilos.texto, { fontSize: Math.round(size * 0.36) }]}>
          {inicialesDe(nombre)}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.avatar,
    overflow: 'hidden',
  },
  imagen: {
    width: '100%',
    height: '100%',
  },
  texto: {
    color: COLORES.blanco,
    fontWeight: '700',
  },
});
