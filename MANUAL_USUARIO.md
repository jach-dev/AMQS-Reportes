# Manual de usuario de AMQS Reportes

**Versión de la aplicación:** 1.0  
**Público:** personal de la institución y administradores  
**Fecha de elaboración:** 27 de noviembre de 2026

> **Nota sobre las capturas:** los textos entre corchetes indican el lugar y el contenido que se debe capturar al documentar la aplicación en funcionamiento. Utiliza datos ficticios o de prueba y oculta correos, teléfonos y cualquier otra información personal.

## 1. Presentación

### 1.1. Objetivo

AMQS Reportes permite registrar problemas de la institución y consultar su seguimiento. Cada reporte puede incluir una categoría, prioridad, descripción, fotografías y una nota de voz. El personal puede revisar el estado y los comentarios asociados a las incidencias.

### 1.2. Usuarios a quienes está dirigido

La aplicación está dirigida al personal que cuenta con una cuenta habilitada. Los roles de director, subdirector y secretaria disponen, además, de funciones administrativas para gestionar usuarios, actualizar estados de incidencias y consultar reportes estadísticos.

### 1.3. Alcance y límites

La aplicación permite crear, buscar y consultar incidencias; añadir comentarios; recibir avisos; editar el perfil; y, para administradores, administrar cuentas y exportar reportes en PDF. Los registros se guardan en la base de datos local del dispositivo. El proyecto no presenta un servicio de sincronización entre dispositivos, por lo que la información de una instalación no debe suponerse disponible en otra.

## 2. Requisitos y permisos

### 2.1. Dispositivo y versión

AMQS Reportes está preparada como aplicación móvil para Android y iOS. La versión mínima del sistema operativo y el espacio de instalación dependen del instalador que entregue la institución; consúltalos con la persona responsable de distribuirlo. Se recomienda tener espacio disponible para la base de datos y los archivos adjuntos, como fotografías y audios.

### 2.2. Conexión a internet

La consulta y el registro de información se realizan en la instalación local. Se necesita conexión a internet para solicitar la recuperación de contraseña por correo. Si no hay conexión, esta función puede no completarse.

### 2.3. Permisos del dispositivo

La aplicación puede solicitar permisos cuando se usa una función que los necesita:

1. **Cámara o fotos:** permite tomar una fotografía o elegir una imagen para una incidencia o para el perfil.
2. **Micrófono:** permite grabar una nota de voz para una incidencia.
3. **Notificaciones:** permite mostrar avisos en el dispositivo. También se pueden activar o desactivar preferencias desde la aplicación.

Puedes denegar estos permisos; las funciones relacionadas podrían quedar limitadas. Para volver a permitirlos, revisa los ajustes de la aplicación en el sistema operativo.

## 3. Acceso inicial

### 3.1. Instalar y abrir la aplicación

Solicita el instalador o enlace oficial al responsable de la institución. Sigue las indicaciones correspondientes a tu dispositivo y abre **AMQS Reportes** cuando termine la instalación. Si el sistema muestra una solicitud para permitir la instalación, confirma únicamente si el instalador proviene del canal institucional.

[Captura: instalador o instrucciones oficiales de instalación que entrega la institución, sin mostrar datos privados.]

### 3.2. Iniciar sesión

La cuenta debe ser creada o habilitada por un administrador. En la pantalla de acceso, escribe el nombre de usuario y la contraseña proporcionados y pulsa **Ingresar**. Si los datos no coinciden, verifica mayúsculas, espacios y que estés usando el usuario correcto.

[Captura: pantalla de inicio de sesión con los campos vacíos y el botón Ingresar.]

### 3.3. Recuperar la contraseña

Si olvidaste la contraseña, puedes solicitar un código al correo asociado a tu cuenta:

1. En el inicio de sesión, pulsa **¿Olvidaste tu contraseña?** y escribe tu correo registrado.

   [Captura: pantalla para solicitar la recuperación, antes de introducir un correo real.]

