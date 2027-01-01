# 0004. Consulta de nombre por cédula con la API pública de Hacienda

- **Estado:** aceptada
- **Fecha:** 2026-12-30
- **Fase:** 2

## Contexto

Al registrar un cliente, el despacho quiere digitar la cédula y que el nombre completo aparezca solo, sin errores de transcripción. El Tribunal Supremo de Elecciones (TSE) tiene el padrón civil, pero no ofrece una API pública ni gratuita: sus servicios para terceros requieren convenio y tienen costo, y una cuenta de abogado o notario en el Registro no da acceso programático. El proyecto no puede generar gastos.

## Decisión

- Se usa la API pública del Ministerio de Hacienda (`https://api.hacienda.go.cr/fe/ae?identificacion=N`), que devuelve el nombre y el tipo de identificación de cualquier contribuyente inscrito. Es gratuita y no requiere credenciales.
- La consulta pasa por una ruta del servidor (`/api/identidad`) que exige sesión, valida el número y nunca lo registra en logs. El navegador no habla directamente con Hacienda.
- La respuesta se guarda en caché un día (`next.revalidate`) para no repetir consultas.
- El código usa una interfaz `ProveedorIdentidad`: si en el futuro hay un proveedor mejor (por ejemplo, un convenio con el TSE), se agrega sin tocar el formulario.
- El nombre que llega se puede editar: la consulta ayuda, no reemplaza la revisión.

## Consecuencias

- Solo se encuentran personas inscritas ante Hacienda. Muchas personas asalariadas no lo están; en ese caso el formulario avisa y el nombre se digita a mano.
- Si Hacienda cambia o retira la API, la consulta deja de funcionar pero el registro manual sigue disponible.
- Hacienda publica la API para facturación electrónica; se usa con prudencia (una consulta por cédula completa, con caché) y se revisa su vigencia en cada fase.

## Alternativas consideradas

- **Servicio del TSE:** descartado por costo y por requerir convenio.
- **Bases de datos de terceros (padrones descargados, servicios comerciales):** descartadas por costo, por dudas sobre la licitud del tratamiento de datos y por la Ley 8968.
