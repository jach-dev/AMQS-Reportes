# Semana 12 · Acceso a sensores del dispositivo

**Curso:** Desarrollo de Aplicaciones Móviles  
**Docente:** Ing. Walter Chamorro Palomino  
**Unidad 3:** Gestión del hardware y funciones avanzadas de aplicaciones móviles  
**Facultad:** Ingeniería de Sistemas e Informática

> **Resumen rápido**  
> React Native accede a los sensores con APIs de Expo: `expo-location` para el GPS y `expo-sensors` para el acelerómetro y el giroscopio. El GPS requiere permisos, los listeners deben detenerse al desmontar el componente y los datos pueden persistir con `AsyncStorage`.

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

**Logro de la Semana 12**  
Al finalizar la semana, el estudiante utiliza adecuadamente los sensores del dispositivo móvil (GPS, acelerómetro, giroscopio, entre otros) en aplicaciones desarrolladas con React Native, aplicando buenas prácticas en la gestión de permisos y el uso eficiente de los recursos del dispositivo.

**Contenido:**

- Acceso a sensores del dispositivo: GPS, acelerómetro, etc.
- Uso de bibliotecas como `react-native-sensors` o las APIs de Expo.
- Creación de una aplicación que use los sensores del equipo.

---

## 3. Repaso de la sesión anterior

**Temas trabajados:**

- Acceso a la cámara del dispositivo.
- Creación de una aplicación que usa la cámara para tomar fotos.

### Preguntas de repaso

**1. ¿Qué biblioteca se utiliza comúnmente en React Native para acceder a la cámara del dispositivo?**

- **A)** `react-native-camera-view`
- **B)** `expo-camera`
- **C)** `react-native-photo`
- **D)** `expo-image-picker`

**2. ¿Cuál es la función principal del hook `useCameraPermissions()` en `expo-camera`?**

- **A)** Cambiar la resolución de la cámara.
- **B)** Controlar el enfoque automático.
- **C)** Solicitar y verificar permisos de uso de la cámara.
- **D)** Guardar fotos en el almacenamiento local.

**3. ¿Qué hace el método `takePictureAsync()` en la cámara de React Native?**

- **A)** Inicia la cámara del dispositivo.
- **B)** Abre la galería de fotos.
- **C)** Solicita permisos de almacenamiento.
- **D)** Toma una foto y devuelve su URI.

**4. ¿Qué significa la condición `if (!permission.granted)` en una aplicación con `expo-camera`?**

- **A)** Que la cámara está en uso.
- **B)** Que los permisos fueron concedidos.
- **C)** Que los permisos aún no fueron otorgados.
- **D)** Que el dispositivo no tiene cámara.

**5. ¿Para qué sirve la propiedad `ref` en el componente `<CameraView>`?**

- **A)** Para ajustar el tamaño del visor.
- **B)** Para solicitar permisos de cámara.
- **C)** Para mostrar mensajes de alerta.
- **D)** Para acceder a los métodos internos del componente, como `takePictureAsync()`.

---

## 4. Conocimientos previos

- ¿Qué tipos de sensores conoces que pueden estar integrados en un teléfono móvil y para qué crees que podrían utilizarse en una aplicación?
- ¿Por qué consideras importante que una aplicación móvil pueda acceder a los sensores del dispositivo, como el GPS o el acelerómetro?

---

## 5. Utilidad del tema

¿Por qué es importante conocer el procedimiento de acceso a los sensores del dispositivo en el diseño de aplicaciones móviles en React Native?

> Permite integrar funciones avanzadas como ubicación, movimiento o detección ambiental, mejorando la experiencia del usuario y optimizando el rendimiento de la aplicación al usar correctamente los permisos y los recursos del dispositivo.

---

## 6. Inicio: video de introducción

**Video de YouTube:** <https://www.youtube.com/watch?v=3W7DFdcpQ70>

**Título:** Cómo saber qué sensores tiene mi móvil y si funcionan correctamente.

**Preguntas para comentar:**

- ¿Qué opinas de lo que has visto en este video?
- Los participantes responden de forma oral.

