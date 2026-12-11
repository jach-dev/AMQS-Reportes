# 📱 AMQS Reportes

**Sistema móvil para registrar, dar seguimiento y analizar incidencias institucionales.**

Aplicación desarrollada con **Expo + React Native** que permite al personal reportar problemas con fotos y notas de voz, darles seguimiento mediante estados y comentarios, recibir notificaciones y, a los administradores, gestionar usuarios y exportar reportes estadísticos en PDF.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Local-003B57?logo=sqlite&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-000000?logo=apple&logoColor=white)

## ✨ Características

- 🔐 Inicio de sesión con bloqueo tras intentos fallidos y política de contraseñas
- 🔁 Recuperación de contraseña por correo con código de 6 dígitos (EmailJS)
- 📝 Creación de incidencias con categoría, prioridad, fotos y nota de voz
- 🔎 Búsqueda y filtrado de incidencias por estado
- 💬 Comentarios en cada incidencia
- 🔔 Notificaciones y preferencias por usuario
- 📊 Reportes estadísticos y exportación a PDF (imprimir o compartir)
- 👥 Gestión de usuarios y control de acceso por rol
- 📱 Funcionamiento local con SQLite (offline) y sesión persistente

## 🧰 Stack tecnológico

| Área | Tecnología |
|---|---|
| Framework | Expo SDK 58 · React Native 0.88 |
| Interfaz | React 19 · React Navigation |
| Base de datos | expo-sqlite |
| Persistencia | AsyncStorage |
| Multimedia | expo-image-picker · expo-audio |
| PDF | expo-print · expo-sharing |
| Notificaciones | expo-notifications |
| Correo | EmailJS |

## 📂 Estructura del proyecto

```
src/
├─ componentes/   Componentes reutilizables
├─ config/        Configuración (EmailJS)
├─ contexto/      Contextos (sesión, notificaciones)
├─ db/            Base de datos y migraciones
├─ paginas/       Pantallas de la aplicación
├─ services/      Lógica de negocio y acceso a datos
└─ utils/         Utilidades
```

## 🚀 Instalación y ejecución

```bash
npm install
npx expo start
```

## 📦 Compilación (EAS)

```bash
# APK de prueba
eas build -p android --profile preview

# Compilación de producción
eas build -p android --profile production
```

## 👤 Roles

- **Usuario:** reporta incidencias y consulta su seguimiento.
- **Director / Subdirector / Secretaria (administrador):** gestiona usuarios, cambia estados de incidencias y exporta reportes.

## 📚 Documentación

- [Manual de usuario](./MANUAL_USUARIO.md)
- [Lógica de negocio](./LOGICA_NEGOCIO.md)
- [Seguridad](./SEGURIDAD.md)

## 📄 Licencia

Ver [LICENSE](./LICENSE).
