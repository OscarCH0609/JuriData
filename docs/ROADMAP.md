# JuriData — Hoja de ruta

**7 fases hasta la versión 1.0**, más mejoras opcionales después. Cada fase es un incremento usable y publicado: spec aprobada → rama → commits → PR → merge → tag → push.

No se empieza una fase sin cerrar la anterior. Cada fase incluye sus propias pruebas, seguridad, traducciones (español e inglés) y documentación: nada se deja "para el final".

Estado: ⬜ pendiente · 🟨 implementada, pendiente de verificar con Supabase y publicar · ✅ publicada

| #   | Fase                                                                    | Tag    | Estado |
| --- | ----------------------------------------------------------------------- | ------ | ------ |
| 0   | Cimientos: repo público, diseño e idiomas                               | v0.1.0 | ✅     |
| 1   | Cuentas con Google, despacho, equipo y configuración                    | v0.2.0 | 🟨     |
| 2   | Clientes y procesos personalizables                                     | v0.3.0 | 🟨     |
| 3   | Expedientes, agenda y plazos                                            | v0.4.0 | 🟨     |
| 4   | Sincronización con Google Calendar                                      | v0.5.0 | 🟨     |
| 5   | Honorarios, pagos y reportes para Hacienda                              | v0.6.0 | 🟨     |
| 6   | Protocolo notarial, escritorio y lanzamiento                            | v1.0.0 | 🟨     |
| —   | Después de 1.0: portal del cliente, documentos, factura electrónica, IA | v1.x   | ⬜     |

> **Estado al 30 de diciembre de 2026:** las fases 1 a 6 están implementadas en `main` (local) y pasan lint, tipos, pruebas unitarias, e2e de páginas públicas y build. Falta verificarlas contra Supabase local (`supabase db reset`, pruebas pgTAP de RLS, flujos con sesión), escribir sus specs retroactivas y publicarlas con su PR y tag. Diferencias con el alcance original: el estado de cuenta se imprime o guarda como PDF desde el navegador (sin librería de PDF), los reportes se exportan a CSV que abre Excel, la sincronización con Calendar usa sondeo cada 15 minutos (las notificaciones push exigen dominio verificado) y el monitoreo de errores y los respaldos periódicos quedan pendientes (ver la fase 6).

---

## Fase 0 — Cimientos: repo público, diseño e idiomas · `v0.1.0`

**Objetivo:** un repositorio público, profesional y seguro desde el primer commit, que despliega una app vacía con el sistema de diseño y el cambio de idioma funcionando.

Alcance:

- Next.js 15 + TypeScript strict + Tailwind v4 + ESLint + Prettier.
- Archivos del repo: `.gitignore` (incluido en el kit), `.env.example`, `LICENSE` "Todos los derechos reservados" (incluido en el kit, no cambiarlo), `README.md` de portafolio, `CHANGELOG.md` y `SECURITY.md` (cómo reportar vulnerabilidades).
- Husky + lint-staged + **gitleaks** en pre-commit. GitHub Actions en cada PR: lint, typecheck, test, build y gitleaks. Dependabot.
- Explicale a Óscar cómo activar en GitHub: protección de la rama `main`, _secret scanning_ y _push protection_ (gratis en repos públicos).
- `next-intl` configurado sin prefijo en la URL, con `messages/es.json` y `messages/en.json`, el test de claves faltantes y `docs/glosario.md`.
- Tokens de diseño, fuente Onest, iconos Phosphor y layout base (ver ADR 0006): barra lateral con iconos, páginas vacías por módulo y un selector de idioma temporal en la barra lateral (en la fase 1 se muda a Configuración).
- Deploy en **Netlify** (plan gratuito) conectado al repo, con deploy previews por PR.
- README en inglés a partir del borrador del kit, marcando qué está implementado y qué está planeado.

Criterios de aceptación:

- CI en verde. Un commit de prueba con una llave falsa es bloqueado por gitleaks.
- La URL de Netlify muestra el layout, y cambiar el idioma traduce toda la interfaz al instante.

## Fase 1 — Cuentas con Google, despacho, equipo y configuración · `v0.2.0`

