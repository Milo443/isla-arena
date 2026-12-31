# La Arena del Chat: Isla Kawaii 3D (TikTok Live 9:16)

Juego interactivo **100% automático (desatendido)** para directos verticales de TikTok Live (`1080×1920`, 60 FPS) con estética **diorama 3D anime cute y texturas pixel-art estilo *The Legend of Zelda: The Minish Cap***:

- **Diorama 3D Pixel-Art (`NearestFilter`) en Three.js**: isla flotante con mini islas temáticas (árbol sakura con farol, arco Torii, setas con cristal giratorio y Mini Casita Minish con humo), cascada animada, 4 cielos/climas dinámicos reactivos a regalos (`day`, `sunset`, `sakura_storm`, `starfall`) y personajes **chibi 3D** con 5 peinados y 7 accesorios. Servido 100% localmente desde `/vendor/three` (sin CDN externo).
- **Cinemáticas Anime y Dirección de Cámara 3D**: bandas diagonales *cut-in* con líneas de velocidad, cámara lenta y órbitas dinámicas para regalos y movimientos especiales.
- **Audio Procedural y Voces Únicas**:
  - Música de fondo **8-bit chiptune** 100% procedural (0% copyright) con 3 estados (`normal`, `urgent`, `boss`) y *auto-ducking* cuando habla el narrador.
  - Sonido de rebote anime `"kya~!"` / `"kyu~!"` sintetizado con tono, formante e inflexión únicos por cada personaje.
  - **Comentarista IA en español**: soporta **NVIDIA Nemotron (`nvidia/nemotron-3.5-lightning-30b-a3b`)** o **Gemini (`gemini-3.5-flash-lite`)** con **Edge TTS** (`es-MX-DaliaNeural` con tono cute `+24Hz` / `+12%`), plantillas adorables de respaldo sin API key y fallback de voz del navegador.
- **Retención y Mecánicas Dinámicas**:
  - **Comandos de chat**: `!dash` (o `bum`), `!salto`, `!foco`, `!color <color>`, `!gorro` y votos `1`/`2`/`3` para elegir el modificador de la siguiente ronda.
  - **Modos rotativos**: Clásico, **Boss Raid** (Rey Slime Minish 2200 HP), **Equipos** (Sakura vs Cielo) y modificadores votados (**Hielo**, **Gravedad Baja**, **Bombas**).
  - **Cofres Gacha**, recompensas **👑 SE BUSCA** (*Bounty*), sistema persistente de **XP / Niveles** (capas desde Nv. 5 y auras desde Nv. 15) en `data/stats.json`.
  - **Incentivos para baja audiencia**: **Meta de Likes dinámica** (`50` / `200` / `600` según espectadores), **Hora Feliz** automática tras `HAPPY_HOUR_IDLE_SEC` segundos sin regalos (el próximo regalo abre Cofre Sorpresa), entradas `MEMBER` con bienvenida y ventaja sutil para humanos frente a bots.
- **Aislamiento de Vista Previa (`?preview=1`)**: `/admin` incrusta `/overlay?preview=1`. El servidor designa un único overlay autoritativo (priorizando `/overlay` sobre `/overlay?preview=1`), evitando ganadores o telemetría duplicada cuando OBS y el panel están abiertos al mismo tiempo.
- **Moderación automática**: filtra nombres ofensivos y enlaces antes de mostrarlos o pasarlos al narrador.

---

## 1. Inicio rápido (desarrollo)

```bash
npm install
npm run dev
```

Abre en tu navegador:
- **Panel & Simulador:** http://localhost:3000/admin
- **Overlay OBS (9:16):** http://localhost:3000/overlay
- **Página de inicio:** http://localhost:3000/

---

## 2. Despliegue 24/7 (producción)

```bash
npm run build
npm start
```

Para mantenerlo activo de forma continua con **PM2**:

```bash
npm install -g pm2
npm run build
pm2 start dist/server.js --name isla-kawaii
pm2 save
```

**Protección 24/7 incluida:**
- El servidor escucha por defecto en `127.0.0.1`; define `ADMIN_PASSWORD` antes de exponer `HOST=0.0.0.0`.
- `data/stats.json` se guarda de forma atómica (`.tmp` → rename) con copia `.bak` de recuperación automática y respaldos diarios en `data/backups/` (retención de los últimos 7 días).
- Los mapas temporales de likes y entradas en TikTok se limpian automáticamente cada 15 minutos para evitar crecimiento de memoria en sesiones largas.