---

## 7. Desarrollo del tema

### 7.1 ¿Qué permite React Native?

React Native permite acceder a varios sensores físicos del dispositivo móvil —ubicación, movimiento u orientación— mediante APIs nativas o librerías externas, especialmente a través del ecosistema de Expo.

Estos sensores permiten que las aplicaciones móviles sean interactivas, contextuales y más inteligentes, adaptándose al entorno del usuario.

### 7.2 GPS (ubicación del dispositivo)

El GPS permite obtener la ubicación geográfica actual del dispositivo, incluyendo latitud, longitud, altitud y precisión.

**Librería utilizada:** `expo-location`

**Ejemplo básico:**

```js
import * as Location from "expo-location";

const obtenerUbicacion = async () => {
  let { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== "granted") {
    alert("Permiso denegado para acceder a la ubicación");
    return;
  }

  let location = await Location.getCurrentPositionAsync({});
  console.log(location.coords.latitude, location.coords.longitude);
};
```

**Usos comunes:**

- Mapas interactivos.
- Rastrear recorridos (delivery, transporte).
- Mostrar lugares cercanos o servicios locales.

### 7.3 Acelerómetro

El acelerómetro mide la aceleración del dispositivo en los ejes X, Y y Z. Se usa para detectar movimiento, inclinación o sacudidas del teléfono.

**Librería utilizada:** `expo-sensors`

**Ejemplo básico:**

```js
import { Accelerometer } from "expo-sensors";

Accelerometer.addListener(({ x, y, z }) => {
  console.log(`X: ${x}, Y: ${y}, Z: ${z}`);
});
```

**Usos comunes:**

- Juegos que reaccionan al movimiento.
- Contadores de pasos.
- Detección de caídas o cambios bruscos de movimiento.

### 7.4 Giroscopio

El giroscopio mide la rotación del dispositivo en los tres ejes (roll, pitch y yaw). Permite detectar hacia dónde se mueve o gira el teléfono.

**Librería utilizada:** `expo-sensors`

**Ejemplo básico:**

```js
import { Gyroscope } from "expo-sensors";

Gyroscope.addListener(({ x, y, z }) => {
  console.log(`Rotación: X=${x}, Y=${y}, Z=${z}`);
});
```

**Usos comunes:**

- Realidad aumentada (AR).
- Aplicaciones de cámara con rotación automática.
- Juegos de conducción o simulación.

### 7.5 Otros sensores disponibles

Expo y React Native también permiten usar:

| Sensor | Función |
|---|---|
| Barómetro | Medir la presión atmosférica. |
| Magnetómetro | Detectar campos magnéticos (brújula). |
| Podómetro (`Pedometer`) | Contar pasos. |
| `DeviceMotion` | Combinar acelerómetro y giroscopio. |

### 7.6 Permisos y buenas prácticas

- Solicitar permisos al usuario antes de acceder a sensores sensibles como el GPS.
- Usar los sensores solo cuando sean necesarios para no consumir batería.
- Detener los listeners o suscripciones cuando el componente se desmonte.

---

## 8. Práctica

### Ejercicio 01: rastreador GPS con mapa y almacenamiento

**Enunciado**  
Desarrolle una aplicación móvil en React Native que realice lo siguiente:

- Acceda al GPS del dispositivo.
- Pida permisos de ubicación.
- Muestre la ubicación actual en un mapa de Google Maps con `react-native-maps`.
- Permita guardar coordenadas en `AsyncStorage`.
- Muestre la lista de ubicaciones guardadas.
- Permita eliminar todas las ubicaciones.
- Use un diseño visual con colores y estilo moderno.

**Instalación:**

```bash
npx expo install expo-location react-native-maps @react-native-async-storage/async-storage
```

**Importaciones:**

```js
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
```

**Para ejecutar en un dispositivo físico:**

```bash
npx expo start --lan
```

**Pantallas de referencia:**

- **Inicio:** título «Rastreador GPS con Mapa y Almacenamiento», mapa centrado en la ubicación actual, botón «Guardar ubicación» y lista «Ubicaciones guardadas» vacía.
- **Confirmación:** mensaje «Ubicación guardada correctamente».
- **Lista:** cada registro muestra latitud, longitud y fecha/hora de captura.

