APP 1:

De qué trata

Es una grabadora de voz. Con ella puedes:

Grabar audio con el micrófono. Pide el permiso la primera vez, y el botón cambia entre “Iniciar Grabación” y “Detener”.
Guardar cada grabación con un nombre automático (“Grabación 1”, “Grabación 2”...), la fecha y la hora.
Reproducir una grabación tocándola en la lista. Si inicias otra, la anterior se detiene para que no se mezclen.
Renombrar una grabación con el lápiz, que abre un modal para escribir el nuevo nombre.
Eliminar una grabación o todas. Esto borra el archivo de audio del teléfono y también el registro de la lista.

La lista se guarda en AsyncStorage y los archivos de audio quedan en el directorio de documentos de la app, así que siguen ahí al cerrarla.

Qué instalar

npx expo install expo-audio expo-file-system @react-native-async-storage/async-storage
expo-audio: graba y reproduce el audio (reemplaza al antiguo expo-av).
expo-file-system: se usa para borrar los archivos de audio. Tu código ya lo importa desde expo-file-system/legacy, igual que hicimos con expo-media-library.
@react-native-async-storage/async-storage: guarda la lista de grabaciones.

@expo/vector-icons (los íconos) ya viene incluido en los proyectos de Expo, así que no hay que instalarlo aparte.

Un error en el código tal como lo pegaste

En esta línea faltan las comillas invertidas, y así daría error de sintaxis:

js
nombre: Grabación ${grabaciones.length + 1},

Debe ser:

js
nombre: `Grabación ${grabaciones.length + 1}`,

Puede que se haya perdido al copiar y pegar. Si en tu archivo original ya las tiene, no hay problema.

Para probarla

Funciona mejor en un celular real, porque los emuladores no siempre simulan bien el micrófono.
Acepta el permiso de micrófono cuando te lo pida. Si lo denegaste antes, actívalo desde los ajustes de la app.

npx expo install @expo/vector-icons

APP 2:

De qué trata

Es un localizador de vehículo estacionado, la típica app de “¿dónde dejé el carro?”. Funciona así:

Al abrir, pide el permiso de ubicación y muestra tus coordenadas actuales.
Guardar Ubicación guarda la posición donde estás (con fecha y hora) como el lugar donde dejaste el vehículo. Solo se guarda una ubicación, y la nueva reemplaza a la anterior.
Encontrar Mi Vehículo vuelve a leer tu posición y calcula la distancia en metros hasta el vehículo guardado.
Cuando hay ubicación actual y vehículo guardado, aparece un mapa con un marcador azul (tú) y uno rojo (el vehículo).
Eliminar Ubicación borra el vehículo guardado.

El vehículo se guarda en AsyncStorage, así que sigue ahí al cerrar la app.

Qué instalar

npx expo install expo-location react-native-maps @react-native-async-storage/async-storage

Son las mismas tres librerías del rastreador GPS, así que si ya las instalaste en ese proyecto, solo repites el comando en este.

Cómo calcula la distancia

Usa la fórmula de Haversine, que mide la distancia entre dos puntos sobre la superficie de la Tierra. Da el resultado en kilómetros y la app lo pasa a metros.

Diferencia con el rastreador GPS

Es una idea parecida, pero distinta. El rastreador guardaba muchas ubicaciones en un historial. Esta guarda una sola y calcula la distancia hasta ella.

Un detalle del código

En encontrarVehiculo, después de actualizar la ubicación espera 1 segundo y llama a calcularDistancia(). Esa función puede usar todavía la ubicación anterior, porque el estado de React no se actualiza a tiempo dentro de ese setTimeout. Si te mueves, la distancia puede salir con un retraso o no cambiar. Se arregla calculando la distancia con la ubicación nueva directamente, sin depender del estado. Si quieres, te lo corrijo.

Para probarla

Usa un celular real. Guarda la ubicación, camina unos metros y presiona “Encontrar Mi Vehículo”.
Como en la app del GPS, si algún día haces un development build o un APK, necesitarás una API key de Google Maps en el app.json para que el mapa no salga en blanco.
