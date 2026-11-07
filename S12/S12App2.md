import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { Accelerometer, Gyroscope } from "expo-sensors";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function App() {
  const [acelerometro, setAcelerometro] = useState({ x: 0, y: 0, z: 0 });
  const [giroscopio, setGiroscopio] = useState({ x: 0, y: 0, z: 0 });
  const [suscripcion, setSuscripcion] = useState(null);
  const [lecturas, setLecturas] = useState([]);

  // Activar los sensores
  const suscribirse = () => {
    const subAcel = Accelerometer.addListener((data) => setAcelerometro(data));
    const subGiro = Gyroscope.addListener((data) => setGiroscopio(data));
    Accelerometer.setUpdateInterval(500); // cada medio segundo
    Gyroscope.setUpdateInterval(500);
    setSuscripcion({ subAcel, subGiro });
  };

  // Detener los sensores
  const desuscribirse = () => {
    if (suscripcion) {
      suscripcion.subAcel && suscripcion.subAcel.remove();
      suscripcion.subGiro && suscripcion.subGiro.remove();
      setSuscripcion(null);
    }
  };

  // Guardar lectura actual
  const guardarLectura = async () => {
    const nuevaLectura = {
      fecha: new Date().toLocaleTimeString(),
      acelerometro,
      giroscopio,
    };

    const nuevas = [nuevaLectura, ...lecturas];
    setLecturas(nuevas);
    await AsyncStorage.setItem("lecturas", JSON.stringify(nuevas));
    Alert.alert("Guardado", "Lectura almacenada en historial");
  };

  // Cargar historial
  useEffect(() => {
    (async () => {
      const guardadas = await AsyncStorage.getItem("lecturas");
      if (guardadas) setLecturas(JSON.parse(guardadas));
    })();

    return () => desuscribirse();
  }, []);

  // Limpiar historial
  const limpiarHistorial = async () => {
    Alert.alert("Confirmar", "¿Borrar todas las lecturas guardadas?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("lecturas");
          setLecturas([]);
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Rastreador de Sensores</Text>

      <View style={styles.valores}>
        <Text style={styles.subtitulo}>Acelerómetro</Text>
        <Text>X: {acelerometro.x.toFixed(2)} | Y: {acelerometro.y.toFixed(2)} | Z: {acelerometro.z.toFixed(2)}</Text>

        <Text style={styles.subtitulo}>Giroscopio</Text>
        <Text>X: {giroscopio.x.toFixed(2)} | Y: {giroscopio.y.toFixed(2)} | Z: {giroscopio.z.toFixed(2)}</Text>
      </View>

      <View style={styles.botones}>
        <TouchableOpacity
          style={[styles.boton, { backgroundColor: suscripcion ? "#dc3545" : "#28a745" }]}
          onPress={suscripcion ? desuscribirse : suscribirse}
        >
          <Text style={styles.textoBoton}>
            {suscripcion ? "Detener Sensores" : "Iniciar Sensores"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.boton, { backgroundColor: "#007bff" }]}
          onPress={guardarLectura}
        >
          <Text style={styles.textoBoton}>Guardar Lectura</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.boton, { backgroundColor: "#6c757d" }]}
          onPress={limpiarHistorial}
        >
          <Text style={styles.textoBoton}>Borrar Historial</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll}>
        {lecturas.length === 0 ? (
          <Text style={styles.texto}>No hay lecturas guardadas.</Text>
        ) : (
          lecturas.map((l, i) => (
            <View key={i} style={styles.card}>
              <Text style={styles.hora}>Hora: {l.fecha}</Text>
              <Text>Acelerómetro → X:{l.acelerometro.x.toFixed(2)}, Y:{l.acelerometro.y.toFixed(2)}, Z:{l.acelerometro.z.toFixed(2)}</Text>
              <Text>Giroscopio → X:{l.giroscopio.x.toFixed(2)}, Y:{l.giroscopio.y.toFixed(2)}, Z:{l.giroscopio.z.toFixed(2)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
    padding: 15,
  },
  titulo: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
    marginTop: 20,
    color: 'red',
  },
  valores: {
    backgroundColor: "#f6c6d3ff",
    padding: 10,
    borderRadius: 10,
    marginBottom: 15,
  },
  subtitulo: {
    fontWeight: "bold",
    marginTop: 5,
    color: 'blue',
  },
  botones: {
    flexDirection: "row",
    justifyContent: "space-around",
    flexWrap: "wrap",
    marginBottom: 10,
  },
  boton: {
    padding: 10,
    borderRadius: 8,
    marginVertical: 5,
  },
  textoBoton: {
    color: "#fff",
    fontWeight: "bold",
  },
  scroll: {
    marginTop: 10,
  },
  card: {
    backgroundColor: "#d8efdaff",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    elevation: 2,
  },
  hora: {
    fontWeight: "bold",
    marginBottom: 4,
    color: 'blue',
  },
  texto: {
    textAlign: "center",
    color: "#666",
  },
});