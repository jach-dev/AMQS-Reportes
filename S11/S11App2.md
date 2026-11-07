import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library/legacy';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

// Clave donde se guarda el arreglo de fotos de la galería
const CLAVE_GALERIA = "galeriaFotos";
// Clave usada por la versión anterior de la app (una sola foto)
const CLAVE_ANTERIOR = "ultimaFoto";

const COLORES = {
  fondo: "#FFFFFF",
  superficie: "#F8F7FA",
  captura: "#551A8B",
  accion: "#551A8B",
  eliminar: "#5B3A70",
  neutro: "#5F5966",
  texto: "#17151A",
  textoSecundario: "#514B57",
  borde: "#D9D2E0",
  acento: "#7D26CD",
  timestamp: "#FFFFFF",
};

const DEGRADADOS = {
  accion: ["#551A8B", "#7D26CD"],
  captura: ["#2E0854", "#551A8B"],
  neutro: ["#51445C", "#75627F"],
  eliminar: ["#4B2E5D", "#71458A"],
};

const dosDigitos = (numero) => String(numero).padStart(2, "0");

// Formato pedido: 19.10.25 21:32:38
const formatearFecha = (fecha) => {
  const dia = dosDigitos(fecha.getDate());
  const mes = dosDigitos(fecha.getMonth() + 1);
  const anio = String(fecha.getFullYear()).slice(-2);
  const hora = dosDigitos(fecha.getHours());
  const minutos = dosDigitos(fecha.getMinutes());
  const segundos = dosDigitos(fecha.getSeconds());
  return `${dia}.${mes}.${anio} ${hora}:${minutos}:${segundos}`;
};

// Botón con degradado reutilizable
function BotonDegradado({
  texto,
  icono,
  degradado,
  onPress,
  disabled,
  cargando,
  style,
}) {
  return (
    <TouchableOpacity
      style={[styles.boton, style, disabled && styles.botonDeshabilitado]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <LinearGradient
        colors={degradado}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {cargando ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Ionicons name={icono} size={18} color="#FFFFFF" />
      )}
      <Text style={styles.botonTexto}>{texto}</Text>
    </TouchableOpacity>
  );
}

