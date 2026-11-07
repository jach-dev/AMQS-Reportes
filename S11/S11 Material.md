# Semana 11 · Acceso a la cámara del dispositivo

**Curso:** Desarrollo de Aplicaciones Móviles  
**Docente:** Ing. Walter Chamorro Palomino  
**Unidad 3:** Gestión del hardware y funciones avanzadas de aplicaciones móviles  
**Facultad:** Ingeniería de Sistemas e Informática

> **Resumen rápido**  
> En React Native, la cámara se integra con `expo-camera`. El flujo es: solicitar permiso → mostrar `CameraView` → capturar con `takePictureAsync()` → guardar la URI de la foto, por ejemplo en `AsyncStorage`.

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

**Logro de la Semana 11**  
Al finalizar la semana, el estudiante comprende y aplica el procedimiento para acceder y utilizar la cámara del dispositivo en React Native, gestionando permisos, captura y almacenamiento de imágenes, con el fin de integrar esta funcionalidad de forma eficiente y segura en aplicaciones móviles.

**Contenido:**

- Acceso a la cámara del dispositivo.
- Creación de una aplicación que use la cámara para tomar fotos.

---

## 3. Repaso de la sesión anterior

**Temas trabajados:**

- Hooks `useState` y `useEffect`.
- Funciones `fetch` y `axios`.
- Almacenamiento local con `AsyncStorage`.
- React Native.

### Preguntas de repaso

**1. ¿Cuál es la principal ventaja de utilizar `useEffect` con un arreglo de dependencias vacío (`[]`) al consumir una API?**

- **A)** Permite actualizar el estado en cada renderizado del componente.
- **B)** Ejecuta el efecto una sola vez cuando el componente se monta, evitando solicitudes repetidas.
- **C)** Garantiza que la información obtenida se almacene automáticamente en `AsyncStorage`.
- **D)** Permite modificar directamente las propiedades del componente.

**2. Analice el siguiente fragmento de código:**

```js
const [usuarios, setUsuarios] = useState([]);

useEffect(() => {
  fetch("https://api.com/users")
    .then((response) => response.json())
    .then((data) => setUsuarios(data));
}, []);
```

**¿Cuál sería la consecuencia más probable si se elimina el arreglo vacío `[]`?**

- **A)** La aplicación no podrá acceder a Internet.
- **B)** El estado `usuarios` dejará de actualizarse.
- **C)** La solicitud a la API se ejecutará en cada renderizado, pudiendo generar un ciclo innecesario de peticiones.
- **D)** El método `fetch()` se convertirá automáticamente en una función asíncrona.

**3. Respecto a `fetch` y `axios`, ¿cuál de las siguientes afirmaciones es correcta?**

- **A)** Axios convierte automáticamente las respuestas JSON en objetos JavaScript, mientras que `fetch` requiere llamar a `response.json()`.
- **B)** `fetch` permite realizar solicitudes HTTP y Axios solo permite almacenar datos localmente.
- **C)** Axios únicamente funciona en aplicaciones web y no en React Native.
- **D)** `fetch` y Axios son idénticos y no presentan diferencias funcionales.

**4. Una aplicación React Native debe descargar información de una API, almacenarla localmente para su uso sin conexión y mostrarla en pantalla. ¿Cuál sería la estrategia más adecuada?**

- **A)** Utilizar únicamente `useState`, ya que este hook conserva la información incluso después de cerrar la aplicación.
- **B)** Utilizar `fetch` o `axios` para obtener los datos, `AsyncStorage` para almacenarlos localmente y `useEffect` para ejecutar el proceso al iniciar la aplicación.
- **C)** Utilizar únicamente `AsyncStorage`, ya que este puede obtener datos directamente desde una API.
- **D)** Utilizar `useEffect` sin emplear ningún mecanismo de almacenamiento local.

**5. Analice el siguiente fragmento de código:**

```js
const guardarUsuario = async () => {
  const usuario = {
    dni: "12345678",
    nombre: "Juan Pérez",
  };

  await AsyncStorage.setItem(
    "usuario",
    JSON.stringify(usuario)
  );
};
```

**¿Cuál es la finalidad principal de utilizar `JSON.stringify(usuario)` antes de almacenar el objeto en `AsyncStorage`?**

- **A)** Convertir el objeto en una cadena de texto para que pueda ser almacenado correctamente.
- **B)** Encriptar la información antes de guardarla en el dispositivo.
- **C)** Reducir el tamaño de los datos almacenados en memoria.
- **D)** Permitir que `AsyncStorage` almacene directamente objetos JavaScript sin conversión.

---

## 4. Conocimientos previos

- ¿Por qué es importante solicitar y gestionar correctamente los permisos al usar la cámara en una aplicación móvil?
- ¿Cómo contribuye el uso de la cámara a mejorar la funcionalidad y experiencia del usuario en una aplicación desarrollada con React Native?

---

## 5. Utilidad del tema

¿Por qué es importante conocer el procedimiento de acceso a la cámara del dispositivo en el diseño de aplicaciones móviles en React Native?

> Permite integrar correctamente esta funcionalidad en las aplicaciones móviles, garantizando que los permisos, la captura de imágenes y el almacenamiento se realicen de forma segura, eficiente y compatible con distintos dispositivos. Además, ayuda a evitar errores comunes y mejora la experiencia del usuario al interactuar con la cámara dentro de la aplicación.

---

## 6. Inicio: video de introducción

**Video de YouTube:** <https://www.youtube.com/watch?v=fjvURMqtTEE>

**Preguntas para comentar:**

