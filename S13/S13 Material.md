# Semana 13 · Solicitud de permisos en Android e iOS

**Curso:** Desarrollo de Aplicaciones Móviles  
**Docente:** Ing. Walter Chamorro Palomino  
**Unidad 3:** Gestión del hardware y funciones avanzadas de aplicaciones móviles  
**Facultad:** Ingeniería de Sistemas e Informática

> **Resumen rápido**  
> Android e iOS exigen autorización explícita antes de acceder a recursos sensibles como cámara, ubicación, micrófono o almacenamiento. En Expo, cada módulo tiene su propio método de solicitud y el resultado puede ser concedido, denegado o bloqueado.

---

## 1. Datos de la unidad

**Logro de la Unidad 3**  
Al finalizar la unidad, el estudiante desarrolla aplicaciones móviles híbridas complejas que integran sensores, notificaciones y manejo de errores.

**Semanas:** 11, 12, 13, 14 y 15.

### Sistema de evaluación

| Componente | Peso |
|---|---:|
| APF1 | 10 % |
| APF2 | 20 % |
| APF3 | 30 % |
| Proyecto (PROY) | 40 % |

**Promedio final:** `(10 %) APF1 + (20 %) APF2 + (30 %) APF3 + (40 %) PROY`

---

## 2. Logro y contenido de la semana

**Logro de la Semana 13**  
Al finalizar la semana, el estudiante comprende la importancia de la solicitud de permisos en Android e iOS y es capaz de implementar correctamente el manejo de permisos en aplicaciones móviles desarrolladas con React Native, garantizando la seguridad y privacidad de los usuarios.

**Contenido:**

- Solicitud de permisos en Android e iOS.
- Creación de una aplicación incorporando la solicitud de permisos.

---

## 3. Repaso de la sesión anterior

**Temas trabajados:**

- Acceso a sensores del dispositivo: GPS, acelerómetro, etc.
- Uso de bibliotecas como Expo APIs.

### Preguntas de repaso

**1. ¿Cuál es la librería de Expo utilizada para acceder a sensores como el acelerómetro y el giroscopio en React Native?**

- **A)** `expo-location`
- **B)** `expo-sensors`
- **C)** `expo-camera`
- **D)** `expo-device`

**2. ¿Para qué se utiliza el sensor GPS en una aplicación móvil desarrollada con React Native?**

- **A)** Para detectar la orientación del dispositivo.
- **B)** Para medir la temperatura ambiental.
- **C)** Para obtener la ubicación geográfica del usuario.
- **D)** Para capturar imágenes en tiempo real.

**3. El acelerómetro permite detectar:**

- **A)** Cambios en la posición del dispositivo en el espacio tridimensional.
- **B)** El nivel de batería del dispositivo.
- **C)** La velocidad de conexión a Internet.
- **D)** El número de pasos del usuario.

**4. ¿Cuál de las siguientes librerías de Expo se usa para obtener la ubicación actual del usuario?**

- **A)** `expo-sensors`
- **B)** `expo-geodata`
- **C)** `expo-gps`
- **D)** `expo-location`

**5. El giroscopio en React Native se utiliza principalmente para:**

- **A)** Capturar imágenes del entorno.
- **B)** Calcular la distancia recorrida.
- **C)** Medir la intensidad de la señal Wi-Fi.
- **D)** Detectar la rotación o inclinación del dispositivo.

---

## 4. Conocimientos previos

- ¿Qué tipo de recursos del dispositivo crees que requieren solicitar permisos antes de poder usarlos en una aplicación móvil?
- ¿Por qué consideras importante pedir autorización al usuario antes de acceder a funciones como la cámara o la ubicación?

---

## 5. Utilidad del tema

¿Por qué es importante la solicitud de permisos en Android e iOS en aplicaciones móviles con React Native?