// Tarjeta del historial: si la imagen ya no existe, muestra un respaldo
function TarjetaFoto({ item, onAbrir, onEliminar }) {
  const [fallo, setFallo] = useState(false);

  return (
    <TouchableOpacity
      style={styles.tarjeta}
      onPress={() => onAbrir(item)}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel="Ver foto en pantalla completa"
    >
      {fallo ? (
        <View style={styles.fotoNoDisponible}>
          <Ionicons name="image-outline" size={48} color={COLORES.borde} />
          <Text style={styles.vacioTexto}>Foto no disponible</Text>
        </View>
      ) : (
        <Image
          source={{ uri: item.uri }}
          style={styles.tarjetaImagen}
          resizeMode="cover"
          onError={() => setFallo(true)}
        />
      )}

      <Text style={styles.timestamp}>{item.fecha}</Text>

      <TouchableOpacity
        style={styles.botonEliminar}
        onPress={() => onEliminar(item.id)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Eliminar foto"
      >
        <LinearGradient
          colors={DEGRADADOS.eliminar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Ionicons name="trash" size={18} color={COLORES.fondo} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// Imagen a pantalla completa con zoom (pellizco), arrastre y doble toque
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
      <Animated.View style={[styles.zoomContenedor, estiloAnimado]}>
        <Image source={{ uri }} style={styles.zoomImagen} resizeMode="contain" />
      </Animated.View>
    </GestureDetector>
  );
}

export default function App() {
  const cameraRef = useRef(null);
  const [permiso, pedirPermiso, obtenerPermiso] = useCameraPermissions();
  const [mostrarCamara, setMostrarCamara] = useState(false);
  const [fotoTemporal, setFotoTemporal] = useState(null);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const [fotos, setFotos] = useState([]);
  const [capturando, setCapturando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const permisoSolicitado = useRef(false);

  // Solicita el permiso de la cámara automáticamente al iniciar
  useEffect(() => {
    if (!permiso || permiso.granted || !permiso.canAskAgain) return;
    if (permisoSolicitado.current) return;

    permisoSolicitado.current = true;
    pedirPermiso();
  }, [permiso]);

  // Al volver de los ajustes del dispositivo, vuelve a revisar el permiso
  useEffect(() => {
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (estado === "active") {
        obtenerPermiso();
      }
    });
    return () => suscripcion.remove();
  }, []);

  // Cargar la galería guardada en el almacenamiento local
  useEffect(() => {
    let activo = true;

    const cargarFotos = async () => {
      try {
        const guardadas = await AsyncStorage.getItem(CLAVE_GALERIA);

        if (guardadas) {
          const lista = JSON.parse(guardadas);
          if (activo && Array.isArray(lista)) {
            setFotos(lista);
          }
          return;
        }

        // Migración: si existe la foto única de la versión anterior, se conserva
        const anterior = await AsyncStorage.getItem(CLAVE_ANTERIOR);
        if (anterior && activo) {
          const migrada = [
            {
              id: Date.now().toString(),
              uri: anterior,
              fecha: formatearFecha(new Date()),
            },
          ];
          setFotos(migrada);
          await AsyncStorage.setItem(CLAVE_GALERIA, JSON.stringify(migrada));
          await AsyncStorage.removeItem(CLAVE_ANTERIOR);
        }
      } catch (error) {
        Alert.alert("Galería", "No se pudieron cargar las fotos guardadas.");
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarFotos();

    return () => {
      activo = false;
    };
  }, []);

  // Guarda el arreglo en el estado y en AsyncStorage
  const guardarFotos = async (lista) => {
    setFotos(lista);
    try {
      await AsyncStorage.setItem(CLAVE_GALERIA, JSON.stringify(lista));
    } catch (error) {
      Alert.alert("Galería", "No se pudo guardar el cambio en el almacenamiento.");
    }
  };

  // Toma la foto y pasa a la pantalla de vista previa (todavía no se guarda)
  const tomarFoto = async () => {
    if (!cameraRef.current || capturando) return;

    setCapturando(true);
    try {
      const foto = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!foto?.uri) return;
      setFotoTemporal(foto.uri);
    } catch (error) {
      Alert.alert("Cámara", "No se pudo tomar la foto. Inténtalo de nuevo.");
    } finally {
      setCapturando(false);
    }
  };

  // Vista previa: descarta la foto y vuelve al visor de la cámara
  const tomarOtraFoto = () => {
    setFotoTemporal(null);
  };

  // Vista previa: guarda la foto en el teléfono y en el historial de la app
  const guardarFoto = async () => {
    if (!fotoTemporal || guardando) return;

    setGuardando(true);
    try {
      let uriFinal = fotoTemporal;
      let assetId = null;

      try {
        // writeOnly = true: solo pide permiso para guardar, no para leer tus fotos
        const { status } = await MediaLibrary.requestPermissionsAsync(true);

        if (status === "granted") {
          const asset = await MediaLibrary.createAssetAsync(fotoTemporal);
          uriFinal = asset.uri;
          assetId = asset.id;
        } else {
          Alert.alert(
            "Permiso de almacenamiento",
            "No se concedió el permiso para guardar en el teléfono. La foto quedará solo en la app y podría perderse si el sistema limpia la caché.",
          );
        }
      } catch (error) {
        console.warn("Error al guardar en el teléfono:", error);
        Alert.alert(
          "Almacenamiento",
          `No se pudo guardar la foto en el teléfono. Quedará solo en la app y podría perderse si el sistema limpia la caché.\n\nDetalle: ${error?.message ?? error}`,
        );
      }

      const nueva = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        uri: uriFinal,
        assetId,
        fecha: formatearFecha(new Date()),
      };

      await guardarFotos([nueva, ...fotos]);
      setFotoTemporal(null);
      cerrarCamara();
    } finally {
      setGuardando(false);
    }
  };

  // Abre el visor de la cámara
  const abrirCamara = () => {
    setFotoTemporal(null);
    setMostrarCamara(true);
  };

  // Cierra el visor de la cámara
  const cerrarCamara = () => {
    setMostrarCamara(false);
  };

  // Elimina una foto individual del historial de la app (no del teléfono)
  const eliminarFoto = (id) => {
    Alert.alert(
      "Eliminar foto",
      "¿Está seguro de eliminar esta foto del historial de la app?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            guardarFotos(fotos.filter((foto) => foto.id !== id));
          },
        },
      ],
    );
  };

  // Elimina todas las fotos del historial de la app (no del teléfono)
  const borrarTodas = () => {
    if (fotos.length === 0) return;

    Alert.alert(
      "Borrar todas",
      `¿Eliminar las ${fotos.length} fotos del historial de la app?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Borrar todas",
          style: "destructive",
          onPress: async () => {
            setFotos([]);
            try {
              await AsyncStorage.removeItem(CLAVE_GALERIA);
            } catch (error) {
              Alert.alert("Galería", "No se pudieron borrar las fotos guardadas.");
            }
          },
        },
      ],
    );
  };

  // Permisos de la cámara todavía cargando
  if (!permiso) {
    return (
      <View style={styles.pantalla}>
        <StatusBar style="dark" />
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color={COLORES.accion} />
        </View>
      </View>
    );
  }

  // PERMISO DENEGADO: no se muestra el contenido, solo el aviso y el botón
  if (!permiso.granted) {
    const puedePreguntar = permiso.canAskAgain;

    return (
      <View style={styles.pantalla}>
        <StatusBar style="dark" />
        <Text style={styles.titulo}>Galería de Fotos</Text>
        <View style={styles.permiso}>
          <Ionicons name="camera-outline" size={64} color={COLORES.neutro} />
          <Text style={styles.permisoTexto}>
            Se necesita permiso para usar la cámara
          </Text>
          {!puedePreguntar && (
            <Text style={styles.permisoAyuda}>
              El permiso fue denegado. Habilítalo desde los ajustes del dispositivo.
            </Text>
          )}
          <BotonDegradado
            texto={puedePreguntar ? "Brindar permiso" : "Abrir ajustes"}
            icono={puedePreguntar ? "lock-open-outline" : "settings-outline"}
            degradado={DEGRADADOS.accion}
            onPress={puedePreguntar ? pedirPermiso : () => Linking.openSettings()}
            style={[styles.botonAccion, styles.botonPermiso]}
          />
        </View>
      </View>
    );
  }

  // PANTALLA 2: vista previa de la foto recién tomada
  if (fotoTemporal) {
    return (
      <View style={styles.pantalla}>
        <StatusBar style="dark" />

        <View style={styles.areaCamara}>
          <View style={styles.visor}>
            <Image
              source={{ uri: fotoTemporal }}
              style={styles.camara}
              resizeMode="cover"
            />
          </View>

          <View style={styles.barraBotones}>
            <BotonDegradado
              texto="Tomar otra foto"
              icono="refresh"
              degradado={DEGRADADOS.neutro}
              onPress={tomarOtraFoto}
              disabled={guardando}
              style={[styles.botonNeutro, styles.botonFlexible]}
            />
            <BotonDegradado
              texto={guardando ? "Guardando..." : "Guardar"}
              icono="checkmark"
              degradado={DEGRADADOS.captura}
              onPress={guardarFoto}
              disabled={guardando}
              cargando={guardando}
              style={[styles.botonCaptura, styles.botonFlexible]}
            />
          </View>
        </View>
      </View>
    );
  }

  // PANTALLA 1: visor / modal de captura
  if (mostrarCamara) {
    return (
      <View style={styles.pantalla}>
        <StatusBar style="dark" />

        <View style={styles.areaCamara}>
          <View style={styles.visor}>
            <CameraView
              style={styles.camara}
              ref={cameraRef}
              facing="front"
              mirror
            />
          </View>

          <View style={styles.barraBotones}>
            <BotonDegradado
              texto={capturando ? "Tomando..." : "Tomar Foto"}
              icono="camera"
              degradado={DEGRADADOS.captura}
              onPress={tomarFoto}
              disabled={capturando}
              cargando={capturando}
              style={[styles.botonCaptura, styles.botonFlexible]}
            />
            <BotonDegradado
              texto="Cerrar"
              icono="close"
              degradado={DEGRADADOS.neutro}
              onPress={cerrarCamara}
              disabled={capturando}
              style={[styles.botonNeutro, styles.botonFlexible]}
            />
          </View>
        </View>
      </View>
    );
  }

  // PANTALLA 3: historial de la galería
  return (
    <View style={styles.pantalla}>
      <StatusBar style="dark" />
      <Text style={[styles.titulo, styles.tituloGaleria]}>Galería de Fotos</Text>

      <View style={styles.acciones}>
        <BotonDegradado
          texto="Abrir Cámara"
          icono="camera-outline"
          degradado={DEGRADADOS.accion}
          onPress={abrirCamara}
          style={[styles.botonAccion, styles.botonFlexible]}
        />
        <BotonDegradado
          texto="Borrar Todas"
          icono="trash-outline"
          degradado={DEGRADADOS.eliminar}
          onPress={borrarTodas}
          disabled={fotos.length === 0}
          style={[styles.botonRojo, styles.botonFlexible]}
        />
      </View>

      {cargando ? (
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color={COLORES.accion} />
        </View>
      ) : (
        <FlatList
          data={fotos}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.lista,
            fotos.length === 0 && styles.listaVacia,
          ]}
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Ionicons name="images-outline" size={72} color={COLORES.borde} />
              <Text style={styles.vacioTitulo}>No hay fotos guardadas</Text>
              <Text style={styles.vacioTexto}>
                Toca «Abrir Cámara» para tomar tu primera foto.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TarjetaFoto
              item={item}
              onAbrir={setFotoAmpliada}
              onEliminar={eliminarFoto}
            />
          )}
        />
      )}

      {/* Foto a pantalla completa con zoom */}
      <Modal
        visible={!!fotoAmpliada}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFotoAmpliada(null)}
      >
        <GestureHandlerRootView style={styles.zoomFondo}>
          {fotoAmpliada && (
            <ImagenZoom key={fotoAmpliada.id} uri={fotoAmpliada.uri} />
          )}

          <TouchableOpacity
            style={styles.zoomCerrar}
            onPress={() => setFotoAmpliada(null)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Cerrar foto"
          >
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          {fotoAmpliada && (
            <Text style={styles.zoomFecha}>{fotoAmpliada.fecha}</Text>
          )}
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 48 : 60,
    paddingBottom: 16,
  },
  centrado: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titulo: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORES.texto,
    textAlign: "center",
    marginBottom: 16,
  },
  tituloGaleria: {
    marginTop: 16,
  },
  // Pantalla de permiso
  permiso: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  permisoTexto: {
    fontSize: 16,
    color: COLORES.textoSecundario,
    textAlign: "center",
  },
  permisoAyuda: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    textAlign: "center",
  },
  botonPermiso: {
    width: "100%",
    maxWidth: 320,
  },
  // Visor de cámara y vista previa
  areaCamara: {
    flex: 1,
    justifyContent: "center",
    gap: 16,
  },
  visor: {
    height: "60%",
    maxHeight: 480,
    width: "100%",
    alignSelf: "center",
    borderRadius: 15,
    overflow: "hidden",
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: COLORES.acento,
  },
  camara: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderRadius: 15,
  },
  barraBotones: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  // Acciones y lista
  acciones: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  lista: {
    gap: 14,
    paddingBottom: 24,
  },
  listaVacia: {
    flexGrow: 1,
  },
  vacio: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 24,
  },
  vacioTitulo: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORES.texto,
  },
  vacioTexto: {
    fontSize: 14,
    color: COLORES.textoSecundario,
    textAlign: "center",
  },
  tarjeta: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: 16,
    backgroundColor: COLORES.superficie,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORES.borde,
  },
  tarjetaImagen: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  fotoNoDisponible: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  timestamp: {
    position: "absolute",
    left: 12,
    bottom: 10,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: COLORES.timestamp,
    textShadowColor: "rgba(0, 0, 0, 0.85)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  botonEliminar: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.35)",
    backgroundColor: COLORES.eliminar,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: COLORES.acento,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  // Pantalla completa con zoom
  zoomFondo: {
    flex: 1,
    backgroundColor: "#000000",
  },
  zoomContenedor: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomImagen: {
    width: "100%",
    height: "100%",
  },
  zoomCerrar: {
    position: "absolute",
    top: Platform.OS === "android" ? 40 : 56,
    right: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  zoomFecha: {
    position: "absolute",
    left: 16,
    bottom: 28,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: "#FFFFFF",
    textShadowColor: "rgba(0, 0, 0, 0.85)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  // Botones
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(85, 26, 139, 0.18)",
    shadowColor: COLORES.acento,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  botonFlexible: {
    flex: 1,
  },
  botonCaptura: {
    backgroundColor: COLORES.captura,
  },
  botonAccion: {
    backgroundColor: COLORES.accion,
  },
  botonRojo: {
    backgroundColor: COLORES.eliminar,
  },
  botonNeutro: {
    backgroundColor: COLORES.neutro,
  },
  botonTexto: {
    color: COLORES.fondo,
    fontSize: 14,
    fontWeight: "700",
  },
  botonDeshabilitado: {
    opacity: 0.5,
  },
});