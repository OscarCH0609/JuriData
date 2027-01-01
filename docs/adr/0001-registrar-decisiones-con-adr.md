# 0001. Registrar las decisiones de arquitectura con ADR

- **Estado:** aceptada
- **Fecha:** 2026-12-08
- **Fase:** 0

## Contexto

JuriData se construye por fases, a lo largo de meses, y el repositorio es público como portafolio. Las razones detrás de las decisiones técnicas (por qué Supabase, por qué no hay prefijo de idioma en la URL…) se pierden si solo viven en conversaciones o en mensajes de commit.

## Decisión

Cada decisión técnica importante se registra como un _Architecture Decision Record_ (ADR) en `docs/adr/NNNN-titulo.md`, con este formato: estado, fecha, contexto, decisión, alternativas consideradas y consecuencias.

Un ADR aceptado no se reescribe. Si la decisión cambia, se crea un ADR nuevo que la reemplaza, y el anterior se marca como "reemplazada por NNNN".

## Alternativas consideradas

- **Solo en las specs de cada fase.** Las specs describen alcance, no decisiones duraderas; una decisión de la fase 0 quedaría enterrada.
- **Una wiki de GitHub.** Queda fuera del control de versiones y de los PR.

## Consecuencias

- Hay un lugar único y versionado para entender el porqué del código.
- Cuesta unos minutos por decisión. Se reserva para decisiones con impacto en arquitectura, seguridad, costos o datos.
