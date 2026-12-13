<p align="center">
  <img src="app/assets/icon.png" width="120" alt="Video Downloader Pro" />
</p>

<h1 align="center">Video Downloader Pro</h1>

<p align="center">
  Descargador de videos multiplataforma con app móvil y aplicación de escritorio para Windows.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="Licencia MIT" />
  <img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg" alt="Node.js >= 18" />
  <img src="https://img.shields.io/badge/Expo-SDK%2057-000020.svg" alt="Expo SDK 57" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20Android%20%7C%20iOS-lightgrey.svg" alt="Plataformas" />
</p>

> [!WARNING]
> **Herramienta para uso personal — no para redistribuir contenido protegido.**
> Este proyecto está pensado para descargar videos propios o sobre los que tengas permiso explícito. **No debe utilizarse para redistribuir, republicar, vender ni compartir contenido protegido por derechos de autor.** Respeta los términos de servicio de cada plataforma y la legislación aplicable. Los autores no se hacen responsables del uso indebido de la herramienta.

---

## Descripción

**Video Downloader Pro** permite extraer y descargar videos de las principales plataformas sociales y de video. El repositorio contiene dos clientes independientes que comparten la misma lógica de validación de enlaces:

- **`app/`** — Aplicación móvil (Expo / React Native) para Android e iOS. Se comunica **directamente** con una instancia de [Cobalt](https://github.com/imputnet/cobalt), sin necesidad de PC ni backend propio, y guarda los videos en la galería del dispositivo.
- **`server/`** — Backend en Express con una interfaz web local y empaquetado como aplicación de escritorio con **Electron** para Windows. Usa Cobalt como motor principal y **yt-dlp** como respaldo, e incluye descargas con progreso en tiempo real.

### Plataformas soportadas

| Plataforma | Enlaces admitidos |
|---|---|
| YouTube | `youtube.com/watch`, `youtu.be`, Shorts, Live, YouTube Music |
| Facebook | Videos, Reels, Watch, `fb.watch`, enlaces compartidos |
| TikTok | `tiktok.com/@usuario/video`, `vm.tiktok.com`, `tiktok.com/t/` |
| Instagram | Posts, Reels, IGTV e Historias |
| X (Twitter) | Enlaces a estados (`/status/`) |
| Reddit | Posts, `redd.it` |
| Vimeo | `vimeo.com`, `player.vimeo.com` |
| Pinterest | Pines, `pin.it` |
| Dailymotion | `dailymotion.com/video`, `dai.ly` |

---

## Estructura del proyecto

```text
AppDescargarVideos/
├── app/                     # App móvil (Expo / React Native)
│   ├── src/
│   │   ├── screens/         # Home, Descargas y Ajustes
│   │   ├── components/      # DownloadCard, PlatformBadge
│   │   ├── services/        # Cobalt, descargas y almacenamiento
│   │   └── utils/           # Validación de URLs y detección de plataforma
│   ├── __tests__/           # Pruebas con Jest
│   ├── App.js               # Navegación por pestañas
│   ├── app.json             # Configuración de Expo
│   └── eas.json             # Perfiles de compilación EAS
├── server/                  # Backend + app de escritorio
│   ├── index.js             # Servidor Express y API REST/SSE
│   ├── main.js              # Proceso principal de Electron
│   ├── public/              # Interfaz web (HTML/CSS/JS)
│   ├── services/            # Cobalt, yt-dlp y descargas de escritorio
│   ├── utils/               # Validación de URLs
│   ├── scripts/             # Descarga por línea de comandos
│   └── __tests__/           # Pruebas con Jest
├── downloads/               # Videos descargados (ignorado por Git)
├── Iniciar-App.bat          # Inicia la app de escritorio sin consola
├── Iniciar-App.vbs          # Inicio silencioso (sin ventana de consola)
├── Crear-Acceso-Directo.bat # Crea accesos directos en Escritorio y Menú Inicio
├── create-shortcut.js       # Lógica de creación de accesos directos
└── generate-icon.ps1        # Genera los iconos del servidor
```

---

## Requisitos

- **Node.js 18 o superior** y **npm**.
- **Windows** para la app de escritorio (Electron y los scripts `.bat`/`.vbs`).
- Conexión a internet: `npm install` en `server/` descarga el binario de `yt-dlp` automáticamente.
- Para probar la app móvil en un dispositivo físico: la app **Expo Go** (la app no requiere el servidor local).

---

## Instalación y uso

### 1. Aplicación de escritorio (Windows)

```bash
cd server
npm install
npm start          # Abre la ventana de Electron
```

También puedes iniciar solo el servidor web (sin Electron):

```bash
npm run server     # http://localhost:3001
```

O usar los accesos directos incluidos en la raíz:

- `Iniciar-App.bat` — abre la aplicación de escritorio.
- `Iniciar-App.vbs` — igual que el anterior, pero sin mostrar la consola.
- `Crear-Acceso-Directo.bat` — crea accesos directos en el Escritorio y el Menú Inicio.

> Ejecuta `npm install` al menos una vez antes de usar los accesos directos, ya que apuntan al Electron instalado en `server/node_modules`.

### 2. Aplicación móvil (Expo)

```bash
cd app
npm install
npx expo start
```

Luego escanea el código QR con **Expo Go** o ejecuta:

```bash
npm run android    # Android
npm run ios        # iOS (requiere macOS)
npm run web        # Navegador
```

Desde **Ajustes** puedes configurar una instancia propia de Cobalt, la calidad de descarga predeterminada y probar la conexión.

---

## API del servidor

El servidor escucha por defecto en `http://localhost:3001`.

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado del servidor y motores disponibles |
| `GET` | `/api/platforms` | Lista de plataformas soportadas |
| `POST` | `/api/extract` | Extrae la URL de descarga de un video |
| `GET` | `/api/download-stream` | Descarga con progreso en tiempo real (SSE) |
| `GET` | `/api/downloads` | Lista los archivos descargados |
| `POST` | `/api/open-folder` | Abre la carpeta de descargas en el Explorador |
| `POST` | `/api/open-file` | Abre o ubica un archivo descargado |
| `DELETE` | `/api/downloads/:filename` | Elimina un archivo descargado |

### Ejemplo: extraer un video

```bash
curl -X POST http://localhost:3001/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.youtube.com/watch?v=VIDEO_ID","quality":"1080","mode":"auto"}'
```

### Variables de entorno

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3001` | Puerto del servidor Express |
| `COBALT_URL` | `https://api.cobalt.tools` | Instancia de Cobalt a utilizar |

No se requieren variables de entorno para ejecutar el proyecto. Si necesitas definir alguna, expórtala en tu shell o crea un archivo `.env` (ya está incluido en `.gitignore`).

---

## Pruebas

```bash
# Backend
cd server
npm test

# App móvil
cd app
npm test
```

---

## Notas y limitaciones

- La app móvil llama a la API pública de Cobalt directamente; las instancias públicas pueden tener límites de uso o estar temporalmente caídas. Puedes configurar tu propia instancia en **Ajustes**.
- El modo de descarga en audio (MP3) y la resolución máxima dependen de lo que ofrezca cada plataforma y del motor utilizado.
- Algunos videos privados, con restricción de edad o transmisiones en vivo no se pueden descargar.

---

## Aviso legal

Este proyecto se distribuye con fines educativos y de uso personal. **No es una herramienta para redistribuir contenido protegido.**

- Descarga únicamente contenido propio o sobre el que tengas derechos o permiso explícito.
- **No está permitido** usar esta herramienta para redistribuir, republicar, vender o compartir material protegido por derechos de autor.
- Respeta los términos de servicio y las leyes de derechos de autor de cada plataforma.
- Los autores no se responsabilizan del uso indebido de la herramienta ni de las consecuencias legales que pueda acarrear.

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.

© 2026 [TeylorkYT](https://github.com/TeylorkYT)
