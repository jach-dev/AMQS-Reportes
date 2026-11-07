import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";

import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import MapView, { Marker } from "react-native-maps";

export default function App() {
  const [ubicacionActual, setUbicacionActual] = useState(null);
  const [vehiculo, setVehiculo] = useState(null);
  const [distancia, setDistancia] = useState(null);

  useEffect(() => {
    inicializar();
  }, []);

  const inicializar = async () => {
    await obtenerUbicacionActual();
    await cargarVehiculo();
  };

  const obtenerUbicacionActual = async () => {
    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permiso denegado",
          "Debe permitir el acceso al GPS"
        );
        return;
      }

      const location =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      setUbicacionActual(location.coords);

    } catch (error) {
      console.log(error);
    }
  };

  const guardarVehiculo = async () => {
    try {
      if (!ubicacionActual) {
        Alert.alert(
          "Error",
          "No se pudo obtener la ubicación"
        );
        return;
      }

      const datosVehiculo = {
        latitude: ubicacionActual.latitude,
        longitude: ubicacionActual.longitude,
        fecha: new Date().toLocaleString(),
      };

      await AsyncStorage.setItem(
        "vehiculo",
        JSON.stringify(datosVehiculo)
      );

      setVehiculo(datosVehiculo);

      Alert.alert(
        "Éxito",
        "Ubicación del vehículo guardada"
      );

    } catch (error) {
      console.log(error);
    }
  };

  const cargarVehiculo = async () => {
    try {

      const datos =
        await AsyncStorage.getItem("vehiculo");

      if (datos) {
        const vehiculoGuardado =
          JSON.parse(datos);

        setVehiculo(vehiculoGuardado);
      }

    } catch (error) {
      console.log(error);
    }
  };

  const eliminarVehiculo = async () => {
    await AsyncStorage.removeItem("vehiculo");

    setVehiculo(null);
    setDistancia(null);

    Alert.alert(
      "Información eliminada"
    );
  };

  const calcularDistancia = () => {

    if (!ubicacionActual || !vehiculo) {
      return;
    }

    const R = 6371;

    const dLat =
      (vehiculo.latitude -
        ubicacionActual.latitude) *
      Math.PI /
      180;

    const dLon =
      (vehiculo.longitude -
        ubicacionActual.longitude) *
      Math.PI /
      180;

    const a =
      Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
      Math.cos(
        ubicacionActual.latitude *
        Math.PI /
        180
      ) *
      Math.cos(
        vehiculo.latitude *
        Math.PI /
        180
      ) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

    const c =
      2 *
      Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
      );

    const distanciaKm = R * c;

    setDistancia(
      (distanciaKm * 1000).toFixed(0)
    );
  };

  const encontrarVehiculo = async () => {
    await obtenerUbicacionActual();

    setTimeout(() => {
      calcularDistancia();
    }, 1000);
  };

  return (
    <ScrollView style={styles.container}>

      <Text style={styles.titulo}>
        🚗 Localizador de Vehículo
      </Text>

      {ubicacionActual && (
        <View style={styles.card}>
          <Text style={styles.subtitulo}>
            Mi Ubicación Actual
          </Text>

          <Text>
            Latitud:
            {" "}
            {ubicacionActual.latitude}
          </Text>

          <Text>
            Longitud:
            {" "}
            {ubicacionActual.longitude}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.btnGuardar}
        onPress={guardarVehiculo}
      >
        <Text style={styles.textoBoton}>
          📍 Guardar Ubicación
        </Text>
      </TouchableOpacity>

      {vehiculo && (
        <View style={styles.card}>

          <Text style={styles.subtitulo}>
            Vehículo Estacionado
          </Text>

          <Text>
            Fecha:
          </Text>

          <Text>
            {vehiculo.fecha}
          </Text>

          <Text>
            Latitud:
            {" "}
            {vehiculo.latitude}
          </Text>

          <Text>
            Longitud:
            {" "}
            {vehiculo.longitude}
          </Text>

        </View>
      )}

      <TouchableOpacity
        style={styles.btnBuscar}
        onPress={encontrarVehiculo}
      >
        <Text style={styles.textoBoton}>
          🚗 Encontrar Mi Vehículo
        </Text>
      </TouchableOpacity>

      {distancia && (
        <View style={styles.card}>
          <Text style={styles.distancia}>
            Distancia:
            {" "}
            {distancia}
            {" "}
            metros
          </Text>
        </View>
      )}

      {ubicacionActual && vehiculo && (
        <MapView
          style={styles.mapa}
          region={{
            latitude:
              ubicacionActual.latitude,
            longitude:
              ubicacionActual.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          <Marker
            coordinate={{
              latitude:
                ubicacionActual.latitude,
              longitude:
                ubicacionActual.longitude,
            }}
            title="Mi Ubicación"
            pinColor="blue"
          />

          <Marker
            coordinate={{
              latitude:
                vehiculo.latitude,
              longitude:
                vehiculo.longitude,
            }}
            title="Mi Vehículo"
            pinColor="red"
          />
        </MapView>
      )}

      <TouchableOpacity
        style={styles.btnEliminar}
        onPress={eliminarVehiculo}
      >
        <Text style={styles.textoBoton}>
          🗑️ Eliminar Ubicación
        </Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
    paddingHorizontal: 15,
    backgroundColor: "#f5f5f5",
  },

  titulo: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },

  subtitulo: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },

  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 2,
  },

  btnGuardar: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },

  btnBuscar: {
    backgroundColor: "#2196F3",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },

  btnEliminar: {
    backgroundColor: "#f44336",
    padding: 15,
    borderRadius: 10,
    marginVertical: 15,
  },

  textoBoton: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },

  distancia: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },

  mapa: {
    height: 350,
    borderRadius: 10,
    marginTop: 10,
  },
});