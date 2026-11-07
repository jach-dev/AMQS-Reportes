import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Button,
  Alert,
  ScrollView,
} from "react-native";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function App() {
  const [location, setLocation] = useState(null);
  const [savedLocations, setSavedLocations] = useState([]);

  useEffect(() => {
    obtenerUbicacionInicial();
    cargarUbicacionesGuardadas();
  }, []);

  const obtenerUbicacionInicial = async () => {
    try {
      const gpsEnabled = await Location.hasServicesEnabledAsync();
      if (!gpsEnabled) {
        Alert.alert(
          "GPS desactivado",
          "Active los servicios de ubicación."
        );
        return;
      }

      const { status } =
        await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permiso denegado",
          "No se puede acceder a la ubicación."
        );
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      console.log(
        "Latitud:",
        current.coords.latitude,
        "Longitud:",
        current.coords.longitude
      );

      setLocation(current);
    } catch (error) {
      console.log("ERROR:", error);
      Alert.alert(
        "Error",
        error.message || "No se pudo obtener la ubicación."
      );
    }
  };

  const cargarUbicacionesGuardadas = async () => {
    try {
      const stored = await AsyncStorage.getItem("ubicaciones");
      if (stored) {
        setSavedLocations(JSON.parse(stored));
      }
    } catch (error) {
      console.log(error);
    }
  };

  const guardarUbicacion = async () => {
    try {
      if (!location) {
        Alert.alert(
          "Aviso",
          "Todavía no se ha obtenido la ubicación."
        );
        return;
      }

      const nueva = {
        lat: location.coords.latitude,
        lon: location.coords.longitude,
        fecha: new Date().toLocaleString(),
      };

      const nuevasUbicaciones = [...savedLocations, nueva];
      setSavedLocations(nuevasUbicaciones);

      await AsyncStorage.setItem(
        "ubicaciones",
        JSON.stringify(nuevasUbicaciones)
      );

      Alert.alert(
        "Guardado",
        "Ubicación guardada correctamente."
      );
    } catch (error) {
      console.log(error);
      Alert.alert("Error", "No se pudo guardar la ubicación.");
    }
  };

  const actualizarUbicacion = async () => {
    try {
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      console.log(
        "Nueva ubicación:",
        current.coords.latitude,
        current.coords.longitude
      );
      setLocation(current);
      Alert.alert(
        "Actualizado",
        "Ubicación actualizada correctamente."
      );
    } catch (error) {
      console.log(error);
      Alert.alert(
        "Error",
        error.message || "No se pudo actualizar la ubicación."
      );
    }
  };

  const eliminarUbicaciones = async () => {
    try {
      await AsyncStorage.removeItem("ubicaciones");
      setSavedLocations([]);
      Alert.alert(
        "Eliminadas",
        "Todas las ubicaciones fueron eliminadas."
      );
    } catch (error) {
      console.log(error);
      Alert.alert(
        "Error",
        "No se pudieron eliminar las ubicaciones."
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Rastreador GPS con Mapa y Almacenamiento
      </Text>

      {location ? (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={true}
          followsUserLocation={true}
          showsMyLocationButton={true}
          loadingEnabled={true}
        >
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="Mi ubicación"
            description="Ubicación actual"
          />
        </MapView>
      ) : (
        <Text style={styles.text}>
          Obteniendo ubicación...
        </Text>
      )}

      <View style={styles.buttonContainer}>
        <Button
          title="Guardar ubicación"
          onPress={guardarUbicacion}
          color="#4CAF50"
        />

        <Button
          title="Actualizar"
          onPress={actualizarUbicacion}
          color="#2196F3"
        />

        <Button
          title="Eliminar todas"
          onPress={eliminarUbicaciones}
          color="#F44336"
        />
      </View>

      <ScrollView style={styles.savedList}>
        <Text style={styles.subtitle}>
          Ubicaciones guardadas:
        </Text>

        {savedLocations.length === 0 ? (
          <Text style={styles.empty}>
            No hay ubicaciones guardadas.
          </Text>
        ) : (
          savedLocations.map((loc, index) => (
            <View key={index} style={styles.locationBox}>
              <Text style={styles.locationText}>
                Latitud: {loc.lat.toFixed(5)} | Longitud:{" "}
                {loc.lon.toFixed(5)}
              </Text>

              <Text style={styles.dateText}>
                Fecha y hora: {loc.fecha}
              </Text>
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
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    paddingTop: 30,
  },

  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    color: "red",
    textAlign: "center",
  },

  map: {
    width: "90%",
    height: 350,
    borderRadius: 10,
    marginVertical: 10,
  },

  buttonContainer: {
    width: "90%",
    marginBottom: 10,
    gap: 8,
  },

  subtitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1A237E",
    marginBottom: 5,
  },

  savedList: {
    width: "90%",
    backgroundColor: "#BBDEFB",
    padding: 10,
    borderRadius: 8,
    marginTop: 5,
    marginBottom: 20,
  },

  locationBox: {
    backgroundColor: "#E3F2FD",
    padding: 8,
    borderRadius: 8,
    marginVertical: 5,
  },

  locationText: {
    fontSize: 14,
    color: "#0D47A1",
  },

  dateText: {
    fontSize: 12,
    color: "#555",
  },

  empty: {
    color: "#777",
    fontStyle: "italic",
  },

  text: {
    fontSize: 16,
    marginVertical: 20,
  },
});