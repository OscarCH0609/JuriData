# Fase 00 — Cimientos: repo público, diseño e idiomas

- **Estado:** aprobada
- **Rama:** `fase/00-cimientos`
- **Tag al cerrar:** `v0.1.0`
- **Aprobada por Óscar el:** 2026-12-08 (con todas las recomendaciones de P1 a P10)

## 1. Objetivo

Dejar un repositorio público, profesional y seguro desde el primer commit, que despliega en Netlify una app vacía con el sistema de diseño "editorial sobrio", la navegación por módulos y el cambio de idioma español/inglés funcionando. Para el abogado todavía no hay funciones, pero cada fase siguiente se construye sobre estos cimientos sin tener que rehacerlos.

## 2. Historias de usuario

- Como **abogado**, quiero abrir la app y ver una navegación clara por módulos (escritorio, clientes, expedientes, agenda…) para entender cómo va a estar organizado mi despacho.
- Como **abogado**, quiero cambiar la interfaz entre español e inglés con un clic, sin recargar ni perder lo que estoy viendo, para trabajar en el idioma que prefiera.
- Como **Óscar (desarrollador)**, quiero que un commit con un secreto sea bloqueado antes de salir de mi computadora, para que el repositorio público nunca exponga credenciales.
- Como **Óscar**, quiero que cada pull request pase automáticamente por lint, tipos, pruebas, build y escaneo de secretos, y que genere un deploy preview, para revisar cambios con confianza antes de mergear.
- Como **reclutador o persona que revisa el portafolio**, quiero encontrar un README claro, una licencia explícita, una política de seguridad y un historial de commits ordenado, para evaluar la calidad del trabajo.

## 3. Modelo de datos y migraciones

**No aplica en esta fase.** No se crea proyecto de Supabase, ni tablas, ni migraciones. La preferencia de idioma vive solo en la cookie `NEXT_LOCALE`; la columna `perfiles.idioma` llega en la fase 1.

## 4. Pantallas y flujos

### 4.1 Rutas

Todas las rutas usan nombres en español (sin prefijo de idioma, según §7 de las reglas). Por ahora todas son páginas vacías con su título, una línea que explica qué va a contener el módulo y en qué fase llega.

| Ruta             | Módulo                   | Llega en |
| ---------------- | ------------------------ | -------- |
| `/`              | Redirige a `/escritorio` | —        |
| `/escritorio`    | Escritorio               | Fase 6   |
| `/clientes`      | Clientes                 | Fase 2   |
| `/procesos`      | Procesos (plantillas)    | Fase 2   |
| `/expedientes`   | Expedientes              | Fase 3   |
| `/agenda`        | Agenda                   | Fase 3   |
| `/cobros`        | Honorarios y pagos       | Fase 5   |
| `/reportes`      | Reportes                 | Fase 5   |
| `/protocolo`     | Protocolo notarial       | Fase 6   |
| `/configuracion` | Configuración            | Fase 1   |
| cualquier otra   | Página 404 traducida     | —        |

Las rutas viven en `src/app/(app)/`. El grupo `(publico)` (landing e ingreso) se crea en la fase 1.

### 4.2 Layout base

> **Actualización (2026-12-31):** el aspecto visual descrito en 4.2 y 4.4 (lomo, Spectral, Public Sans, radios) fue reemplazado por el [ADR 0006](../adr/0006-sistema-de-diseno-linea-de-plazos.md). La estructura, el comportamiento móvil y la accesibilidad siguen vigentes.

```
┌──────────────┬──────────────────────────────────────────────┐
│ JuriData     │                                              │
│ (Spectral)   │  Clientes                    ← Spectral 32px │
│──────────────│  Aquí vas a gestionar personas físicas y     │
│ Escritorio   │  jurídicas… Disponible en la fase 2.         │
│ Clientes   ▌ │  ─────────────────────────────────── (regla) │
│ Procesos     │                                              │
│ Expedientes  │                                              │
│ Agenda       │                                              │
│ Cobros       │                                              │
│ Reportes     │                                              │
│ Protocolo    │                                              │
│──────────────│                                              │
│ Configuración│                                              │
│ Idioma: ES|EN│  ← selector temporal (se muda a Configuración │
│ (lomo #EAE4D6)│    → Preferencias en la fase 1)             │
└──────────────┴──────────────────────────────────────────────┘
```

