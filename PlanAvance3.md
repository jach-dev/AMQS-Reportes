# Plan Avance 3

Todo el plan es para Android.

## Mapa y ubicación al crear incidencia

- Pedir permiso de GPS al usuario.
- Obtener latitud y longitud del punto donde está.
- Guardar esas coordenadas en la incidencia.
- Mostrar una vista previa del mapa en la misma pantalla.
- La ubicación GPS es obligatoria: sin ella no se puede guardar.
- Si el permiso se niega, mostrar aviso y opción de reintentar o abrir ajustes.
- Agregar un campo opcional de texto para detalles de ubicación: piso, aula, referencia.
- No usar direcciones, calles ni distritos.
- No usar coordenadas fijas de respaldo.
- Validar que latitud y longitud sean válidas antes de guardar.

## Mapa en el detalle de la incidencia

- Mostrar el mapa dentro del detalle.
- Mostrar toda la información: categoría, prioridad, descripción, estado, reportante, fecha, fotos, mapa y detalle de ubicación.
- Si la incidencia no tiene ubicación, mostrar un aviso.

## Comentarios

- Agregar una sección de comentarios en el detalle.
- Todos los usuarios autenticados pueden escribir.
- Guardar el comentario, el autor y la fecha con hora.
- Mostrar los comentarios del más antiguo al más reciente.
- Mostrar fecha y hora en cada comentario.
- Mostrar el contador real de comentarios.
- No permitir editar ni eliminar comentarios.

## Filtros, orden y preferencias

- Quitar filtro y orden por defecto de la pantalla de Opciones.
- Quitar `filtroDefecto` y `ordenDefecto` de las preferencias.
- En la lista, el filtro y el orden se aplican al instante.
- Al salir y volver a la lista, vuelven los valores por defecto: "Todos" y "Más recientes".
- Agregar control de orden en la lista: "Más recientes" y "Más antiguas".
- No guardar el filtro ni el orden entre visitas.

## Incidencias resueltas

- Cuando una incidencia pasa a "Resuelta", se oculta del filtro "Todos".
- Sigue guardada en la base de datos.
- Se puede ver al seleccionar el filtro "Resuelta".
- El dashboard sigue contando las resueltas.

## Edición de incidencias

- Solo la persona que creó la incidencia puede editarla.
- Permitir editar mientras esté en estado "Pendiente".
- Permitir cambiar categoría, prioridad, descripción, fotos y ubicación.
- No eliminar incidencias.
- No guardar historial de estados.

## Fotos de la incidencia

- Mantener la opción de tomar foto o elegir de la galería.
- Poder quitar una foto ya agregada.
- Al tocar una foto agregada, preguntar si se quiere quitar.
- No reemplazar la foto: solo quitarla y dejar la casilla vacía.

## Recuperación de contraseña

- Usar el mismo mensaje exista o no el correo: "Si el correo está registrado, recibirás un código".
- En la verificación, no mostrar "El correo no está registrado".
- Esperar 60 segundos antes de pedir otro código.
- Aplicar los 60 segundos tanto en la solicitud inicial como en el reenvío.
- Guardar la hora del último envío para que salir y volver no reinicie la espera.

## Notificaciones

- Integrar notificaciones en Android.
- Avisar al reportante cuando cambie el estado de su incidencia.
- Avisar al reportante cuando agreguen un comentario.
- No avisar si la acción la hizo el mismo usuario.
- Respetar los interruptores de notificaciones.
- Sin backend solo se pueden hacer notificaciones locales o avisos dentro de la app; no push entre celulares.

## Configuración Android

- En Expo Go el mapa funciona sin clave.
- En APK se necesita configurar la clave de Google Maps en `app.json`.
- Quitar la condición de `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` que oculta el mapa en Expo Go.
- Configurar los plugins de `app.json` para mapas y notificaciones.
- Probar mapas y notificaciones en un APK o dev build.

## Credenciales de EmailJS

- Crear un archivo de variables para el service ID, template ID y public key.
- Actualizar `src/config/emailjs.js` para leer esas variables.
