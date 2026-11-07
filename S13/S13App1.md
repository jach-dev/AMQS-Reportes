import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
} from "react-native";

import {
  useAudioRecorder,
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
  createAudioPlayer,
} from "expo-audio";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy"; //Permite trabajar con archivos: eliminarlos, comprobar su existencia y realizar operaciones sobre ellos.
import { Ionicons } from "@expo/vector-icons";

export default function App() {
  // Grabadora de audio
  const recorder = useAudioRecorder({   //useAudioRecorder() Crea una instancia de grabadora que nos permite controlar el proceso de captura de audio.
    ...RecordingPresets.HIGH_QUALITY,   //Es una configuración predefinida que establece parámetros de grabación de alta calidad, como el formato y las características del audio.
    directory: "document",  //Indica que los archivos de grabación se almacenarán en el directorio de documentos de la aplicación.
  });

  const [grabando, setGrabando] = useState(false);  //grabando: variable que indica si se está grabando.
  const [grabaciones, setGrabaciones] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [idEditando, setIdEditando] = useState(null);

  // Referencia al reproductor
  const reproductorActual = useRef(null); //crea una referencia utilizando el Hook useRef.

  // Cargar grabaciones al iniciar
  useEffect(() => {
    const cargarGrabaciones = async () => {
      try {
        const data = await AsyncStorage.getItem("grabaciones");

        if (data) {
          setGrabaciones(JSON.parse(data)); //convierte un texto JSON en un objeto JavaScript.
        }
      } catch (error) {
        console.error("Error al cargar grabaciones:", error);
      }
    };

    cargarGrabaciones();
  }, []);

  // Liberar reproductor al salir de la aplicación
  useEffect(() => {
    return () => {
      if (reproductorActual.current) {  //Comprueba si existe un reproductor activo.
        reproductorActual.current.subscription?.remove(); //Elimina la suscripción que escucha los cambios de estado del reproductor.
        reproductorActual.current.player.release(); //Libera los recursos que utiliza el reproductor de audio.
        reproductorActual.current = null; //Limpia la referencia.
      }
    };
  }, []);

  // Guardar grabaciones en AsyncStorage
  const guardarGrabaciones = async (nuevasGrabaciones) => {
    try {
      await AsyncStorage.setItem(
        "grabaciones",
        JSON.stringify(nuevasGrabaciones) //Convierte un objeto JavaScript en texto JSON. Guarda el arreglo convertido en una cadena JSON.
      );
      setGrabaciones(nuevasGrabaciones);
    } catch (error) {
      console.error("Error al guardar grabaciones:", error);
      Alert.alert("Error", "No se pudieron guardar las grabaciones.");
    }
  };

  // Detener reproductor anterior   
  const detenerReproductor = () => {    //Función para evitar que varios archivos de audio se reproduzcan simultáneamente.
    if (reproductorActual.current) {
      reproductorActual.current.subscription?.remove();
      reproductorActual.current.player.release();
      reproductorActual.current = null;
    }
  };

  // Iniciar grabación
  const iniciarGrabacion = async () => {
    try {
      detenerReproductor();

      const permiso =
        await AudioModule.requestRecordingPermissionsAsync(); //solicita autorización al sistema operativo para utilizar el micrófono.

      if (!permiso.granted) {   //Si el permiso no fue concedido, se muestra un mensaje y no se inicia la grabación.
        Alert.alert(
          "Permiso denegado",
          "No se puede acceder al micrófono."
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,  //Permite la grabación de audio
        playsInSilentMode: true,  //Permite la reproducción aunque el dispositivo esté en modo silencioso, especialmente en iOS
      });

      await recorder.prepareToRecordAsync();  //Prepara los recursos necesarios para comenzar a grabar.
      recorder.record();  //Inicia la captura de audio. Desde este momento, el micrófono comienza a registrar los sonidos.

      setGrabando(true); //Indica a React que la aplicación se encuentra grabando.
    } catch (error) {
      console.error("Error al iniciar grabación:", error);
      Alert.alert("Error", "No se pudo iniciar la grabación.");
    }
  };

  // Detener grabación y guardar
  const detenerGrabacion = async () => {
    try {
      await recorder.stop();  //Detiene la captura de sonido y finaliza el archivo de audio.

      const uri = recorder.uri; //La propiedad uri contiene la dirección del archivo generado.

      if (!uri) { //Comprueba que la grabadora haya generado una dirección válida. Si no existe, se muestra un mensaje y se termina la función.
        Alert.alert("Error", "No se pudo obtener el archivo de audio.");
        setGrabando(false);
        return;
      }

      const nueva = {
        id: Date.now().toString(),                      //Identificador único basado en la fecha y hora actual
        uri: uri,                                       //Ubicación física del archivo de audio
        fecha: new Date().toLocaleString(),             //Fecha y hora de creación
        nombre: `Grabación ${grabaciones.length + 1}`,  //Nombre asignado automáticamente
      };

      const nuevasGrabaciones = [nueva, ...grabaciones];//Operador spread (...). Este operador incorpora todos los elementos del arreglo anterior dentro del nuevo arreglo.

      await guardarGrabaciones(nuevasGrabaciones);      //Esta función almacena la información en AsyncStorage

      setGrabando(false);  //Actualiza el estado.

      await setAudioModeAsync({   //Indica que ya no necesitamos mantener activo el modo de grabación.
        allowsRecording: false,
        playsInSilentMode: true,
      });

      Alert.alert("Éxito", "Grabación guardada correctamente.");
    } catch (error) {
      console.error("Error al detener grabación:", error);
      setGrabando(false);
      Alert.alert("Error", "No se pudo guardar la grabación.");
    }
  };

  // Reproducir grabación
  const reproducirGrabacion = async (uri) => {
    try {
      detenerReproductor();

      await setAudioModeAsync({   //Desactiva el modo de grabación y configura la reproducción.
        allowsRecording: false,
        playsInSilentMode: true,
      });

      const player = createAudioPlayer(uri);  //Crea un reproductor utilizando la ubicación del archivo.

      const subscription = player.addListener(    //permite escuchar eventos o cambios en el reproductor.
        "playbackStatusUpdate", //se ejecuta cuando cambia el estado de reproducción.
        (status) => { //El parámetro status contiene información sobre el reproductor.
          if (status.didJustFinish) { //Esta propiedad indica si el audio terminó de reproducirse.
            subscription.remove();  //Se elimina la suscripcion
            player.release();       //Se libera el reproductor

            if (reproductorActual.current?.player === player) {
              reproductorActual.current = null; //Se limpia la referencia correspondiente.
            }
          }
        }
      );

      reproductorActual.current = { //Guardamos tanto el reproductor como su suscripción. Así podremos detenerlo y liberar sus recursos posteriormente.
        player,
        subscription,
      };

      player.play();  //inicia la reproducción.
    } catch (error) {
      console.error("Error al reproducir:", error);
      Alert.alert("Error", "No se pudo reproducir la grabación.");
    }
  };

  // Eliminar grabación individual
  const eliminarGrabacion = (id, uri) => {
    Alert.alert(
      "Eliminar",
      "¿Deseas eliminar esta grabación?",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              detenerReproductor();

              await FileSystem.deleteAsync(uri, {
                idempotent: true,
              });

              const nuevas = grabaciones.filter(
                (g) => g.id !== id
              );

              await guardarGrabaciones(nuevas);
            } catch (error) {
              console.error("Error al eliminar:", error);
              Alert.alert("Error", "No se pudo eliminar el archivo.");
            }
          },
        },
      ]
    );
  };

  // Eliminar todas las grabaciones
  const eliminarTodas = () => {
    Alert.alert(
      "Confirmar",
      "¿Eliminar todas las grabaciones?",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Eliminar todas",
          style: "destructive",
          onPress: async () => {
            try {
              detenerReproductor();

              for (const g of grabaciones) {
                await FileSystem.deleteAsync(g.uri, {
                  idempotent: true,
                });
              }

              await AsyncStorage.removeItem("grabaciones");

              setGrabaciones([]);

              Alert.alert(
                "Éxito",
                "Se eliminaron todas las grabaciones."
              );
            } catch (error) {
              console.error("Error al eliminar todas:", error);
              Alert.alert("Error", "No se pudieron eliminar todas.");
            }
          },
        },
      ]
    );
  };

  // Abrir modal para cambiar nombre
  const abrirModal = (id, nombreActual) => {  //Esta función permite abrir la ventana para modificar el nombre de una grabación.
    setIdEditando(id);
    setNuevoNombre(nombreActual);
    setModalVisible(true);
  };

  // Guardar nuevo nombre
  const guardarNuevoNombre = async () => {  //función para modificar el nombre de una grabación.
    if (!nuevoNombre.trim()) {
      Alert.alert("Error", "El nombre no puede estar vacío.");
      return;
    }

    const nuevas = grabaciones.map((g) =>
      g.id === idEditando
        ? { ...g, nombre: nuevoNombre.trim() }
        : g
    );

    await guardarGrabaciones(nuevas);

    setModalVisible(false);
    setIdEditando(null);
    setNuevoNombre("");
  };

  return (
    <View style={styles.container}>

      <Text style={styles.titulo}>
        🎙️ Grabadora de Voz
      </Text>

      {/* Botón de grabación */}
      <TouchableOpacity
        style={[
          styles.boton,
          grabando && styles.botonGrabando,
        ]}
        onPress={
          grabando ? detenerGrabacion : iniciarGrabacion
        }
      >
        <Ionicons
          name={grabando ? "stop" : "mic"}
          size={28}
          color="white"
        />

        <Text style={styles.textoBoton}>
          {grabando ? "Detener" : "Iniciar Grabación"}
        </Text>
      </TouchableOpacity>

      {/* Botón eliminar todas */}
      {grabaciones.length > 0 && (
        <TouchableOpacity
          style={styles.botonEliminarTodas}
          onPress={eliminarTodas}
        >
          <Ionicons
            name="trash"
            size={20}
            color="white"
          />

          <Text style={styles.textoBoton}>
            Eliminar Todas
          </Text>
        </TouchableOpacity>
      )}

      {/* Lista de grabaciones */}
      <FlatList
        data={grabaciones}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.vacio}>
            No hay grabaciones guardadas.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.item}>

            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => reproducirGrabacion(item.uri)}
            >
              <Text style={styles.nombre}>
                {item.nombre}
              </Text>

              <Text style={styles.fecha}>
                {item.fecha}
              </Text>
            </TouchableOpacity>

            {/* Editar */}
            <TouchableOpacity
              style={styles.btnAccion}
              onPress={() =>
                abrirModal(item.id, item.nombre)
              }
            >
              <Ionicons
                name="pencil"
                size={22}
                color="blue"
              />
            </TouchableOpacity>

            {/* Eliminar */}
            <TouchableOpacity
              style={styles.btnAccion}
              onPress={() =>
                eliminarGrabacion(item.id, item.uri)
              }
            >
              <Ionicons
                name="trash"
                size={22}
                color="red"
              />
            </TouchableOpacity>

          </View>
        )}
      />

      {/* Modal para editar nombre */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalFondo}>

          <View style={styles.modalContenido}>

            <Text style={styles.modalTitulo}>
              Renombrar Grabación
            </Text>

            <TextInput
              style={styles.input}
              value={nuevoNombre}
              onChangeText={setNuevoNombre}
              placeholder="Nuevo nombre..."
            />

            <View style={styles.modalBotones}>

              <TouchableOpacity
                style={[
                  styles.modalBoton,
                  { backgroundColor: "gray" },
                ]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalTexto}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalBoton,
                  { backgroundColor: "#007BFF" },
                ]}
                onPress={guardarNuevoNombre}
              >
                <Text style={styles.modalTexto}>
                  Guardar
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

// Estilos
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },

  titulo: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "red",
    paddingTop: 25,
  },

  boton: {
    flexDirection: "row",
    backgroundColor: "#007BFF",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  botonGrabando: {
    backgroundColor: "red",
  },

  textoBoton: {
    color: "white",
    fontSize: 16,
    marginLeft: 8,
  },

  botonEliminarTodas: {
    flexDirection: "row",
    backgroundColor: "red",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },

  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#c6f4c2",
    padding: 10,
    marginVertical: 6,
    borderRadius: 10,
    elevation: 2,
  },

  nombre: {
    fontSize: 16,
    fontWeight: "bold",
  },

  fecha: {
    fontSize: 12,
    color: "gray",
  },

  btnAccion: {
    marginHorizontal: 6,
  },

  vacio: {
    textAlign: "center",
    marginTop: 30,
    color: "gray",
    fontSize: 15,
  },

  modalFondo: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
  },

  modalContenido: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 10,
    padding: 20,
  },

  modalTitulo: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },

  modalBotones: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  modalBoton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },

  modalTexto: {
    color: "white",
    fontWeight: "bold",
  },
});