**Objetivo:** cualquier persona con cuenta de Google crea su cuenta y su despacho sola, sin que nadie toque la base de datos.

Alcance:

- Supabase Auth con proveedor **Google**. Página `/ingresar` con "Continuar con Google". Rutas protegidas con middleware (`@supabase/ssr`). Cierre de sesión.
- Paso único de configuración en Google Cloud y Supabase, documentado en `docs/configuracion-inicial.md` con capturas y sin valores reales.
- Tablas: `perfiles` (incluye `idioma`), `despachos`, `miembros_despacho` (rol `abogado` o `asistente`, `es_admin`, permisos por módulo, activo), `invitaciones`. El rol `cliente` queda previsto en el enum aunque no se use todavía.
- Trigger que crea el perfil al registrarse. **Asistente de bienvenida** en la app → RPC `crear_despacho()`, que crea el despacho, deja al usuario como abogado administrador y siembra las plantillas de ejemplo en el idioma elegido.
- **Configuración** con secciones:
  - _Preferencias_: idioma (español/inglés), formato de hora y tema claro (el oscuro, más adelante).
  - _Perfil_: nombre, carné del Colegio de Abogados y si también ejerce como notario.
  - _Despacho_: nombre, cédula jurídica, dirección, teléfono y logo.
  - _Equipo_ (solo el administrador): invitar asistentes por correo, permisos por módulo, desactivar acceso.
  - _Integraciones_: lugar reservado para Google Calendar (fase 4).
- Helpers SQL `es_miembro(despacho_id)` y `es_admin(despacho_id)` usados en todas las políticas RLS.
- Workflow de GitHub Actions que aplica las migraciones a producción al hacer merge a `main`.

Criterios:

- Una cuenta de Google nueva puede registrarse, crear su despacho y usar la app sin ningún paso manual en la base de datos.
- Un usuario del despacho A no puede leer ni escribir nada del despacho B (probado con tests de RLS).
- Un asistente invitado entra con Google y queda unido al despacho correcto. Si se le quita un permiso, ya no ve ese módulo.

## Fase 2 — Clientes y procesos personalizables · `v0.3.0`

Alcance — **Clientes:**

- CRUD de personas físicas y jurídicas: identificación (cédula física, jurídica, DIMEX o pasaporte, con validación de formato), contacto, dirección por provincia/cantón/distrito y notas.
- Búsqueda y filtros. Importación desde CSV con vista previa.
- **Control de conflictos:** al crear un cliente o una contraparte, se advierte si ya existe con ese nombre o identificación, sin importar tildes ni mayúsculas.
- Contrapartes reutilizables (personas e instituciones como el MEP o una municipalidad).

Alcance — **Procesos personalizables** (el corazón del producto):

- Áreas de práctica configurables por despacho.
- Editor de plantillas: etapas ordenables, tareas, plazo en días hábiles o naturales, honorarios sugeridos y campos personalizados (texto, número, fecha, lista).
- Versionado: editar una plantilla crea una versión nueva y los expedientes existentes conservan la suya. Opción de duplicar.
- Plantillas de ejemplo (ver `referencia/seed.ts`): reclamo laboral de docente MEP, recurso de amparo, contencioso-administrativo, compraventa de inmueble y poder especial.

Criterios: una persona sin conocimientos técnicos crea una plantilla de 5 etapas en menos de 3 minutos.

## Fase 3 — Expedientes, agenda y plazos · `v0.4.0`

Alcance:

- Crear un expediente desde una plantilla, con número interno automático configurable, número judicial opcional, oficina, contraparte, responsable y estado (activo, suspendido, cerrado, archivado).
- Vista **legajo foliado** con etapas, tareas y vencimientos. Bitácora de actuaciones. Notas internas, que nunca serán visibles para el futuro portal del cliente.
- Agenda propia con vistas de mes, semana y lista. Tipos de evento: audiencia, vencimiento, cita y firma.
- Librería de plazos (ver `referencia/plazos.ts`): feriados de Costa Rica, días inhábiles configurables (vacaciones colectivas del Poder Judicial) y calculadora de plazos independiente. Completar una etapa crea el vencimiento de la siguiente.
- Recordatorios por correo antes de cada vencimiento.