### Ejercicio 02: rastreador de sensores

**Enunciado**  
Desarrolle una aplicación móvil en React Native que realice lo siguiente:

- Lea los datos del acelerómetro y del giroscopio cada 500 ms.
- Muestre en tiempo real las lecturas X, Y y Z.
- Permita guardar una lectura en la memoria local con `AsyncStorage`.
- Muestre un historial de lecturas anteriores.
- Permita borrar el historial completo.

**Instalación:**

```bash
npx expo install expo-sensors @react-native-async-storage/async-storage
```

**Importaciones:**

```js
import { Accelerometer, Gyroscope } from "expo-sensors";
import AsyncStorage from "@react-native-async-storage/async-storage";
```

**Para ejecutar en un dispositivo físico:**

```bash
npx expo start --lan
```

**Pantallas de referencia:**

- **Inicio:** título «Rastreador de Sensores», lecturas en vivo del acelerómetro y del giroscopio, y mensaje «No hay lecturas guardadas» cuando el historial está vacío.
- **Confirmación:** mensaje «Lectura almacenada en historial».
- **Historial:** cada registro muestra la hora, los valores del acelerómetro y los valores del giroscopio.

### Ejercicio propuesto: lugares favoritos

**Enunciado**  
Desarrolle una aplicación móvil en React Native que permita guardar lugares importantes. Ejemplos:

- Mi casa.
- Universidad.
- Trabajo.
- Mercado.

**Funciones:**

- Obtener la ubicación actual.
- Guardar coordenadas.
- Mostrar marcadores en el mapa.
- Editar y eliminar ubicaciones.

**Instalación:**

```bash
npx expo install expo-location
npx expo install react-native-maps
npx expo install @react-native-async-storage/async-storage
```

**Pantalla de referencia:** «Mis Lugares Favoritos GPS», con mapa, coordenadas actuales, campo para el nombre del lugar y listado de lugares guardados.

---

## 9. Resumen de la clase

En React Native es posible acceder a los sensores del dispositivo móvil —GPS, acelerómetro, giroscopio, magnetómetro, entre otros— mediante APIs nativas o librerías externas.

Estos sensores permiten obtener información del entorno físico o del movimiento del dispositivo, lo cual es muy útil en aplicaciones que requieren ubicación, monitoreo de actividad física, orientación o realidad aumentada.

**Puntos clave:**

- `expo-location` se usa para la ubicación y requiere permisos.
- `expo-sensors` se usa para acelerómetro, giroscopio y otros sensores de movimiento.
- Los listeners deben detenerse al desmontar el componente.
- `AsyncStorage` permite conservar ubicaciones o lecturas entre sesiones.

---

## 10. Preguntas de cierre

- ¿Cómo contribuye el uso de sensores como el GPS o el acelerómetro a mejorar la experiencia del usuario en una aplicación móvil desarrollada con React Native?
- ¿De qué manera el acceso a diferentes sensores del dispositivo puede influir en el rendimiento y el consumo de batería de una aplicación móvil en React Native?

---

## 11. Conclusiones

1. **React Native** facilita la integración con los sensores del dispositivo mediante librerías y APIs, permitiendo crear aplicaciones que aprovechan el hardware del teléfono.
2. El uso de sensores como el **GPS**, el **acelerómetro** o el **giroscopio** amplía las posibilidades de interacción y funcionalidad, ofreciendo experiencias más dinámicas y personalizadas.
3. Es importante gestionar correctamente los **permisos del sistema operativo** (Android/iOS) para acceder a los sensores y proteger la privacidad del usuario.
4. Librerías como **`expo-sensors`** o **`react-native-sensors`** simplifican la obtención de datos de movimiento, ubicación u orientación sin necesidad de programar directamente en código nativo.
5. En conjunto, el acceso a sensores convierte a React Native en una herramienta potente para desarrollar aplicaciones **inteligentes, interactivas y contextualmente conscientes**.
