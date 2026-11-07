import { Image, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// Imagen a pantalla completa con zoom (pellizco), arrastre y doble toque.
function ImagenZoom({ uri }) {
  const { width, height } = useWindowDimensions();
  const escala = useSharedValue(1);
  const escalaGuardada = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const xGuardada = useSharedValue(0);
  const yGuardada = useSharedValue(0);

  const pellizco = Gesture.Pinch()
    .onUpdate((e) => {
      escala.value = Math.min(Math.max(escalaGuardada.value * e.scale, 1), 5);
    })
    .onEnd(() => {
      escalaGuardada.value = escala.value;
      if (escala.value <= 1) {
        x.value = withTiming(0);
        y.value = withTiming(0);
        xGuardada.value = 0;
        yGuardada.value = 0;
      }
    });

  const arrastre = Gesture.Pan()
    .onUpdate((e) => {
      if (escala.value <= 1) return;
      const maxX = (width * escala.value - width) / 2;
      const maxY = (height * escala.value - height) / 2;
      x.value = Math.min(Math.max(xGuardada.value + e.translationX, -maxX), maxX);
      y.value = Math.min(Math.max(yGuardada.value + e.translationY, -maxY), maxY);
    })
    .onEnd(() => {
      xGuardada.value = x.value;
      yGuardada.value = y.value;
    });

  const dobleToque = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((_evento, exito) => {
      if (!exito) return;
      if (escala.value > 1) {
        escala.value = withTiming(1);
        escalaGuardada.value = 1;
        x.value = withTiming(0);
        y.value = withTiming(0);
        xGuardada.value = 0;
        yGuardada.value = 0;
      } else {
        escala.value = withTiming(2.5);
        escalaGuardada.value = 2.5;
      }
    });

  const gestos = Gesture.Race(
    dobleToque,
    Gesture.Simultaneous(pellizco, arrastre),
  );

  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: escala.value },
    ],
  }));

  return (
    <GestureDetector gesture={gestos}>
      <Animated.View style={[estilos.zoomContenedor, estiloAnimado]}>
        <Image source={{ uri }} style={estilos.zoomImagen} resizeMode="contain" />
      </Animated.View>
    </GestureDetector>
  );
}

export default function VisorFoto({ visible, uri, caption, onClose }) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={estilos.zoomFondo}>
        {uri ? <ImagenZoom key={uri} uri={uri} /> : null}

        <Pressable
          style={estilos.cerrar}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar foto"
        >
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        {caption ? <Text style={estilos.leyenda}>{caption}</Text> : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  zoomFondo: {
    flex: 1,
    backgroundColor: '#000000',
  },
  zoomContenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomImagen: {
    width: '100%',
    height: '100%',
  },
  cerrar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 56,
    right: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  leyenda: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 28,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
