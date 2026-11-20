# Credenciales de usuarios (datos iniciales)

Usuarios creados automáticamente por la migración de la base de datos en
`src/db/migrate.js` (`migrarV1`). Se insertan con `INSERT OR IGNORE`, por lo que
**solo se crean la primera vez**: si un usuario ya modificó su contraseña, ester
archivo ya no refleja ese cambio.

La contraseña inicial de todos sigue el patrón `<usuario>123!` (cumple la
política: mínimo 6 caracteres, letra, número y símbolo).

| Usuario       | Nombre completo        | Correo                        | Rol           | Contraseña inicial      |
| ------------- | ---------------------- | ----------------------------- | ------------- | ----------------------- |
| `director`    | Director General       | director@amqs.edu.pe          | director      | `director123!`          |
| `subdirector` | Subdirector General    | subdirector@amqs.edu.pe       | subdirector   | `subdirector123!`       |
| `secretaria`  | Secretaria Académica   | secretaria@amqs.edu.pe        | secretaria    | `secretaria123!`        |
| `profesor`    | Profesor Titular       | profesor@amqs.edu.pe          | profesor      | `profesor123!`          |
| `auxiliar`    | Auxiliar de Educación  | auxiliar@amqs.edu.pe          | auxiliar      | `auxiliar123!`          |
| `limpieza`    | Personal de Limpieza   | limpieza@amqs.edu.pe          | limpieza      | `limpieza123!`          |
| `portero`     | Portero                | portero@amqs.edu.pe           | portero       | `portero123!`           |
| `vigilante`   | Vigilante              | vigilante@amqs.edu.pe         | vigilante     | `vigilante123!`         |

> Nota: el inicio de sesión se realiza únicamente con el campo **Usuario**
> (`WHERE u.usuario = ?` en `src/services/auth.js`) y la contraseña indicada; el
> correo se usa solo para la recuperación. El hash se genera con
> SHA-256 y la sal definida en `src/services/password.js`, por lo que las claves
> no se almacenan en texto plano en la base de datos.


@