- **Barra lateral "lomo":** fondo `#EAE4D6`, enlaces en Public Sans, el activo marcado con una regla vertical en tinta notarial `#22395C` y `aria-current="page"`.
- **Móvil (< 768 px):** la barra lateral se oculta tras un botón "Menú" y se abre como panel; el foco queda atrapado dentro mientras está abierta y `Esc` la cierra.
- **Accesibilidad:** enlace "Saltar al contenido" como primer elemento enfocable, foco visible en tinta azul, contraste AA verificado para cada combinación de tokens, `prefers-reduced-motion` respetado.

### 4.3 Flujo de cambio de idioma

1. El usuario elige "EN" en el selector.
2. Un _server action_ `cambiarIdioma(locale)` valida el valor con Zod (`"es" | "en"`) y guarda la cookie `NEXT_LOCALE` (1 año, `SameSite=Lax`, `Secure` en producción, `path=/`).
3. El componente llama a `router.refresh()`: la página se vuelve a renderizar en el servidor con el nuevo idioma, **sin recarga completa** y sin perder la ruta. El atributo `<html lang>` también cambia.
4. Resolución del idioma en cada request (`src/i18n/request.ts`): cookie `NEXT_LOCALE` → encabezado `Accept-Language` del navegador → español. (En la fase 1 se antepone `perfiles.idioma`).

### 4.4 Sistema de diseño

- Tokens de §6 de las reglas definidos con `@theme` de Tailwind v4 en `src/app/globals.css` (colores, familias tipográficas, radios de 4–6 px). Nada de colores sueltos en componentes.
- Fuentes **Spectral** y **Public Sans** con `@fontsource` (autoalojadas, sin pedir nada a Google Fonts en tiempo de ejecución). Ambas tienen licencia SIL OFL, compatible con un proyecto privado.
- `tabular-nums` como utilidad para montos y fechas.
- Una página interna `/diseno` **solo en desarrollo** (en producción responde 404) que muestra colores, tipografía, botones y estados, para revisar el sistema de un vistazo y tomar capturas para el README. _(Ver pregunta P9)._

## 5. Integraciones externas

| Servicio | Uso en fase 0                                                       | Plan gratuito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub   | Repo público, Actions, Dependabot, secret scanning, push protection | Gratis e ilimitado en repos públicos                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Netlify  | Hosting, deploy previews por PR, producción desde `main`            | 300 créditos al mes con límite duro (sin recarga). Cada deploy de producción cuesta 15 créditos (≈ 20 por mes como máximo si no hay otro consumo). Los deploy previews, los branch deploys y los deploys fallidos **no** consumen créditos. También consumen: 10 000 requests = 2 créditos, 1 GB de ancho de banda = 20 créditos, 1 GB-hora de cómputo de funciones = 10 créditos. Fuente: documentación de Netlify "Credit-based pricing plans" (actualizada el 30 oct 2026), consultada el 8 dic 2026. |
| Gitleaks | Escaneo de secretos (pre-commit y CI)                               | Binario open source (MIT). La GitHub Action es gratis para cuentas personales.                                                                                                                                                                                                                                                                                                                                                                                                                           |

- **Variables de entorno nuevas:** ninguna. Se corrige `.env.example`: dice que Google Calendar es de la "fase 6", pero en el roadmap es la **fase 4**.
- **Documentación oficial a consultar el día de implementación** (y anotar fecha aquí): Next.js (versión y adaptador de Netlify), next-intl (modo sin rutas), Tailwind v4, Husky v9, gitleaks (sintaxis actual del comando de pre-commit), Netlify (plan gratuito y soporte de Next.js), GitHub (rulesets, secret scanning, private vulnerability reporting).

## 6. Seguridad y privacidad

Aunque todavía no hay datos, esta fase deja montadas las defensas que protegerán los datos de las fases siguientes.

- **Gitleaks en dos capas:**
  - Pre-commit (Husky): corre gitleaks solo sobre lo preparado para commit, con `--redact` para no imprimir el secreto en la terminal. Si gitleaks no está instalado, el hook **falla** con un mensaje que explica cómo instalarlo (`winget install gitleaks`), en vez de saltarse el escaneo en silencio.
  - CI: escanea todo el historial del PR.
  - Archivo `.gitleaks.toml` con las reglas por defecto más una regla para llaves de Supabase.
