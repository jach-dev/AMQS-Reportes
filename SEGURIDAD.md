# Controles de seguridad implementados

| Control de seguridad | Descripcion | Archivos relacionados |
|---|---|---|
| Autenticacion de usuarios | Valida usuario, contrasena y estado activo antes de iniciar sesion. | `src/services/auth.js`, `src/paginas/LoginScreen.js` |
| Politica de contrasenas | Exige al menos 6 caracteres, una letra, un numero y un simbolo al crear o cambiar una contrasena. | `src/services/password.js`, `src/services/usuarios.js`, `src/paginas/RegistroUsuarioScreen.js`, `src/paginas/CambiarContrasenaScreen.js` |
| Hash de contrasenas | Almacena un hash SHA-256 con salt en lugar de guardar la contrasena en texto plano. | `src/services/password.js`, `src/db/migrate.js` |
| Verificacion de contrasena actual | Valida la contrasena vigente antes de permitir el cambio de clave desde el perfil. | `src/services/auth.js`, `src/paginas/CambiarContrasenaScreen.js` |
| Recuperacion de contrasena | Usa un codigo de verificacion con expiracion de 10 minutos, hash almacenado y maximo de tres intentos fallidos; aplica una espera local entre reenvios. | `src/services/recuperacion.js`, `src/services/auth.js`, `src/db/migrate.js` |
| Control de acceso por rol | Limita la gestion de usuarios y otras acciones administrativas a roles autorizados mediante comprobaciones en servicios y pantallas. | `src/services/roles.js`, `src/services/usuarios.js`, `src/services/incidencias.js`, `src/services/comentarios.js`, `App.js` |
| Validacion de cuenta activa | Impide iniciar sesion con cuentas marcadas como inactivas. | `src/services/auth.js`, `src/services/usuarios.js` |
| Consultas SQL parametrizadas | Usa parametros para valores variables en consultas SQL, reduciendo el riesgo de inyeccion SQL. | `src/services/auth.js`, `src/services/usuarios.js`, `src/services/incidencias.js`, `src/services/comentarios.js` |
| Validacion de codigo de recuperacion | Rechaza codigos vencidos, usados o que excedieron los intentos permitidos. | `src/services/recuperacion.js` |
| Permisos del dispositivo | Solicita permisos del sistema para camara, fotos y microfono cuando se necesitan para adjuntos. | `app.json`, `src/utils/permisos.js`, `src/paginas/NuevaIncidenciaScreen.js`, `src/componentes/GrabadorAudio.js` |
| Escape de contenido en reportes | Escapa caracteres especiales de datos insertados en el HTML del reporte para evitar que se interpreten como marcado. | `src/services/exportarPdf.js` |