2. Pulsa el botón para enviar el código. Revisa la bandeja de entrada y la carpeta de correo no deseado. La entrega requiere conexión y que el servicio de correo esté disponible.

   [Captura: confirmación de solicitud o pantalla de código de verificación, con el correo oculto.]

3. Escribe los seis dígitos recibidos y pulsa **Verificar código**. El código tiene vigencia limitada; si caduca, solicita uno nuevo. La aplicación aplica una espera antes de permitir el reenvío.

   [Captura: pantalla para introducir el código de seis dígitos.]

4. Introduce una contraseña nueva, repítela para confirmar y pulsa **Guardar contraseña**. Luego vuelve a iniciar sesión con la nueva contraseña.

   [Captura: formulario de nueva contraseña, sin mostrar claves.]

Si no tienes acceso al correo registrado, contacta al administrador para que te ayude a recuperar el acceso.

### 3.4. Revisar el perfil al ingresar

Después de iniciar sesión, abre la pestaña **Perfil** y comprueba que el nombre, el correo y el rol mostrados sean correctos. Desde esta sección puedes editar tus datos, cambiar la contraseña, configurar notificaciones o cerrar sesión.

[Captura: pestaña Perfil con datos de demostración y botones de acciones visibles.]

## 4. Recorrido por la aplicación

### 4.1. Pantalla Inicio

En **Inicio** se muestran los conteos de incidencias totales, pendientes, en proceso y resueltas, además de las incidencias recientes. Los accesos directos permiten abrir el formulario de nueva incidencia o la lista. Los administradores también ven accesos a gestión de usuarios y reportes.

[Captura: Inicio con los contadores y accesos disponibles para una cuenta administradora.]

### 4.2. Barra de navegación

La barra inferior contiene las secciones principales:

1. **Inicio:** resumen y accesos rápidos.
2. **Nueva:** formulario para registrar una incidencia.
3. **Lista:** búsqueda, filtros y consulta de incidencias.
4. **Perfil:** datos de la cuenta y preferencias.
5. **Usuarios:** aparece para roles administradores y abre la gestión de cuentas.

[Captura: barra inferior completa; incluye Usuarios solo si se utiliza una cuenta administradora.]

### 4.3. Campana de notificaciones

La campana del encabezado abre la bandeja de avisos. Los avisos relacionados con una incidencia permiten entrar a su detalle. Desde la bandeja también puedes marcar todas las notificaciones como leídas.

[Captura: campana del encabezado y lista de notificaciones de prueba.]

## 5. Registrar y consultar incidencias

### 5.1. Crear una incidencia

1. Pulsa **Nueva** en la barra inferior o **Nueva incidencia** desde Inicio.

   [Captura: acceso al formulario de nueva incidencia.]

2. Escribe un **Título** breve que permita reconocer el problema. El título es obligatorio y admite hasta 80 caracteres.

   [Captura: campo Título con un ejemplo ficticio, como “Luminaria sin funcionar”.]

3. Selecciona una **Categoría**. Las opciones disponibles son Iluminación, Infraestructura, Saneamiento, Mobiliario, Equipos y Otros.

   [Captura: lista desplegada de categorías.]

4. Selecciona una **Prioridad** si corresponde. Las opciones son Baja, Media y Alta; puedes dejarla sin seleccionar.

   [Captura: lista desplegada de prioridades.]

5. Describe el problema en el campo **Descripción**. Incluye detalles útiles para identificarlo y atenderlo. Este campo es obligatorio.

   [Captura: descripción ficticia ya escrita en el formulario.]

6. Si quieres adjuntar una nota de voz, utiliza los controles de grabación. Autoriza el micrófono cuando el sistema lo solicite y detén la grabación al terminar.

   [Captura: control de nota de voz en estado listo o con una grabación de prueba.]

7. Para añadir evidencia fotográfica, pulsa el botón **+** del área de fotografías. Elige **Tomar foto** o **Elegir de galería**. Si deseas quitar una imagen, pulsa su miniatura y confirma la acción.

   [Captura: menú de opciones de foto y miniatura añadida al formulario.]