---

## 3. Configuración opcional (`.env`)

Copia `.env.example` a `.env` si quieres personalizar variables:

| Variable | Por defecto | Descripción |
| :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | Interfaz de escucha (`0.0.0.0` solo si defines `ADMIN_PASSWORD`) |
| `PORT` | `3000` | Puerto del servidor local (`/overlay` y `/admin`) |
| `ADMIN_PASSWORD` | *(vacío)* | Contraseña opcional (HTTP Basic Auth) para `/admin` y WS admin |
| `TIKTOK_USERNAME` | *(vacío)* | Usuario TikTok Live para auto-conectar (sin `@`) |
| `TIKTOK_SIGN_API_KEY` | *(vacío)* | API Key opcional de EulerStream para reducir *rate limits* en 24/7 |
| `NVIDIA_API_KEY` | *(vacío)* | API Key de NVIDIA NIM para usar Nemotron como narrador principal |
| `NVIDIA_MODEL` | `nvidia/nemotron-3.5-lightning-30b-a3b` | Modelo NVIDIA Nemotron para narraciones rápidas |
| `NVIDIA_BASE_URL` | `https://integrate.api.nvidia.com/v1` | Endpoint OpenAI-compatible de NVIDIA NIM |
| `GEMINI_API_KEY` | *(vacío)* | API Key opcional de Gemini (alternativa si no usas `NVIDIA_API_KEY`) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Modelo Gemini alternativo |
| `AI_TIMEOUT_MS` | `8500` | Timeout máximo (ms) para llamadas al narrador IA |
| `AI_MIN_PRIORITY` | `2` | Prioridad mínima para llamar a la IA (`1`=todo, `2`=T2–T4/hitos, `3`=solo épicos) |
| `TTS_ENABLED` | `true` | Activa/desactiva voz neuronal Edge TTS |
| `TTS_VOICE` | `es-MX-DaliaNeural` | Voz femenina neuronal de Edge TTS (también puedes usar `es-CO-SalomeNeural`, `es-PE-CamilaNeural`, `es-MX-JorgeNeural`) |
| `TTS_PITCH` | `+24Hz` | Tono de la voz Edge TTS (valores mayores = más aguda/cute) |
| `TTS_RATE` | `+12%` | Velocidad de la voz Edge TTS |
| `MIN_BOTS` | `8` | Mínimo de personajes en la arena (auto-fill) |
| `ROUND_DURATION_SEC` | `75` | Duración de cada ronda en segundos |
| `MUSIC_ENABLED` | `true` | Música 8-bit procedural en el overlay |
| `LIKE_GOAL_TARGET` | `50` | Meta inicial de likes (escala automáticamente a 50/200/600) |
| `HAPPY_HOUR_IDLE_SEC` | `300` | Segundos sin regalos antes de activar Hora Feliz |

---

## 4. Cómo añadirlo a OBS Studio o TikTok Live Studio

1. Inicia el servidor (`npm run dev` o `npm run build && npm start`).
2. En OBS Studio, agrega una **Fuente → Navegador**.
3. Configura:
   - **URL:** `http://localhost:3000/overlay` *(sin `?preview=1`)*
   - **Ancho:** `1080`
   - **Alto:** `1920`
   - Activa **Controlar audio a través de OBS** (y si quieres oírlo tú, activa la monitorización en el Mezclador de Audio).
4. En `/admin`, escribe tu `@usuario` de TikTok Live y pulsa **Conectar**. Puedes dejar `/admin` abierto durante el directo gracias al aislamiento `?preview=1`.

---

## 5. Niveles de regalos (mapeados por monedas)

| Nivel | Monedas | Efecto en la Isla Kawaii |
| :--- | :--- | :--- |
| **Nivel 1** | `1–4` (ej. Rosa) | Revive si cayó, o crece `+25%` con burbuja mágica protectora |
| **Nivel 2** | `5–29` | **Embiste Cometa**: 3 estrellas doradas orbitales (empuje x2) + Cofre Sorpresa |
| **Nivel 3** | `30–199` | **Vórtice**: 5 mini clones chibi con tu avatar + rayo estelar al líder |
| **Nivel 4** | `200+` | **Supernova / Lluvia Estelar**: cámara lenta, 6 meteoros y coloso dorado con corona |

Puedes ajustar estos umbrales en `src/config.ts` (`classifyGiftTier`).
