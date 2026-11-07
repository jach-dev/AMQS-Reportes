import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Image, StyleSheet, Text, View } from 'react-native';

export default function App() {
  const cameraRef = useRef(null);
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [mostrarCamara, setMostrarCamara] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);

  useEffect(() => {
    const cargarFoto = async () => {
      const photo = await AsyncStorage.getItem("ultimaFoto");
      if (photo) {
        setPhotoUri(photo);
      }
    };

    cargarFoto();

  }, []);

  if (!permiso) return <View />
  if (!permiso.granted) {
    return (
      <View style={styles.container}>
        <Text>Se necesita permiso para usar la cámara</Text>
        <Button title='Conceder permiso' onPress={pedirPermiso} />
      </View>
    );
  }

  //Tomar la foto y guardar en almacenamiento local del dispositivo
  const tomarFoto = async () => {
    if (cameraRef.current) {
      const foto = await cameraRef.current.takePictureAsync();
      setPhotoUri(foto.uri);
      await AsyncStorage.setItem("ultimaFoto", foto.uri);
      setMostrarCamara(false);
    }
  };

  //Eliminar la foto guardada
  const eliminarFoto = () => {
    Alert.alert(
      "Eliminar foto",
      "¿Está seguro de eliminar la foto guardada?",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("ultimaFoto");
            setPhotoUri(null);
          },
        },
      ],
    )
  };

  return (
    <View style={styles.container}>
      {!mostrarCamara ? (
        <>
          <Text style={styles.title}>Mi Galería Local</Text>
          {photoUri ? (
            <>
              <Image source={{ uri: photoUri }} style={styles.image} />
              <Button title='Eliminar foto' onPress={eliminarFoto} />
            </>
          ) : (
            <Text>No hay foto guardada</Text>
          )}

          <View>
            <Button title='Tomar nueva foto' onPress={() => setMostrarCamara(true)} />
          </View>
        </>
      ) : (
        <>
          <CameraView style={styles.camera} ref={cameraRef} />
          <View style={styles.botones}>
            <Button title='Tomar foto' onPress={tomarFoto} />
            <Button title='Cancelar' onPress={() => setMostrarCamara(false)} />
          </View>
        </>
      )
      }
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: "red",
  },
  image: {
    width: 250,
    height: 250,
    marginVertical: 20,
    borderRadius: 10,
  },
  camera: {
    width: "100%",
    height: "80%",
  },
  botones: {
    flexDirection: "row",
    justifyContent: 'space-around',
    width: '100%',
    padding: 10,
  },
});
