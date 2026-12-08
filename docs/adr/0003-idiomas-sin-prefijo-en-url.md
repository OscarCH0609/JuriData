# 0003. Idiomas con next-intl, sin prefijo en la URL

- **Estado:** aceptada
- **Fecha:** 2026-12-08
- **Fase:** 0

## Contexto

La app funciona completa en español e inglés, y cada persona elige su idioma. JuriData es una herramienta de trabajo detrás de un inicio de sesión, no un sitio de contenido: no necesita que Google indexe cada página en dos idiomas.

## Decisión

- Se usa **`next-intl` sin rutas por idioma**: las URL son las mismas en los dos idiomas (`/clientes`, nunca `/es/clientes` ni `/en/clients`).
- El idioma de cada request se resuelve en el servidor con esta prioridad: preferencia del perfil (desde la fase 1) → cookie `NEXT_LOCALE` → encabezado `Accept-Language` del navegador → español.
- Al cambiar de idioma, un _server action_ valida el valor con Zod y guarda la cookie. Next.js vuelve a renderizar la ruta actual sin recargar la página.
- Las rutas se nombran en español, como el dominio del negocio.
- Todos los textos de la interfaz viven en `messages/es.json` y `messages/en.json`. Un test falla si a un idioma le falta una clave, y la regla de ESLint `react/jsx-no-literals` impide escribir texto directamente en JSX.

## Alternativas consideradas

- **Prefijo de idioma en la URL (`/es/…`, `/en/…`):** es lo mejor para SEO, pero JuriData no lo necesita. Además complica los enlaces compartidos: un enlace a `/es/expedientes/42` abriría en español aunque quien lo recibe use inglés.
- **Solo traducir en el navegador:** el primer render saldría en el idioma equivocado y se vería un parpadeo.

## Consecuencias

- Las páginas dependen de la cookie, así que se renderizan en el servidor en cada request en vez de generarse estáticas. Para una app con sesión esto ya sería así de todos modos.
- Una URL compartida se abre en el idioma de quien la recibe.
