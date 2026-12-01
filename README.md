# Control de Acceso Torniquetes — App oficial

Registro de asistencia por QR para una escuela con 4 torniquetes.
**La RF de Dahua abre el torniquete (sistema aparte, no se toca).**
El QR solo registra asistencia: al escanear, el monitor muestra la
foto en grande, nombre, matrícula, grupo, torniquete y hora, se
guarda el movimiento y se avisa al tutor **solo por Telegram**.

> Esto es la app oficial (código real, deployable). No es el prototipo
> de Muse: ese solo sirvió para probar la idea.

## Qué hace

- **Torniquete (`/`)**: pantalla kiosk para la PC de Windows. Lector QR
  que escribe el código sin Enter: auto-captura a los ~220 ms si llega
  en ráfaga y ~650 ms si se teclea a mano, muestra
  "Código detectado — registrando automáticamente…", limpia el campo
  y deja el foco listo para el siguiente alumno. Enter/botón siguen
  como respaldo. Entrada/salida alterna sola (primer escaneo entrada,
  siguiente salida). Foto GRANDE de quien pasa.
- **Alumnos (`/alumnos`)**: alta con foto (JPEG/PNG), matrícula
  automática secuencial sin guiones (año + consecutivo, p. ej.
  2026009), o manual normalizada (2026-001 → 2026001). El QR codifica
  exactamente la matrícula. Elegir un tutor ya registrado (buscador,
  muestra cuántos alumnos ya tiene) o registrar uno nuevo ahí mismo.
  Parentesco **por alumno** (Madre, Padre, Abuela, Abuelo, Tía, Tío,
  Hermana, Hermano, Otro), obligatorio si hay tutor. Lista con foto
  circular de perfil (iniciales solo si no hay foto). Credenciales QR
  para imprimir y plastificar, con descarga de QR en PNG.
- **Tutores (`/tutores`)**: solo Telegram (@usuario). Cada tarjeta
  muestra sus alumnos (nombre, matrícula, grupo, parentesco con ese
  alumno) o "Sin alumnos asignados", y su código de vinculación.
- **Reporte (`/reporte`)**: por fecha y grupo, con CSV para Excel.
  Resumen: entraron, dentro ahora, ausentes.
- **Avisos (`/avisos`)**: historial de Telegram con estado
  (`telegram_enviado`, `telegram_simulado`, `sin_telegram`,
  `sin_entregar`) y mensaje exacto.

## Stack

Next.js 14 (App Router) + Supabase (Postgres + Storage) + Telegram
Bot API. Despliegue en Vercel. Sin WhatsApp, sin portal de tutores.

## Paso 1 — Supabase (base de datos real)

1. Crea cuenta en https://supabase.com y un proyecto nuevo.
   Anota la URL y las keys en **Settings → API**.
2. En **SQL Editor → New query**, pega y ejecuta `supabase/schema.sql`.
3. En **Storage → New bucket**, crea `fotos-alumnos` como **público**.
4. Opcional, solo para probar: ejecuta `supabase/seed-demo.sql`
   (8 alumnos / 5 tutores demo, matrículas 2026001–2026008).
   **Bórralos antes de cargar la lista real.**
5. Copia `.env.example` a `.env.local` y rellena
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y
   `SUPABASE_SERVICE_ROLE_KEY`. La service key es secreta: solo
   servidor, nunca en el navegador ni en git.

## Paso 2 — Bot de Telegram (BotFather)

1. En Telegram, abre **@BotFather** → `/newbot` → ponle nombre y
   usuario (debe terminar en `bot`, p. ej. `asistencias_escuela_bot`).
2. Copia el **token** que te da. Guárdalo en `TELEGRAM_BOT_TOKEN`
   en `.env.local` y en Vercel. **Nunca lo pegues en chat ni en
   el código.**
3. Pon `TELEGRAM_BOT_USERNAME` (sin @) y `NEXT_PUBLIC_APP_URL`
   (la URL de Vercel del paso 3).
4. Activa el webhook para que el bot reciba los `/start`:
   ```
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<tu-app>.vercel.app/api/telegram/webhook"
   ```
   Debe responder `{"ok":true}`.
5. **Vinculación del tutor**: cada tutor tiene un código en su
   tarjeta (p. ej. `MARIA1`). El tutor abre el bot y manda
   `/start MARIA1` (o abre `https://t.me/<bot>?start=MARIA1`).
   También funciona `/start <matrícula-del-alumno>`.
   Con eso se guarda su `telegram_chat_id` y empiezan a llegarle
   los avisos. Sin este paso, el aviso queda como `sin_entregar`.

## Paso 3 — Desplegar en Vercel

```bash
npm install
npm run build   # verifica que compila
```
1. Sube el código a un repositorio de GitHub (privado).
2. En https://vercel.com → **Add New → Project** → importa el repo.
3. En **Settings → Environment Variables**, agrega las 6 variables
   de `.env.example` (las 3 de Supabase + token y usuario de
   Telegram + `NEXT_PUBLIC_APP_URL`).
