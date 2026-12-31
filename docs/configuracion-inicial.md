# Configuración inicial (pasos manuales, una sola vez)

Casi todo en JuriData se configura con código. Esta guía reúne los pocos pasos que hay que hacer a mano en paneles externos. **Nunca pegués valores reales (llaves, tokens, correos) en este documento.**

## 1. Herramientas locales

En Windows, con `winget`:

```bash
winget install --id Git.Git -e --source winget
winget install --id GitHub.cli -e --source winget
winget install --id Gitleaks.Gitleaks -e --source winget
```

Después abrí una terminal nueva, para que el `PATH` se actualice, y autenticá GitHub CLI con `gh auth login`.

Usá Node.js 24 (la versión está fijada en `.nvmrc`).

> **No clonés el repo dentro de OneDrive, Dropbox ni Google Drive.** La sincronización de `node_modules/` y `.next/` provoca errores de archivos bloqueados al compilar. Usá una carpeta como `C:\dev\juridata`.

### Correo de los commits

El repositorio es público, y cada commit publica el correo configurado en Git. Usá el correo _noreply_ que da GitHub, solo para este repo:

```bash
git config user.email "<id>+<usuario>@users.noreply.github.com"
```

Lo encontrás en GitHub → _Settings_ → _Emails_. En esa misma página, activá **"Keep my email addresses private"** y **"Block command line pushes that expose my email"**.

## 2. Seguridad del repositorio en GitHub

Todo esto es gratis en repositorios públicos.

### 2.1 Protección de la rama `main` (ruleset)

_Settings_ → _Rules_ → _Rulesets_ → _New ruleset_ → _New branch ruleset_:

1. **Name:** `Proteger main` · **Enforcement status:** _Active_.
2. **Target branches:** _Add target_ → _Include default branch_.
3. Activá:
   - **Restrict deletions**
   - **Block force pushes**
   - **Require a pull request before merging**. Con una sola persona en el proyecto, dejá _Required approvals_ en `0`: GitHub no permite aprobar tu propio PR, pero igual quedan el PR y los checks como registro.
   - **Require status checks to pass** → _Add checks_ y elegí los tres jobs del workflow CI: `Lint, tipos, pruebas y build`, `Pruebas end-to-end (Playwright)` y `Escaneo de secretos (gitleaks)`. Aparecen en la lista después de la primera ejecución del CI.
   - **Require linear history** (coherente con los _squash merges_).
4. _Create_.

### 2.2 Escaneo de secretos y alertas

_Settings_ → _Advanced Security_ (en algunas cuentas se llama _Code security_):

- **Secret Protection** (_secret scanning_): _Enable_.
- **Push protection**: _Enable_. GitHub rechaza un push que contenga un secreto reconocido.
- **Private vulnerability reporting**: _Enable_. Es el canal que indica `SECURITY.md`.
- **Dependabot alerts** y **Dependabot security updates**: _Enable_. Las actualizaciones semanales ya están configuradas en `.github/dependabot.yml`.
- **CodeQL analysis** → _Set up_ → _Default_: análisis estático de seguridad del código TypeScript.

### 2.3 Opciones del repositorio

_Settings_ → _General_:

- _Pull Requests_: dejá activado solo **Allow squash merging** y activá **Automatically delete head branches**.

## 3. Netlify