8. Revisa los datos y pulsa **Guardar incidencia**. La nueva incidencia se registra inicialmente con estado **Pendiente**. Al confirmar el mensaje de éxito, se abrirá la lista.

   [Captura: botón Guardar incidencia y, después, aviso de registro exitoso o incidencia recién creada en la lista.]

9. Para abandonar el formulario sin registrar el reporte, pulsa **Cancelar**.

   [Captura: botón Cancelar del formulario.]

### 5.2. Buscar, filtrar y actualizar la lista

1. Abre **Lista**. Para buscar, escribe una palabra relacionada con el título, la descripción o la categoría.

   [Captura: campo de búsqueda con un término ficticio.]

2. Selecciona **Todos**, **Pendiente**, **En Proceso** o **Resuelta** para filtrar por estado. La lista se actualiza con los criterios elegidos.

   [Captura: filtros de estado con uno seleccionado y resultados de ejemplo.]

3. Desliza la lista hacia abajo para actualizar los resultados. Pulsa una tarjeta para abrir el detalle.

   [Captura: tarjeta de incidencia en la lista con categoría, fecha y estado visibles.]

Si no hay resultados, revisa el texto de búsqueda y el filtro de estado. La lista también puede estar vacía si todavía no se han registrado incidencias en esta instalación.

### 5.3. Consultar el detalle de una incidencia

Al abrir una tarjeta podrás revisar el título, estado, categoría, prioridad si fue indicada, descripción, reportante y fecha. Si la incidencia tiene archivos adjuntos, el detalle permite consultar las fotografías y reproducir la nota de voz.

[Captura: detalle de incidencia con campos y evidencia de demostración.]

### 5.4. Añadir un comentario

1. En el detalle, desplázate hasta **Comentarios** y escribe el mensaje en el campo **Agrega un comentario...**.
2. Pulsa el botón para publicar el comentario. Los comentarios pueden tener hasta 500 caracteres.
3. Para eliminar un comentario propio, utiliza la opción de eliminación que aparece en ese comentario y confirma. Los administradores también pueden eliminar comentarios de otras cuentas.

[Captura: sección Comentarios con un comentario de demostración y el campo para escribir otro.]

## 6. Seguimiento y notificaciones

### 6.1. Estados de una incidencia

Una incidencia puede encontrarse en **Pendiente**, **En Proceso** o **Resuelta**. El estado inicial al registrar una incidencia es Pendiente. El cambio a En Proceso significa que está siendo atendida; Resuelta indica que fue solucionada.

### 6.2. Cambiar el estado (administradores)

1. Desde el detalle de una incidencia, pulsa el control para cambiar el estado. Esta opción está disponible para administradores.
2. Selecciona **En Proceso** o **Resuelta** y pulsa **Confirmar cambio**.
3. Verifica el mensaje de éxito y el nuevo estado en el detalle. El cambio puede generar una notificación para el reportante.

[Captura: pantalla de selección de estado, seguida del resultado actualizado en el detalle.]

### 6.3. Consultar notificaciones

1. Pulsa la campana del encabezado para abrir la bandeja.
2. Pulsa un aviso para marcarlo como leído y abrir la incidencia relacionada, cuando corresponda.
3. Si hay avisos pendientes, usa **Marcar todas como leídas** para actualizar la bandeja completa.

[Captura: bandeja con avisos leídos y sin leer, usando información de prueba.]

### 6.4. Configurar notificaciones

1. Abre **Perfil** y pulsa **Opciones**.
2. Activa o desactiva **Activar notificaciones** para controlar los avisos en el dispositivo. Si el sistema bloqueó el permiso, habilítalo desde los ajustes del dispositivo.
3. Configura por separado los avisos de **Cambio de estado** y **Nuevos comentarios**.

[Captura: pantalla Opciones con sus tres controles de notificaciones.]

## 7. Perfil y cuenta

### 7.1. Editar el perfil