Criterios: pruebas unitarias cubren Semana Santa, fines de semana, cambio de año y días inhábiles extra.

## Fase 4 — Sincronización con Google Calendar · `v0.5.0`

Alcance:

- Desde Configuración → Integraciones: "Conectar Google Calendar". El permiso `calendar.events` se pide en ese momento, aparte del login.
- Calendario dedicado "JuriData" o uno existente, a elección del usuario. Sincronización en ambos sentidos (`syncToken` y notificaciones push, o un sondeo periódico como alternativa).
- Tokens cifrados en el servidor. Botón para desconectar que revoca el acceso.

Riesgo a documentar: `calendar.events` es un permiso sensible. Mientras la app esté en "modo de prueba" en Google, solo funciona para hasta 100 usuarios agregados manualmente. Para el despacho piloto eso alcanza, sin costo. Salir del modo de prueba exige verificar la app (política de privacidad, dominio verificado y revisión de Google); se pospone hasta tener clientes.

## Fase 5 — Honorarios, pagos y reportes para Hacienda · `v0.6.0`

Alcance:

- Cargos (honorarios gravados con IVA del 13 % configurable, y gastos reembolsables) y pagos (SINPE Móvil, transferencia, efectivo, tarjeta) con abonos parciales.
- Estado de cuenta por cliente y por expediente, en PDF con la identidad del despacho y en el idioma del cliente.
- Acuerdos de honorarios: monto fijo, por etapa o cuota litis. Calculadora de honorarios y timbres con tablas configurables (sin montos de aranceles fijos en el código).
- **Reportes de apoyo para Hacienda:** resumen mensual de IVA (base para el formulario 150), gastos del despacho con IVA soportado y resumen anual para el impuesto sobre la renta. Exportación a CSV y Excel, con la advertencia "Reporte de apoyo. Verificá con tu contador antes de declarar". Las declaraciones se presentan en la Oficina Virtual (OVi) de TRIBU-CR, que no tiene API pública.
- Por defecto, los asistentes no ven los reportes financieros.

Criterios: los montos se guardan como `numeric(14,2)`.

## Fase 6 — Protocolo notarial, escritorio y lanzamiento · `v1.0.0`

Alcance:

- Protocolo: escrituras con número, tomo, folio, acto, otorgantes, cuantía, honorarios, timbres y estado. Validación de consecutivo sin saltos. Generación del **índice notarial quincenal** y recordatorio del plazo (cinco días hábiles después del 15 y del último día de cada mes; verificar el formato electrónico vigente). Recordatorios de requisitos del notario. Este módulo se muestra solo si el perfil indica que la persona ejerce como notario.
- Escritorio: vencimientos de hoy y de la semana, audiencias próximas, tareas atrasadas, saldos por cobrar y expedientes por etapa.
- Lanzamiento (costo cero): proyecto Supabase de producción separado del de desarrollo, workflow que evita la pausa por inactividad, exportación periódica de respaldos (sin subirlos al repo), política de privacidad y términos en ambos idiomas, monitoreo de errores con plan gratuito, README final con capturas y guía de uso. El despacho piloto usa la app con datos reales durante dos semanas.

---

## Después de 1.0 (opcional, una spec por mejora)

- **Dominio propio y verificación de Google**, cuando haya presupuesto o clientes.
- **Demo pública** (decisión pendiente de Óscar).

- **Portal del cliente:** el cliente entra con Google o con un enlace mágico y ve el estado de sus expedientes (sin notas internas), sus documentos compartidos y su estado de cuenta. El rol `cliente` ya queda previsto desde la fase 1.
- **Documentos y escritos:** archivos por expediente en Supabase Storage y generación de escritos desde plantillas DOCX con variables (poderes, contratos, recursos de amparo).
- **Factura electrónica 4.4:** emitir facturas de honorarios, primero en el ambiente de pruebas de Hacienda, por medio de un proveedor autorizado o de una implementación propia.
- **Asistente con IA:** resumir la bitácora de un expediente, redactar borradores y extraer plazos de una resolución, siempre con revisión humana.
- **Seguridad avanzada:** bitácora de auditoría inmutable, 2FA y exportación completa de datos.