- **lint-staged:** ESLint y Prettier solo sobre los archivos modificados.
- **GitHub Actions endurecidas:** permisos mínimos (`contents: read`), acciones de terceros fijadas por SHA (Dependabot las actualiza), `concurrency` para cancelar ejecuciones viejas.
- **Dependabot:** actualizaciones semanales de npm y de GitHub Actions, agrupadas para no llenar el repo de PRs.
- **Encabezados de seguridad** en `next.config.ts`: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva, `X-Frame-Options: DENY`. La CSP completa se define en la fase 1, cuando se sepa qué dominios usan Supabase y Google.
- **`SECURITY.md`:** cómo reportar vulnerabilidades por el _private vulnerability reporting_ de GitHub (sin publicar ningún correo personal), qué versiones reciben parches y tiempos de respuesta.
- **Guía de configuración del repo** en `docs/configuracion-inicial.md` (sección GitHub), paso a paso y sin valores reales: ruleset de protección de `main` (PR obligatorio, CI en verde, sin force-push ni borrado), secret scanning, push protection, private vulnerability reporting, alertas de Dependabot y CodeQL (configuración por defecto, gratis en repos públicos).
- **`.gitattributes`** con `* text=auto eol=lf`, para que Windows no convierta finales de línea y rompa Prettier, los hooks o los diffs.
- **`.gitignore`:** ya cubre todo lo necesario para esta fase. Se agrega `referencia/` si se aprueba la opción recomendada en P3.

## 7. Criterios de aceptación

- [ ] `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` pasan en local y en CI.
- [ ] Un commit de prueba con una llave falsa (por ejemplo, una llave AWS de ejemplo) es **bloqueado** por el hook de pre-commit. La prueba se documenta en el PR sin subir la llave.
- [ ] El job de gitleaks en CI está en verde y falla si se le pasa un secreto (verificado en una rama descartable).
- [ ] La URL de Netlify muestra el layout con las 9 páginas de módulo y la 404.
- [ ] Cambiar el idioma traduce **toda** la interfaz al instante (navegación, títulos, descripciones, 404, `<html lang>`, metadatos), y el idioma se mantiene al recargar.
- [ ] Sin cookie, el idioma sigue al navegador (`Accept-Language: en` → inglés; cualquier otro → español).
- [ ] **Pruebas:**
  - Vitest: `messages/es.json` y `messages/en.json` tienen exactamente las mismas claves y ninguna vacía.
  - Vitest: la función que resuelve el idioma prioriza cookie → navegador → español.
  - ESLint: la regla `react/jsx-no-literals` impide texto de interfaz escrito directo en JSX.
  - Playwright (solo Chromium, en CI): abrir `/`, llegar a `/escritorio`, cambiar a inglés, verificar que la navegación cambió y que el idioma persiste al recargar; recorrer el layout con el teclado.
- [ ] Un PR abre un deploy preview en Netlify; el merge a `main` despliega producción.
- [ ] Revisión de contraste AA de todos los pares de tokens usados (documentada en el PR).
- [ ] `README.md` actualizado (badge de CI, fase 0 marcada como ✅, captura del layout con datos ficticios, solo lo que de verdad está hecho), `CHANGELOG.md` con la entrada `[0.1.0]`, `docs/ROADMAP.md` con la fase 0 en ✅, `docs/glosario.md` creado.
- [ ] ADRs: `0001-registrar-decisiones-con-adr.md`, `0002-stack-y-hosting.md`, `0003-idiomas-sin-prefijo-en-url.md`.
- [ ] `git status` limpio de archivos sensibles antes de cada commit; `CLAUDE.md` y `EMPEZAR-AQUI.md` no aparecen en el repo público.

## 8. Fuera de alcance

- Supabase (proyecto, Auth, tablas, migraciones, workflow de migraciones y workflow anti-pausa): fase 1.
- Inicio de sesión, rutas protegidas, landing pública y página `/ingresar`: fase 1.
- Pantalla de Configuración real (Preferencias, Perfil, Despacho, Equipo): fase 1. El selector de idioma de esta fase es temporal.
- Tema oscuro.
- Librería de plazos, feriados y datos de prueba (`referencia/plazos.ts`, `referencia/seed.ts`): fases 2 y 3.
- Formato de montos y fechas con datos reales: se configura el formateador de next-intl, pero no hay datos que mostrar.
- Dominio propio, demo pública y monitoreo de errores.

## 9. Riesgos y preguntas abiertas

Cada pregunta trae una recomendación. Si Óscar la acepta, se aplica tal cual.