> Garantiza la seguridad y privacidad del usuario, permitiendo que la aplicación solo acceda a funciones sensibles del dispositivo —cámara, ubicación o micrófono— con el consentimiento del usuario. Además, en Android e iOS es un requisito obligatorio del sistema operativo para evitar el uso no autorizado de los recursos del dispositivo.

---

## 6. Inicio: video de introducción

**Video de YouTube:** <https://www.youtube.com/watch?v=bGzKRXN5Ff8>

**Título:** Cómo dar y quitar permisos a aplicaciones en Android.

**Preguntas para comentar:**

- ¿Qué opinas de lo que has visto en este video?
- Los participantes responden de forma oral.

---

## 7. Desarrollo del tema

### 7.1 ¿Por qué se deben pedir permisos?

Cuando una aplicación móvil necesita acceder a recursos del dispositivo —cámara, GPS, contactos o sensores— debe solicitar permisos al usuario. Esto es fundamental por motivos de privacidad y seguridad.

Tanto Android como iOS protegen la información y el hardware del dispositivo. Antes de usar cualquier sensor o funcionalidad sensible, la aplicación debe pedir autorización explícita al usuario.

**Ejemplos de recursos que requieren permiso:**

- Acceso a la cámara.
- Acceso a la ubicación (GPS).
- Acceso al micrófono.
- Acceso al almacenamiento.

### 7.2 ¿Cómo se gestionan los permisos en React Native?

React Native, especialmente cuando se usa con Expo, simplifica este proceso mediante librerías que ya manejan los permisos por ti.

Cada módulo tiene su propio método para solicitar permisos:

| Módulo | Método de solicitud |
|---|---|
| `expo-camera` | `Camera.requestCameraPermissionsAsync()` |
| `expo-location` | `Location.requestForegroundPermissionsAsync()` |
| `expo-media-library` | `MediaLibrary.requestPermissionsAsync()` |
| `expo-sensors` | Algunos sensores no necesitan permisos explícitos. |

> **Nota de compatibilidad:** el ejemplo con `<Camera>` y `Camera.requestCameraPermissionsAsync()` corresponde a versiones anteriores de `expo-camera`. En la versión actual se usa `<CameraView>` y el hook `useCameraPermissions()`; la lógica de permisos es la misma.

### 7.3 Ejemplo: permiso de ubicación

```js
import * as Location from "expo-location";

useEffect(() => {
  (async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      alert("Permiso de ubicación denegado");
      return;
    }

    // Aquí se usa la ubicación obtenida.
  })();
}, []);
```

### 7.4 Estados posibles de un permiso

Al solicitar un permiso pueden darse tres resultados:

| Estado | Significado |
|---|---|
| **Granted** (concedido) | El usuario aceptó. |
| **Denied** (denegado) | El usuario lo rechazó. |
| **Blocked** (bloqueado) | El usuario lo bloqueó desde la configuración del sistema. |

### 7.5 Buenas prácticas

- Pedir el permiso solo cuando sea necesario.
- Explicar al usuario por qué se necesita.
- Controlar los errores si el permiso es rechazado.
- En iOS, declarar los permisos en `Info.plist`; en Android, en `AndroidManifest.xml`.

### 7.6 Ejemplo práctico: cámara

```js
import { Camera } from "expo-camera";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

export default function App() {
  const [permission, setPermission] = useState(null);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setPermission(status === "granted");
    })();
  }, []);

  if (permission === null) {
    return (
      <View>
        <Text>Solicitando permisos...</Text>
      </View>
    );
  }

  if (permission === false) {
    return (
      <View>
        <Text>Permiso denegado</Text>
      </View>
    );
  }

  return <Camera style={{ flex: 1 }} />;
}
```

---

## 8. Práctica

### Ejercicio 01: grabadora de voz

**Enunciado**  
Desarrolle una aplicación móvil en React Native que realice lo siguiente:

- Grabe un audio con el micrófono.
- Guarde las grabaciones usando `AsyncStorage`.
- Permita reproducir, eliminar y renombrar grabaciones desde una lista.

**Instalación:**

```bash
npx expo install expo-audio
npx expo install @react-native-async-storage/async-storage
npx expo install @expo/vector-icons
```

**Importaciones:**

```js
import { Audio } from "expo-av";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";
```

> **Nota:** el material original instala `expo-audio`, pero el ejemplo importa `Audio` desde `expo-av`. Verifica qué paquete corresponde a tu versión de Expo y evita mezclar ambos.

**Para ejecutar en un dispositivo físico:**

```bash
npx expo start --lan
```

**Pantallas de referencia:**

- **Inicio:** título «Grabadora de Voz» y controles para iniciar o detener la grabación.
- **Lista de grabaciones:** cada elemento muestra el nombre o la fecha de grabación, por ejemplo «Grabación 10/31/2025, 2:37:19 PM», y acciones para reproducir, renombrar o eliminar.

### Ejercicio 02: localizador de vehículo (actividad grupal)

**Enunciado**  
Desarrolle una aplicación móvil en React Native que permita al usuario guardar la ubicación donde estacionó su vehículo y posteriormente encontrarlo.

**Requisitos:**

- Obtener la ubicación GPS actual.
- Guardar la ubicación del vehículo.
- Guardar la fecha y hora.
- Recuperar los datos al abrir la aplicación.
- Calcular la distancia entre el usuario y el vehículo.
- Mostrar ambos puntos en un mapa.
- Eliminar la ubicación guardada.

**Instalación:**

```bash
npx expo install expo-location
npx expo install react-native-maps
npx expo install @react-native-async-storage/async-storage
```

**Para ejecutar en un dispositivo físico:**

```bash
npx expo start --lan
```

**Flujo del sistema:**

```text
Usuario estaciona
  └─ GPS obtiene coordenadas
       └─ Guardar en AsyncStorage

Horas después
  └─ Encontrar vehículo
       └─ Obtener GPS actual
            └─ Calcular distancia
                 └─ Mostrar mapa
```

**Pantalla de referencia:** «Localizador de Vehículo», con la ubicación actual, latitud y longitud, y botones para «Guardar ubicación» y «Eliminar ubicación».

---

## 9. Resumen de la clase

- En React Native, la solicitud de permisos permite que las aplicaciones móviles accedan de forma segura a los recursos del dispositivo, como la cámara, la ubicación, el micrófono o el almacenamiento.
- Tanto Android como iOS requieren que el usuario otorgue autorización explícita antes de usar estos recursos, por razones de privacidad y seguridad.
- En proyectos con Expo, cada módulo ofrece su propia función para pedir permisos, como `Camera.requestCameraPermissionsAsync()` o `Location.requestForegroundPermissionsAsync()`.
- En proyectos sin Expo, se pueden gestionar con librerías como `react-native-permissions`, además de declarar los permisos en los archivos de configuración (`AndroidManifest.xml` e `Info.plist`).
- El flujo general consiste en solicitar el permiso, verificar la respuesta del usuario (permitido o denegado) y actuar según el resultado.

---

## 10. Preguntas de cierre

- ¿Por qué una aplicación necesita pedir permisos al usuario en su dispositivo?
- ¿Qué puede pasar si una app no solicita correctamente los permisos que necesita?

---

## 11. Conclusiones

1. La gestión de permisos es esencial para proteger la privacidad y garantizar la seguridad de los usuarios.
2. React Native facilita la solicitud de permisos mediante APIs o librerías integradas como Expo.
3. Los permisos deben solicitarse solo cuando realmente sean necesarios y explicarse claramente al usuario.
4. Declarar correctamente los permisos en los archivos de configuración evita errores de ejecución.
5. Comprender y manejar los distintos estados del permiso —concedido, denegado y bloqueado— es clave para una buena experiencia de usuario.