1. Entrá a [app.netlify.com](https://app.netlify.com) con tu cuenta de GitHub.
2. _Add new project_ → _Import an existing project_ → _GitHub_ → autorizá el acceso **solo a este repositorio** (no a todos).
3. Elegí `JuriData`. Netlify lee `netlify.toml`: el comando de build (`npm run build`), la carpeta (`.next`) y Node 24 ya vienen configurados. No hace falta tocar nada más.
4. **Project name:** `juridata` (si está libre). La URL queda como `https://juridata.netlify.app`.
5. _Deploy_.
6. En _Project configuration_ → _Build & deploy_ → _Branches and deploy contexts_, confirmá:
   - **Production branch:** `main`.
   - **Deploy Previews:** _Any pull request against your production branch_.
   - **Branch deploys:** _None_.

### Límites del plan gratuito

300 créditos al mes con límite duro. Cada deploy de producción cuesta 15 créditos, y los deploy previews no cuestan nada. Revisá el consumo en _Team_ → _Usage_ cada cierto tiempo. Si se acaban los créditos, el sitio se detiene hasta el mes siguiente.

## 4. Base de datos local (Supabase CLI)

La app necesita una base de datos Supabase. En tu computadora corre con Docker.

1. Instalá **Docker Desktop**. En Windows necesita WSL 2: si Docker dice que WSL no está instalado o falla, abrí PowerShell **como administrador**, corré `wsl --install` y reiniciá.
2. En la carpeta del proyecto:

   ```bash
   npm run db:start     # levanta Postgres, Auth, Storage y Mailpit en Docker
   npm run db:reset     # aplica todas las migraciones desde cero
   npm run db:test      # corre las pruebas pgTAP de RLS (supabase/tests/)
   ```

3. `db:start` imprime la **API URL** y la **Publishable key** locales. Copiá `.env.example` a `.env.local` y pegá esos dos valores en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. La **secret key** local va en `SUPABASE_SERVICE_ROLE_KEY` (solo si vas a probar recordatorios o Google Calendar).
4. `npm run dev -- --port 3100` y abrí http://localhost:3100.
5. En desarrollo, la pantalla de ingreso tiene un formulario de **enlace por correo**: escribí cualquier correo ficticio y abrí el enlace en Mailpit (http://127.0.0.1:54324). Así probás sin configurar Google.

`.env.local` está en `.gitignore`. Nunca lo subas.

## 5. Proyecto de producción en Supabase

1. En [supabase.com](https://supabase.com), creá un proyecto **separado** del de pruebas (el plan gratuito permite dos). Elegí una región cercana (por ejemplo, `us-east-1`) y guardá la contraseña de la base de datos en tu gestor de contraseñas.
2. _Authentication_ → _URL Configuration_: **Site URL** `https://juridata.netlify.app` y, en **Redirect URLs**, `https://juridata.netlify.app/auth/callback`.
3. _Authentication_ → _Sign In / Providers_ → **Email**: dejá activado _Enable Email provider_ y **desactivá _Confirm email_**. Las cuentas con correo y contraseña quedan listas al crearlas. Las invitaciones a un despacho solo se aceptan al ingresar con Google (ver la migración `20261230200000_invitaciones_solo_con_google.sql`). En _Policies_, subí _Minimum password length_ a 10 para que coincida con la validación de la app.
4. En GitHub → _Settings_ → _Environments_, creá el ambiente `produccion` y agregá estos secretos (los usa `.github/workflows/migraciones.yml`):
   - `SUPABASE_ACCESS_TOKEN`: token personal de _Account_ → _Access Tokens_.
   - `SUPABASE_DB_PASSWORD`: la contraseña del paso 1.
   - `SUPABASE_PROJECT_REF`: el identificador del proyecto (aparece en la URL del panel).
5. En GitHub → _Settings_ → _Secrets and variables_ → _Actions_, agregá `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` (valores públicos) para el workflow que evita la pausa por inactividad.
6. En Netlify → _Project configuration_ → _Environment variables_, agregá las variables de `.env.example` con los valores de producción. `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`, `RESEND_API_KEY` y `CRON_SECRET` se marcan como **secretas** y con alcance solo _Functions_ (no _Builds_).

A partir de ahí, cada merge a `main` que toque `supabase/migrations/` aplica las migraciones solo.

## 6. Google: inicio de sesión y Calendar

### 6.1 Proyecto en Google Cloud

1. En [console.cloud.google.com](https://console.cloud.google.com), creá un proyecto `JuriData`.
2. _APIs & Services_ → _Library_ → habilitá **Google Calendar API**.
3. _Google Auth Platform_ → _Branding_: nombre de la app, correo de soporte, logo opcional y los enlaces `https://juridata.netlify.app/privacidad` y `https://juridata.netlify.app/terminos`.
4. _Audience_: tipo **External**.
5. _Data Access_: agregá los alcances `openid`, `email`, `profile`, `https://www.googleapis.com/auth/calendar.events` y `https://www.googleapis.com/auth/calendar.app.created`.

### 6.2 Credenciales

_Clients_ → _Create client_ → **Web application**:

- **Authorized redirect URIs**:
  - `https://<proyecto>.supabase.co/auth/v1/callback` (login con Supabase).
  - `https://juridata.netlify.app/api/google/calendar/callback` (permiso de Calendar).
  - En local: `http://127.0.0.1:54321/auth/v1/callback` y `http://localhost:3100/api/google/calendar/callback`.

Copiá el _Client ID_ y el _Client secret_ **directo** a:

- Supabase producción → _Authentication_ → _Sign In / Providers_ → **Google** (activar).
- Netlify: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_CALENDAR_REDIRECT_URI`.
- Local: `.env.local` (y `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`/`SECRET` para `supabase/config.jsonc`; después cambiá `enabled` a `true` en el bloque de Google).

No descargues el JSON de credenciales: si lo hacés, borralo; `client_secret*.json` está en `.gitignore`, pero lo más seguro es no tenerlo.

### 6.3 Modo de prueba o producción

- **Iniciar sesión** (`openid`, `email`, `profile`) es gratis y funciona para cualquier cuenta al **publicar la app** (_Audience_ → _Publish app_). Estos alcances no requieren verificación de Google.
- **Calendar** usa alcances sensibles. Mientras la app no esté verificada, Google muestra una advertencia de "app no verificada" al conectar Calendar y limita la cantidad de usuarios. Para el despacho piloto alcanza. Para quitar la advertencia, Google pide un dominio propio verificado, la política de privacidad publicada y un video del uso del permiso; la verificación de alcances sensibles no tiene costo, pero el dominio sí (queda como "pendiente de presupuesto").

### 6.4 Llave de cifrado de tokens

Generá una llave de 32 bytes y guardala en `TOKEN_ENCRYPTION_KEY` (Netlify y `.env.local`, nunca en el repo):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Si la llave se pierde o se cambia, los usuarios tienen que volver a conectar Google Calendar.

## 7. Recordatorios por correo (opcional)

1. Creá una cuenta gratuita en [Resend](https://resend.com) (3 000 correos al mes, 100 por día) y verificá un dominio remitente. Sin dominio propio, Resend solo permite enviarte correos a vos mismo.
2. En Netlify: `RESEND_API_KEY` y `CORREO_REMITENTE` (por ejemplo, `JuriData <avisos@tu-dominio>`).
3. Generá `CRON_SECRET` con `openssl rand -hex 32` y guardalo en Netlify **y** como secreto de GitHub Actions, junto con `APP_URL` (`https://juridata.netlify.app`). Lo usan `recordatorios.yml` y `sincronizar-google.yml`.

Sin estas variables, la app funciona igual y los vencimientos se ven en el escritorio y en la agenda.

## 8. Pendientes conocidos

- **Respaldos:** el plan gratuito de Supabase no incluye respaldos descargables. Hasta definir una solución, exportá la base periódicamente con `npx supabase db dump --linked --data-only -f backups/respaldo.sql` (la carpeta `backups/` está en `.gitignore`) y movelo a un lugar cifrado fuera del repositorio. Nunca subas respaldos a GitHub, tampoco como artefactos de Actions: en un repositorio público son descargables.
- **Monitoreo de errores:** pendiente de elegir un servicio con plan gratuito.
