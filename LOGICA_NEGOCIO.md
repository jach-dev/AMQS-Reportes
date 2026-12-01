# Lógica de negocio, reportes y distribución

Este documento resume cómo ingresa y procesa los datos la aplicación, cómo se generan y comparten los reportes y qué configuración se usa para distribuirla.

## 1. Lógica de negocio

| Acción | Datos de entrada | Procesamiento | Archivos |
|---|---|---|---|
| Iniciar sesión | Usuario y contraseña. | Busca una cuenta activa en SQLite, comprueba si está bloqueada, verifica el hash de la contraseña, reinicia el contador de intentos y guarda la sesión en `AsyncStorage`. | `src/services/auth.js`, `src/services/sesion.js`, `src/paginas/LoginScreen.js` |
| Registrar usuario | Nombre completo, usuario, correo, rol y contraseña. | Verifica que quien registra sea administrador, valida los requisitos de la contraseña, comprueba que el rol exista, genera el hash e inserta la cuenta como activa. | `src/services/usuarios.js`, `src/services/password.js`, `src/paginas/RegistroUsuarioScreen.js` |
| Editar usuario | ID y campos modificables: nombre, usuario, correo, teléfono y rol. | Verifica permisos de administrador, valida el rol cuando cambia y actualiza solo los campos enviados. Controla el error de correo duplicado. | `src/services/usuarios.js`, `src/paginas/EditarUsuarioScreen.js` |
| Activar o desactivar usuario | ID del usuario. | Verifica permisos de administrador y alterna el campo `activo`. Una cuenta inactiva no puede iniciar sesión. | `src/services/usuarios.js`, `src/paginas/UsuariosInactivosScreen.js` |
| Restablecer contraseña | ID del usuario y nueva contraseña. | Verifica permisos de administrador, aplica la política de contraseña, genera el hash y actualiza la cuenta. | `src/services/usuarios.js`, `src/services/auth.js`, `src/services/password.js` |
| Cambiar contraseña propia | ID del usuario, contraseña actual y contraseña nueva. | Valida la política, comprueba que la cuenta siga activa, verifica la contraseña actual y guarda el hash de la nueva. | `src/services/auth.js`, `src/services/password.js`, `src/paginas/CambiarContrasenaScreen.js` |
| Recuperar contraseña | Correo, código de seis dígitos y nueva contraseña. | Aplica una espera de sesenta segundos entre envíos, invalida códigos anteriores, genera un código aleatorio, guarda su hash con vigencia de diez minutos y lo envía por EmailJS. La verificación controla vigencia, uso e intentos antes de guardar la nueva contraseña. | `src/services/recuperacion.js`, `src/services/auth.js`, `src/config/emailjs.js`, `src/paginas/RecuperarSolicitarScreen.js`, `src/paginas/RecuperarVerificarScreen.js`, `src/paginas/RecuperarNuevaScreen.js` |
| Crear incidencia | Título, descripción, categoría, prioridad, fotos, audio y usuario reportante. | Recorta el título, copia las fotos y el audio al almacenamiento de documentos, inserta la incidencia con estado `Pendiente`, registra el primer movimiento del historial y guarda las fotos asociadas. | `src/services/incidencias.js`, `src/paginas/NuevaIncidenciaScreen.js` |
| Listar o buscar incidencias | Filtro de estado y texto de búsqueda. | Filtra por estado y busca coincidencias en título, descripción o categoría con consultas parametrizadas. Ordena por fecha de creación descendente. | `src/services/incidencias.js`, `src/paginas/ListadoIncidenciasScreen.js` |
| Ver detalle de incidencia | ID de la incidencia. | Obtiene la incidencia con los datos del reportante y carga las fotos asociadas. | `src/services/incidencias.js`, `src/paginas/DetalleIncidenciaScreen.js` |
| Cambiar estado de incidencia | ID, nuevo estado, rol y usuario que realiza el cambio. | Verifica permisos de administrador y que el estado sea válido. Si hay cambio, actualiza la incidencia, inserta el movimiento en el historial y notifica al reportante. | `src/services/incidencias.js`, `src/services/notificaciones.js`, `src/paginas/CambiarEstadoScreen.js` |
| Comentar incidencia | ID de la incidencia, usuario y contenido. | Recorta el texto, rechaza comentarios vacíos o mayores a 500 caracteres, inserta el comentario y avisa al reportante. | `src/services/comentarios.js`, `src/services/notificaciones.js`, `src/paginas/DetalleIncidenciaScreen.js` |
| Eliminar comentario | ID del comentario, usuario y rol. | Permite eliminar al autor del comentario o a un administrador. Si no cumple, rechaza la operación. | `src/services/comentarios.js` |
| Editar perfil y foto | ID, nombre, correo, teléfono y foto. | Actualiza los datos, controla el correo duplicado, copia la nueva foto al almacenamiento de documentos y elimina la foto anterior cuando corresponde. | `src/services/perfil.js`, `src/paginas/EditarPerfilScreen.js` |
| Guardar preferencias | ID del usuario y opciones de notificaciones. | Lee las preferencias actuales, las combina con los cambios y las guarda en `AsyncStorage` por usuario. | `src/services/preferencias.js`, `src/paginas/OpcionesScreen.js` |
| Gestionar notificaciones | Usuario, tipo, incidencia, título y mensaje. | Inserta el aviso, emite la notificación local solo si el destinatario es el usuario conectado y respeta sus preferencias. Permite listar, contar y marcar avisos como leídos. | `src/services/notificaciones.js`, `src/contexto/NotificacionesContext.js`, `src/paginas/NotificacionesScreen.js` |
| Cerrar sesión | Ninguno. | Elimina la sesión guardada en `AsyncStorage` y devuelve la aplicación a la pantalla de inicio de sesión. | `src/services/sesion.js`, `App.js` |