- ¿Qué opinas de lo que has visto en este video?
- Los participantes responden de forma oral.

---

## 7. Desarrollo del tema

### 7.1 ¿Qué es el acceso a la cámara?

El acceso a la cámara permite que una aplicación móvil utilice la cámara del dispositivo —frontal o trasera— para tomar fotos o grabar videos.

### 7.2 Librerías disponibles

| Entorno | Librería | Observación |
|---|---|---|
| Expo | `expo-camera` | Librería usada en el curso. |
| React Native CLI | `react-native-camera` | Alternativa para proyectos sin Expo. |

### 7.3 ¿Cómo funciona?

1. Al iniciar, la app pide permiso para acceder a la cámara.
2. Si el usuario acepta, se muestra la vista de la cámara.
3. Al presionar el botón de captura, la app toma una foto y muestra una vista previa.
4. El botón de captura permite volver a tomar otra foto.

### 7.4 Mejoras posibles

- Guardar las fotos en el almacenamiento local.
- Subir la imagen a una API o a la nube.
- Combinar con `AsyncStorage` para guardar el historial de fotos.

---

## 8. Práctica

### Ejercicio 01: cámara con última foto guardada

**Enunciado**  
Desarrolle una aplicación móvil en React Native que permita tomar fotos con Expo Camera. La aplicación debe:

- Usar la cámara del dispositivo para tomar fotos.
- Mostrar la última foto guardada.
- Guardar automáticamente la foto en el almacenamiento local con `AsyncStorage`.
- Permitir abrir la cámara y reemplazar la imagen en cualquier momento.

**Instalación:**

```bash
npx expo install @react-native-async-storage/async-storage
npx expo install expo-camera
```

**Flujo completo de ejecución:**

```text
Inicio de la aplicación
  └─ Se verifica el permiso de cámara
       ├─ Permiso no concedido → Solicitar permiso
       └─ Permiso concedido    → Consultar AsyncStorage
                                   └─ ¿Existe una foto guardada?
                                        ├─ Sí → Mostrar la última foto
                                        └─ No → Mostrar "No hay foto guardada"
```

**Pantallas de referencia:**

- **Sin foto:** título «Mi Galería Local», mensaje «No hay foto guardada» y botón «Tomar nueva foto».
- **Con foto:** vista previa de la imagen, botón «Eliminar foto» y botón «Tomar nueva foto».
- **Cámara:** visor de cámara con acciones para capturar o cancelar.

### Ejercicio 02: galería de fotos

**Enunciado**  
Desarrolle una aplicación móvil en React Native que permita tomar fotos con la cámara, guardarlas en la memoria local con `AsyncStorage`, mostrarlas como galería y eliminarlas individualmente o todas a la vez.

**Instalación:**

```bash
npx expo install @react-native-async-storage/async-storage
npx expo install expo-camera
npx expo install @expo/vector-icons
```

**Para ejecutar en un dispositivo físico:**

```bash
npx expo start --tunnel
```

**Funcionalidades esperadas:**

- Capturar varias fotos y agregarlas a la galería.
- Mostrar las fotos en una lista o cuadrícula.
- Mostrar la fecha y hora de cada captura.
- Eliminar una foto individual.
- Eliminar todas las fotos con confirmación.
- Conservar las fotos al cerrar y volver a abrir la aplicación.

---

## 9. Resumen de la clase

### Acceso a la cámara en React Native

- Se usa el módulo `expo-camera` para acceder a la cámara del dispositivo.
- Primero se solicitan los permisos de cámara.
- Luego se muestra la cámara con el componente `<CameraView />`.
- Para tomar una foto se usa `takePictureAsync()`.
- Las fotos pueden guardarse localmente con `AsyncStorage` o `expo-media-library`.
- Se pueden mostrar en una galería con `<FlatList>` o `<ScrollView>`.

**API esencial:**

```js
import { CameraView, useCameraPermissions } from "expo-camera";

const [permiso, pedirPermiso] = useCameraPermissions();
const cameraRef = useRef(null);

const foto = await cameraRef.current.takePictureAsync();
```

**Buenas prácticas:**

- Verificar los permisos antes de abrir la cámara.
- Liberar la cámara al salir de la vista de captura.
- Permitir eliminar las fotos guardadas.
- Manejar errores al capturar o almacenar imágenes.

> **Nota de compatibilidad:** en versiones anteriores de `expo-camera` se usaban `<Camera />` y `Camera.requestCameraPermissionsAsync()`. En la versión actual del curso se trabaja con `CameraView` y el hook `useCameraPermissions()`.

---

## 10. Preguntas de cierre

- ¿Qué tipo de información o actividades crees que una aplicación móvil podría realizar utilizando la cámara del dispositivo?
- ¿Cómo integrarías la cámara con otras funcionalidades de React Native, como `AsyncStorage` o una API, para desarrollar una aplicación empresarial más completa?

---

## 11. Conclusiones

1. El acceso a la cámara en React Native permite crear aplicaciones más interactivas y funcionales, como apps de fotos, escáneres o identificación visual.
2. El uso del módulo `expo-camera` facilita el manejo de la cámara sin necesidad de código nativo complejo.
3. Es fundamental solicitar y gestionar correctamente los permisos para garantizar la seguridad y privacidad del usuario.
4. Al combinar la cámara con `AsyncStorage` o `expo-media-library`, se pueden guardar y mostrar imágenes de forma persistente.
5. Implementar buenas prácticas de diseño mejora la experiencia del usuario al tomar, visualizar o eliminar fotos.