4. Deploy. Anota la URL, p. ej. `https://torniquetes-escuela.vercel.app`.
5. Repite el paso 2.4 con esa URL para activar el webhook.

## Paso 4 — PCs de los torniquetes (Windows)

En cada una de las 4 PCs:

1. Instala Google Chrome.
2. Crea un acceso directo en el escritorio con destino:
   ```
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk https://<tu-app>.vercel.app/
   ```
   El modo kiosk abre a pantalla completa, sin barra ni menús.
   Si una PC es de un torniquete específico, agrégale al final
   `?torniquete=2` (la página lo lee como torniquete inicial —
   si no, se elige en el selector 1–4).
3. Para arranque automático: `Win + R` → `shell:startup` → copia
   ahí el acceso directo. Al prender la PC, abre sola la pantalla.
4. Conecta el lector QR por USB. No necesita drivers: trabaja
   como teclado. Verifica que escriba el código y que la app lo
   registre sola, sin Enter.

> Nota: si tu lector sí está configurado para mandar Enter, también
> funciona: Enter es respaldo, no estorba.

## Paso 5 — Probar antes de poner los 4

1. Con **1 torniquete y 10 alumnos reales**: escanea entrada y
   salida, revisa foto grande, hora, reporte del día y que el
   aviso llegue por Telegram al tutor.
2. Verifica que el torniquete siga abriendo con la RF de Dahua
   (esta app no lo controla; si no abre, el problema es del
   sistema Dahua, no de esta app).
3. Carga la lista completa: prepara el CSV con
   `scripts/plantilla-alumnos.csv` como ejemplo
   (columnas: `matricula,nombre,grupo,foto_url,nombre_tutor,telegram_tutor,parentesco`),
   la matrícula puede ir vacía (se genera sola) y luego:
   ```bash
   node --env-file=.env.local scripts/import-csv.mjs scripts/lista-real.csv
   ```
   Las fotos se suben después desde Alumnos, o poniendo su URL en
   `foto_url` (deben estar en el bucket `fotos-alumnos`).
4. Pide a los tutores que se vinculen con `/start <código>`.
5. Replica el kiosk en los otros 3 torniquetes.

## Correr en local

```bash
cp .env.example .env.local   # rellenar valores reales
npm install
npm run dev                  # http://localhost:3000
```

## Variables de entorno

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Key pública (lectura en navegador) |
| `SUPABASE_SERVICE_ROLE_KEY` | Key secreta, solo servidor (escrituras) |
| `TELEGRAM_BOT_TOKEN` | Token de BotFather, secreto |
| `TELEGRAM_BOT_USERNAME` | Usuario del bot, sin @ |
| `NEXT_PUBLIC_APP_URL` | URL pública de la app (webhook) |

## Estructura

```
app/
  page.tsx                 Torniquete (kiosk, auto-captura sin Enter)
  alumnos/page.tsx         Alta/listado, foto, QR, credenciales
  tutores/page.tsx         Tutores solo Telegram + sus alumnos
  reporte/page.tsx         Reporte diario por fecha/grupo + CSV
  avisos/page.tsx          Historial de avisos Telegram
  api/scan/route.ts        Registro entrada/salida + aviso Telegram
  api/students/route.ts    CRUD alumnos, matrícula automática
  api/students/photo/route.ts  Foto -> Supabase Storage
  api/tutors/route.ts      CRUD tutores
  api/telegram/webhook/route.ts  /start <código|matrícula> -> vincula chat_id
  api/report/route.ts      Reporte diario
  api/notifications/route.ts    Historial de avisos
components/  QRCodeImage.tsx, Avatar.tsx, Nav.tsx
lib/  types.ts, supabase.ts, matricula.ts, telegram.ts
supabase/  schema.sql, seed-demo.sql
scripts/  plantilla-alumnos.csv, import-csv.mjs
```

## Falta para producción (no inventado)

- Token real de Telegram (BotFather) y `TELEGRAM_BOT_TOKEN` en Vercel.
- Proyecto real de Supabase con `schema.sql` ejecutado y bucket creado.
- Lista real de ~1,100 alumnos (CSV) y sus fotos.
- Vinculación de cada tutor con `/start <código>`.
- Login de administrador (v1 sin login: las PCs son internas;
  añade Supabase Auth y restringe las políticas RLS si se necesita).
- Respaldo automático de Supabase y modo offline en kiosk
  (hoy, si se va el internet, el escaneo falla y hay que reintentar).

> Zona horaria: corregida el 2026-12-01 en `lib/mexicoCity.ts`
> (America/Mexico_City con Intl, sin -6 h fijo). El escaneo, el
> reporte y la hora del aviso a Telegram ya usan el día local de
> la escuela, así que un registro cerca de la medianoche ya no se
> clasifica en el día equivocado.