1. Abre **Perfil** y pulsa **Editar perfil**.
2. Actualiza el nombre completo, teléfono o correo. Para cambiar la foto, pulsa **Cambiar foto** y elige la cámara o la galería.
3. Pulsa **Guardar cambios**. El nombre y el correo son obligatorios; el teléfono es opcional.

[Captura: formulario Editar perfil con datos ficticios y botón Guardar cambios.]

### 7.2. Cambiar la contraseña

1. En **Perfil**, pulsa **Cambiar mi contraseña**.
2. Escribe la contraseña actual, la nueva y su confirmación.
3. La contraseña nueva debe tener al menos seis caracteres e incluir una letra, un número y un símbolo. Pulsa **Cambiar contraseña** para guardar.

[Captura: formulario de cambio de contraseña con los campos ocultos o vacíos.]

### 7.3. Cerrar sesión

En **Perfil**, pulsa **Cerrar sesión**. Volverás a la pantalla de acceso y necesitarás tus credenciales para ingresar nuevamente.

[Captura: botón Cerrar sesión en la pantalla Perfil.]

## 8. Funciones para administradores

### 8.1. Revisar y buscar usuarios

1. Abre **Usuarios** en la barra inferior o el acceso **Gestión de Usuarios** desde Inicio.
2. Escribe un nombre, usuario o correo en el campo de búsqueda. También puedes filtrar por rol.
3. Pulsa una tarjeta para abrir la cuenta y revisar sus opciones administrativas.

[Captura: gestión de usuarios con búsqueda, filtros por rol y cuentas de prueba.]

### 8.2. Crear un usuario

1. En la gestión, pulsa **Nuevo usuario**.
2. Completa nombre, usuario, correo, rol, contraseña inicial y confirmación. La contraseña debe incluir al menos seis caracteres, una letra, un número y un símbolo.
3. Pulsa **Crear usuario**. Si el usuario o correo ya pertenecen a otra cuenta, utiliza datos únicos.

[Captura: formulario Nuevo usuario con campos ficticios y roles visibles; no mostrar la contraseña.]

### 8.3. Editar, activar o desactivar un usuario

1. En la lista, abre la tarjeta del usuario que deseas administrar.
2. Modifica los datos disponibles y pulsa **Guardar cambios**. El rol de la cuenta propia no se puede modificar desde su formulario de edición.
3. Utiliza la opción de activar o desactivar y confirma la acción. Una cuenta inactiva no puede iniciar sesión. Un administrador no puede desactivar su propia cuenta activa.
4. Para revisar las cuentas desactivadas, vuelve a la gestión y pulsa **Ver inactivos**. Abre una cuenta y utiliza la opción de activar cuando corresponda.

[Captura: formulario de edición de usuario con acciones de activar/desactivar y acceso a Usuarios inactivos.]

### 8.4. Restablecer la contraseña de un usuario

En la edición de la cuenta, abre la opción para restablecer contraseña. Introduce la nueva contraseña, confírmala y guárdala. Comunica la nueva clave al usuario de forma segura y recomiéndale cambiarla al recuperar el acceso, si corresponde al procedimiento de la institución.

[Captura: diálogo de restablecimiento con campos vacíos u ocultos.]

### 8.5. Consultar y exportar reportes

1. Desde **Inicio**, abre **Reportes**. Esta sección está disponible para administradores.
2. Elige un periodo: **Todo**, **Últimos 7 días**, **Este mes** o **Últimos 3 meses**.
3. Revisa las métricas y gráficos, que incluyen incidencias por estado, categoría y prioridad, evolución mensual, tiempos de resolución, tiempo por etapa, porcentaje de resueltas por prioridad y usuarios registrados.
4. Pulsa **Exportar PDF** y elige guardar el archivo o compartirlo con otra aplicación.

[Captura: reporte con periodo seleccionado, métricas y botón Exportar PDF.]

[Captura: opciones del sistema para guardar o compartir el PDF.]

## 9. Seguridad y privacidad

### 9.1. Protección de la cuenta

Mantén tus credenciales en privado y evita compartir el dispositivo con la sesión abierta. Cierra sesión cuando termines de usar la aplicación en un equipo compartido. Si no puedes ingresar, solicita ayuda al administrador o utiliza la recuperación mediante el correo asociado a tu cuenta.

