# 0005. Trabajo programado con GitHub Actions y documentos sin librerías

- **Estado:** aceptada
- **Fecha:** 2026-12-30
- **Fases:** 3 a 6

## Contexto

Varias funciones necesitan correr sin que nadie abra la app: recordatorios por correo, traer cambios de Google Calendar y evitar que el proyecto gratuito de Supabase se pause tras 7 días sin actividad. Además, el estado de cuenta y los reportes tienen que salir como documentos. Todo con presupuesto cero y sin dependencias pesadas.

## Decisión

- **Tareas programadas como workflows de GitHub Actions** (minutos ilimitados en repositorios públicos) que llaman endpoints protegidos de la app con `Authorization: Bearer CRON_SECRET`. El secreto se compara en tiempo constante. Si faltan los secretos, el workflow termina sin hacer nada.
  - `recordatorios.yml`: diario, 6:00 a. m. de Costa Rica.
  - `sincronizar-google.yml`: cada 15 minutos.
  - `mantener-activo.yml`: cada 3 días, llama a la función `latido()`, que no lee ninguna tabla.
- **Google Calendar por sondeo con `syncToken`** en lugar de notificaciones push: las notificaciones exigen un dominio verificado, y el subdominio gratuito de Netlify no lo permite.
- **Correo con la API REST de Resend** (plan gratuito) usando `fetch`, sin SDK. Sin llave, los recordatorios quedan solo dentro de la app.
- **Estado de cuenta imprimible** (`/imprimir/estado-cuenta/[id]`) con estilos de impresión: el navegador lo imprime o lo guarda como PDF. Sale en el idioma del cliente.
- **Reportes en CSV** con BOM UTF-8 y punto y coma, que Excel en español abre directo, y protección contra inyección de fórmulas.

## Consecuencias

- Los cambios hechos en Google tardan hasta 15 minutos en llegar (o se traen al instante con "Sincronizar ahora").
- GitHub puede retrasar los workflows programados en horas de alta demanda; para recordatorios diarios y sondeo no es crítico.
- No hay un PDF generado en el servidor. Si más adelante hace falta enviarlo por correo, se evaluará una librería en la spec de esa mejora.

## Alternativas consideradas

- **Netlify Scheduled Functions o Supabase pg_cron:** viables, pero reparten la lógica en más lugares y tienen límites propios en el plan gratuito.
- **Librerías de PDF (pdf-lib, react-pdf):** agregan peso y obligan a incrustar fuentes para mostrar el símbolo ₡.