## 2. Reportes

| Acción | Procesamiento | Resultado | Archivos |
|---|---|---|---|
| Calcular reporte | Recibe el periodo (`todo`, `7d`, `mes` o `3m`), calcula el rango de fechas y consulta SQLite para obtener el resumen, incidencias por estado, categoría y prioridad, evolución mensual, usuarios que más reportan, usuarios registrados, tiempos de resolución, tiempo por categoría y prioridad, porcentaje de resueltas por prioridad y tiempo por etapa. | Objeto con todas las métricas para la pantalla y el PDF. | `src/services/reportes.js` |
| Mostrar reportes | Toma las métricas calculadas y las representa con tarjetas, barras y filtros de periodo. | Pantalla de estadísticas de incidencias. | `src/paginas/ReportesScreen.js` |
| Construir el HTML del PDF | Arma el documento A4 con encabezado, resumen, tablas y barras. Antes de insertar datos dinámicos aplica escape de caracteres HTML. | Documento HTML listo para imprimir. | `src/services/exportarPdf.js` |
| Generar y guardar PDF en móvil | Convierte el HTML a PDF con `Print.printToFileAsync`, escribe el archivo en el directorio de documentos de la app y abre el diálogo del sistema para guardarlo o imprimirlo. | Archivo `reporte-incidencias-<marca-de-tiempo>.pdf` y opciones del sistema. | `src/services/exportarPdf.js` |
| Guardar o imprimir en web | Inserta el HTML en un iframe oculto y ejecuta la impresión del navegador. | PDF generado mediante la opción “Guardar como PDF” del navegador. | `src/services/exportarPdf.js` |
| Compartir PDF | Genera el archivo y usa el menú de compartir del dispositivo con el tipo `application/pdf`. | Diálogo de compartir del sistema. | `src/services/exportarPdf.js` |
| Ubicación de los PDF | Cada exportación crea un archivo nuevo en el almacenamiento de documentos de la aplicación. | Los archivos permanecen hasta que el usuario o el sistema los elimine. | `src/services/exportarPdf.js` |

## 3. Distribución

### 3.1 `app.json`

| Campo | Qué significa |
|---|---|
| `name` | Nombre de la aplicación que aparecerá en el dispositivo. |
| `version` | Versión de desarrollo de la aplicación. |
| `android.package` | Identificador único de la aplicación en Android. |

### 3.2 `eas.json`

| Campo | Qué significa |
|---|---|
| `build.development` | Perfil para generar una app de desarrollo con cliente de desarrollo. |
| `build.preview` | Perfil para generar un APK de prueba con distribución interna. |
| `build.production` | Perfil para generar la compilación final destinada a publicación. |

### 3.3 Compilación

- APK de prueba: `eas build -p android --profile preview`
- Compilación de producción: `eas build -p android --profile production`
