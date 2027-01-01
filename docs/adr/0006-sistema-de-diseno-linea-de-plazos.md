# 0006. Sistema de diseño "línea de plazos"

- **Estado:** aceptada
- **Fecha:** 2026-12-31
- **Fase:** 0

## Contexto

El primer diseño ("editorial sobrio": papel crema, serifas y reglas finas) se veía anticuado y poco profesional para una herramienta de trabajo diaria. Se compararon siete maquetas en dos rondas y se eligió "línea de plazos".

## Decisión

- Superficies claras en capas: fondo gris azulado, barra lateral con iconos y un panel principal blanco.
- Una sola familia tipográfica, **Onest** (SIL OFL), autoalojada con `@fontsource-variable/onest`.
- Un azul de acento para selección, enlaces y "hoy"; un color fijo por área del derecho; rojo solo para lo vencido.
- Iconos de **Phosphor** (`@phosphor-icons/react`, MIT), de un solo color.
- El elemento propio de JuriData es `LineaDePlazos`: cada plazo es una barra sobre los días hábiles. En pantallas angostas se vuelve una lista con las fechas escritas.

Los tokens siguen en `@theme`, en `src/app/globals.css`, y `tests/contraste.test.ts` verifica el contraste AA.

## Alternativas consideradas

- **Estudio nocturno:** interfaz oscura de tres columnas. Buena para resolver pendientes en serie, pero exigía también una versión clara.
- **Mosaico:** tarjetas amplias. Más visual, pero muestra menos datos por pantalla.

## Consecuencias

- `LineaDePlazos` solo dibuja. El cálculo de días hábiles y feriados llega con los plazos reales; hasta entonces se ve en `/diseno` con datos ficticios.
- Con muchos plazos habrá que agrupar o filtrar.
