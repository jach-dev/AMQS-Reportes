La app 1 desarrollada correspondiente al código 1 trata sobre :

Es un rastreador GPS con mapa. Al abrir la app:

Revisa si el GPS está activado y pide permiso de ubicación.
Obtiene tu posición actual y la muestra en un mapa con un marcador.
Guardar ubicación guarda tu latitud, longitud y la fecha y hora.
Actualizar vuelve a leer tu posición actual.
Eliminar todas borra las ubicaciones guardadas.
Debajo del mapa se lista el historial de ubicaciones guardadas, que se conserva al cerrar la app gracias a AsyncStorage.

Qué instalar

Estas son las tres librerías externas que usa el código. Instálalas con expo install para que tomen la versión compatible con tu SDK:

npx expo install expo-location react-native-maps @react-native-async-storage/async-storage

expo-location: obtiene la ubicación y pide los permisos.
react-native-maps: dibuja el mapa y el marcador.
@react-native-async-storage/async-storage: guarda el historial en el teléfono.




APP 2

De qué trata

Es un rastreador de sensores de movimiento. Lee el acelerómetro y el giroscopio del celular cada medio segundo y muestra los valores X, Y y Z en pantalla:

Acelerómetro: mide la aceleración y la inclinación del teléfono.
Giroscopio: mide qué tan rápido gira el teléfono.

Tiene tres botones:

Iniciar / Detener Sensores: activa o apaga la lectura (el botón cambia de color y de texto).
Guardar Lectura: guarda un registro con la hora y los valores de ambos sensores.
Borrar Historial: pide confirmación y borra todo.

El historial se guarda en AsyncStorage, así que sigue ahí al cerrar la app.

¿Es una mejora de la app anterior?

No, es otra app distinta. Comparte la idea (leer algo del teléfono, guardarlo con la hora y mostrar un historial), pero no usa GPS ni mapa. Se parece más a un ejercicio paralelo: mismo patrón, otro sensor.

Qué instalar

npx expo install expo-sensors @react-native-async-storage/async-storage
expo-sensors: da acceso al acelerómetro y al giroscopio.
@react-native-async-storage/async-storage: guarda el historial.

No necesita permisos especiales en Android.

Para probarla

Usa un celular real. En un emulador los sensores salen casi en cero, salvo que simules movimiento desde sus controles.
Presiona “Iniciar Sensores” y mueve o gira el teléfono para ver cambiar los números.

Un detalle del código, por si lo quieres corregir más adelante: el return () => desuscribirse() del useEffect usa el valor inicial de suscripcion (que es null), así que al cerrar la pantalla los sensores no se detienen. En una app de una sola pantalla casi no se nota, pero en una con navegación sí.


Algunos modelos económicos no lo traen. Puedes comprobarlo con este código:
js
   Gyroscope.isAvailableAsync().then((ok) => console.log("Giroscopio disponible:", ok));

Si imprime false, el hardware no lo tiene y no hay solución desde el código.

