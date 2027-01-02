# 0006. Sistema de diseño "línea de plazos"

- **Estado:** aceptada
- **Fecha:** 2026-12-31
- **Fase:** 0

## Contexto

El primer diseño ("editorial sobrio": papel crema, serifas y reglas finas) se veía anticuado y poco profesional para una herramienta de trabajo diaria. Se compararon siete maquetas en dos rondas y se eligió "línea de plazos".

## Decisión

- Superficies claras en capas: fondo gris azulado, barra lateral con iconos y un panel principal blanco.
- Una sola familia tipográfica, **Onest** (SIL OFL), autoalojada con `@fontsource-variable/onest`.
- Un azul de acento para selección, enlaces y "hoy"; un color por área de práctica, asignado por su orden en el despacho (las áreas son editables); rojo solo para lo vencido.
- Iconos de **Phosphor** (`@phosphor-icons/react`, MIT), de un solo color.
- El elemento propio de JuriData es `LineaDePlazos`: cada plazo es una barra sobre los días hábiles. En pantallas angostas se vuelve una lista con las fechas escritas.
- De **Bootstrap 5** solo se usa la base de su botón (`.btn`), para el botón de retroceso, con el ícono `arrow-left` de Bootstrap Icons. Se compila con Sass como módulo CSS (`EnlaceVolver.module.scss`): cargar Bootstrap completo chocaría con Tailwind, porque comparten nombres de clase y los dos reinician los estilos base.

Los tokens siguen en `@theme`, en `src/app/globals.css`, y `tests/contraste.test.ts` verifica el contraste AA.

## Alternativas consideradas

- **Estudio nocturno:** interfaz oscura de tres columnas. Buena para resolver pendientes en serie, pero exigía también una versión clara.
- **Mosaico:** tarjetas amplias. Más visual, pero muestra menos datos por pantalla.

## Consecuencias

- `LineaDePlazos` solo dibuja. `construir.ts` calcula los días visibles con los feriados de `src/lib/plazos.ts` y los días inhábiles del despacho.
- Un vencimiento en día inhábil se dibuja en el día hábil anterior, nunca después, para no aparentar días de más. La fecha escrita es siempre la real.
- El escritorio muestra hasta 12 filas, con un máximo de 5 vencidas, y avisa cuántas quedaron fuera.
