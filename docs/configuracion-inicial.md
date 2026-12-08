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

## 4. Supabase y Google

Llegan en la fase 1. Esta guía se amplía en esa fase.