### 9.2. Permisos y datos

Concede cámara y micrófono solo cuando quieras utilizar las funciones relacionadas. Las incidencias, perfiles y archivos se guardan localmente en el dispositivo según la implementación actual. El proyecto no documenta una copia de seguridad ni sincronización automática; consulta al responsable antes de desinstalar la aplicación o cambiar de dispositivo.

### 9.3. Roles

Las opciones administrativas se muestran según el rol de la cuenta. Si no aparece **Usuarios** o **Reportes**, solicita al administrador que verifique tu rol. No intentes acceder a funciones que no estén habilitadas para tu cuenta.

## 10. Solución de problemas y preguntas frecuentes

### 10.1. No puedo iniciar sesión

Comprueba que el usuario y la contraseña estén escritos correctamente y que la cuenta esté activa. Si olvidaste la clave, usa **¿Olvidaste tu contraseña?**. Si el problema continúa, comunícate con el administrador.

Despues de cinco intentos con una contrasena incorrecta, la cuenta se bloquea durante un minuto. Espera ese tiempo y vuelve a intentarlo.

### 10.2. No recibí el código de recuperación

Verifica el correo asociado a tu cuenta, la carpeta de correo no deseado y la conexión a internet. Espera a que finalice el contador de reenvío antes de solicitar otro código. El código puede vencer; si ocurre, solicita uno nuevo. Si el servicio de correo no está disponible, pide al administrador que te ayude.

### 10.3. La aplicación no puede usar la cámara o el micrófono

Revisa los permisos de AMQS Reportes en los ajustes del dispositivo. Si el permiso está denegado, actívalo y vuelve a la aplicación. Si no quieres concederlo, puedes omitir la fotografía o nota de voz y continuar con el registro.

### 10.4. No encuentro una incidencia

En **Lista**, borra o corrige el término de búsqueda y selecciona **Todos** para quitar el filtro de estado. Desliza hacia abajo para actualizar. La búsqueda considera título, descripción y categoría.

### 10.5. No veo Usuarios o Reportes

Estas funciones están reservadas a los roles administradores. Contacta al administrador si consideras que tu cuenta debería tener acceso.

### 10.6. No puedo guardar o exportar un reporte PDF

Vuelve a intentarlo y comprueba que el dispositivo tenga espacio disponible. Para compartir el PDF, selecciona una aplicación disponible en el menú del sistema. Si el problema persiste, anota el mensaje mostrado y envíalo al soporte.

### 10.7. Aparece “No se pudo abrir la base de datos”

Pulsa **Reintentar** y comprueba que el dispositivo tenga espacio disponible. Si vuelve a aparecer, deja de usar la aplicación y contacta al soporte técnico; no desinstales ni borres los datos sin consultar, pues los registros son locales.

## 11. Soporte y glosario

### 11.1. Contacto de soporte

Para consultas o problemas técnicos, comunícate con el responsable de la aplicación:

- **Teléfono:** 921 340 064
- **Correo:** jeanpierre.chipa.r@gmail.com

Al solicitar ayuda, describe los pasos realizados y el mensaje que apareció. No envíes contraseñas ni códigos de recuperación.

### 11.2. Glosario

1. **Incidencia:** problema registrado para su consulta y seguimiento.
2. **Categoría:** clasificación del tipo de problema, por ejemplo, Iluminación o Infraestructura.
3. **Prioridad:** nivel Baja, Media o Alta asignado al reporte; es opcional.
4. **Estado:** etapa de seguimiento: Pendiente, En Proceso o Resuelta.
5. **Reportante:** usuario que registró la incidencia.
6. **Administrador:** cuenta con rol de director, subdirector o secretaria y acceso a funciones de gestión.
7. **Notificación:** aviso dentro de la aplicación sobre cambios o comentarios relacionados con incidencias.
8. **SQLite:** tecnología de base de datos local utilizada por la aplicación en el dispositivo.