**P1. El repositorio está dentro de OneDrive.** OneDrive intenta sincronizar `node_modules/` y `.next/` (decenas de miles de archivos). Eso suele provocar errores `EPERM` al compilar, archivos bloqueados y conflictos de sincronización.
→ _Recomendación:_ mover el repo a una carpeta fuera de OneDrive (por ejemplo `C:\dev\juridata`) **antes** de instalar dependencias. GitHub ya funciona como respaldo.

**P2. Versión de Next.js.** Las reglas dicen Next.js 15, pero en noviembre de 2026 ya hay versiones mayores más nuevas, y la 15 deja de recibir parches antes.
→ _Recomendación:_ usar la versión estable vigente de Next.js (16 o la que corresponda al implementar), confirmar que el adaptador de Netlify la soporta y actualizar la tabla del stack en las reglas y el README. Si se prefiere quedarse en la 15, anotar hasta cuándo recibe parches de seguridad.

**P3. Qué hacer con `referencia/`.** Las reglas piden integrar lo útil en `src/` y borrar la carpeta antes del primer push. Pero casi todo su contenido pertenece a fases futuras (plazos: fase 3; seed y tipos: fases 2 y 3), y adelantar trabajo de otras fases también está prohibido.
→ _Recomendación:_ no integrar nada en esta fase. Agregar `referencia/` al `.gitignore` para que nunca se publique pero siga disponible localmente, y borrarla cuando las fases 2 y 3 la hayan absorbido. (Alternativa: sacarla a una carpeta fuera del repo).

**P4. Correo en los commits.** El repo es público, y cada commit publica el correo configurado en Git. Hoy Git está configurado con un correo personal.
→ _Recomendación:_ configurar en este repo el correo _noreply_ que da GitHub (`<id>+OscarCH0609@users.noreply.github.com`) y activar en GitHub "Block command line pushes that expose my email". El commit inicial que ya existe no se reescribe.

**P5. Git y gitleaks en la computadora.** Git solo está disponible dentro de GitHub Desktop, y gitleaks no está instalado.
→ _Recomendación:_ instalar Git for Windows, GitHub CLI y gitleaks con `winget` antes de empezar. Sin gitleaks local, el hook de pre-commit bloquea los commits (decisión de seguridad de §6).

**P6. Remoto.** El repo local apunta a `https://github.com/OscarCH0609/JuriData.git` (HTTPS, con mayúsculas), y el kit menciona `git@github.com:OscarCH0609/juridata.git` (SSH, en minúsculas). GitHub no distingue mayúsculas, así que ambos llevan al mismo repo.
→ _Recomendación:_ dejar HTTPS (GitHub CLI maneja la autenticación) y no renombrar el repo. ¿El repo en GitHub ya es público?

**P7. Versión de Node.** Está instalado Node 24, que es LTS. El borrador del README pide Node 22+.
→ _Recomendación:_ fijar Node 24 en `.nvmrc`, en `engines` de `package.json`, en CI y en Netlify.

**P8. Indexación por buscadores.** La URL de Netlify es pública aunque la app esté vacía.
→ _Recomendación:_ `robots: noindex` hasta el lanzamiento de la fase 6, para que Google no indexe una app a medias.

**P9. Página de muestra del diseño.** `/diseno` solo en desarrollo, para revisar tokens y tomar capturas.
→ _Recomendación:_ incluirla; es barata y le da al README capturas útiles desde la fase 0.

**P10. Ideas extra (opcionales, todas gratis):**

- _commitlint_ en el hook `commit-msg` para que los mensajes cumplan Conventional Commits automáticamente. → Recomendado.
- Plantilla de PR (`.github/pull_request_template.md`) con la checklist de cierre de fase. → Recomendado.
- `CONTRIBUTING.md` corto que aclare que el proyecto no acepta contribuciones externas (coherente con la licencia). → Recomendado.

**Riesgo — créditos de Netlify.** El plan gratuito funciona por créditos mensuales y cada deploy consume una parte. Con un merge a `main` por fase no debería ser problema, pero si se agotan, el sitio se pausa hasta el mes siguiente. Se verifica el consumo real antes de conectar y se anota en §5.

**Paso manual de Óscar en esta fase:** conectar el repo en Netlify (Import from Git), activar las opciones de seguridad de GitHub siguiendo la guía y aprobar el PR. Todo lo demás queda en código.
