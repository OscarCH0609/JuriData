# 0002. Stack: Next.js, Supabase y Netlify con presupuesto cero

- **Estado:** aceptada
- **Fecha:** 2026-12-08
- **Fase:** 0

## Contexto

JuriData es una aplicación web multi-despacho (multi-tenant) que maneja datos protegidos por el secreto profesional. Hay tres restricciones:

1. **Presupuesto cero** hasta tener clientes.
2. **Una sola persona** desarrolla el proyecto, así que el stack debe minimizar la infraestructura que hay que mantener.
3. **El aislamiento entre despachos** debe garantizarse en la base de datos, no solo en el código de la aplicación.

## Decisión

| Capa                  | Elección                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Framework             | **Next.js 16** (App Router) + React 19 + TypeScript estricto                              |
| Estilos               | Tailwind CSS v4 con tokens propios                                                        |
| Datos y autenticación | **Supabase** (Postgres + Row Level Security + Auth con Google + Storage), desde la fase 1 |
| Hosting               | **Netlify**, plan gratuito, con deploy previews por PR                                    |
| CI                    | GitHub Actions (gratis e ilimitado en repos públicos)                                     |

**Sobre la versión de Next.js:** el plan original decía Next.js 15. Al empezar la fase 0 (diciembre de 2026) la versión estable vigente es la 16.5, y la 15 recibe parches por menos tiempo. Se eligió la 16 para no empezar el proyecto con una versión que habría que migrar pronto.

**Sobre Netlify:** el plan gratuito da 300 créditos al mes; cada deploy de producción cuesta 15 y los deploy previews no consumen créditos. Con un merge a `main` por fase, el consumo es bajo. Si se agotan los créditos, el sitio se detiene hasta el mes siguiente: es aceptable mientras no haya usuarios reales.

## Alternativas consideradas

- **Vercel:** es el hosting de referencia para Next.js, pero el plan gratuito (Hobby) prohíbe el uso comercial, y JuriData es un SaaS.
- **Backend propio (Express o NestJS) + Postgres administrado:** más control, pero mucha más infraestructura, y la autenticación y el RLS habría que construirlos a mano.
- **Firebase:** la base de datos de documentos complica los reportes contables y no tiene un equivalente a RLS en SQL.

## Consecuencias

- La seguridad entre despachos descansa en políticas RLS de Postgres, que deben probarse en cada fase.
- El proyecto depende de los planes gratuitos de Netlify y Supabase; sus límites se documentan en cada spec.
- Un proyecto de Supabase gratuito se pausa tras 7 días sin actividad: en la fase 1 se agrega un workflow que lo evita.
