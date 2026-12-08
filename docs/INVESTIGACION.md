# Investigación de productos similares (noviembre 2026)

Resumen de lo que ofrecen otras herramientas y qué tomamos para JuriData. Sirve para justificar las fases del roadmap. Verificá precios y funciones antes de citarlos: cambian seguido.

## Comerciales internacionales

**Clio, MyCase, PracticePanther, Smokeball, Rocket Matter, CosmoLex, Filevine.** Son los líderes para despachos pequeños y medianos, con precios de entrada entre unos 39 y 59 USD por usuario al mes. Todos cubren gestión de casos, facturación, portal del cliente y firma electrónica.

- Clio: el más completo y con más integraciones (250+).
- MyCase: fuerte en captación de clientes (intake) y portal del cliente.
- PracticePanther: fuerte en automatización de flujos de trabajo.
- Smokeball: fuerte en automatización de documentos.
- Diferenciadores técnicos frecuentes en las comparativas: cuentas de fideicomiso (trust accounting), automatización de documentos, calendarios basados en reglas procesales, control de conflictos y portal del cliente.

**Lo que tomamos:** control de conflictos y flujos personalizables (fase 2), plazos calculados por reglas (fase 3), acuerdos de honorarios variados (fase 5), y automatización de documentos y portal del cliente (después de 1.0).

## Latinoamérica

**Lemontech (Chile).** Se presenta como la legaltech número 1 de la región: más de 1.300 clientes en 15 países. Productos:

- TimeBilling: facturación por horas.
- CaseTracking: seguimiento de juicios con monitoreo automático de los portales judiciales.
- LemonSuite y LemonFlow: gestión de despachos y departamentos legales.

Sus clientes priorizan la seguridad y las certificaciones incluso por encima de las funciones avanzadas.

**Lo que tomamos:** la seguridad como argumento de venta (fase 0 en adelante, y seguridad avanzada después de 1.0). El seguimiento automático de expedientes judiciales queda como idea futura: en Costa Rica habría que estudiar si el Poder Judicial ofrece algún medio oficial, sin hacer scraping no autorizado.

## Costa Rica

- **Master Lex**: más de 30 años en tecnología jurídica y notarial en Centroamérica, con cobro con tarjeta para abogados y notarios. Ahora integrada a Tirant lo Blanch, que lanzó SOFIA 3.0, una IA jurídica.
- **GlobaLex**: lanzó _Lexi_, asistente con IA especializado en legislación, jurisprudencia, cálculos y modelos de documentos.
- **Hallazgo:** el mercado local se mueve hacia la consulta jurídica con IA, pero no aparece un producto moderno, en español costarricense, centrado en la **gestión diaria** del despacho que combine litigio, notariado, plazos hábiles locales y la realidad de Hacienda. Ese es el espacio de JuriData.

## Open source (referencias de código y diseño)

- **Kosmos** (AGPL-3.0): gestión de despachos pequeños. Tiene cobro por hora y tarifa fija, facturas por correo con enlace de pago, OCR, líneas de tiempo de hechos, testigos y chat con IA por expediente (compatible con Claude). Es buena referencia funcional. **No copiar código**: la licencia AGPL obligaría a liberar JuriData bajo la misma licencia.
- **Docassemble**: sistema abierto de entrevistas guiadas y ensamblaje de documentos (Python/YAML), que genera PDF, RTF o DOCX. Es referencia conceptual para el módulo de documentos posterior a 1.0 (cuestionario → escrito listo).
- **DocuSeal**: firma electrónica open source con plantillas y auditoría. Candidata para después de 1.0.
- **CRLibre/API_Hacienda**: API abierta de factura electrónica para Costa Rica (creación de clave, generación y firma de XML, envío y consulta). Es referencia para la factura electrónica posterior a 1.0, pero hay que verificar que esté al día con la versión 4.4.
- También existen paquetes recientes para la 4.4 que validan contra los XSD oficiales y prueban contra el sandbox de Hacienda (por ejemplo, en PHP/Laravel). Sirven para entender el flujo.

## Contexto regulatorio clave (verificar en cada spec)

- **TRIBU-CR** funciona desde el 6 de octubre de 2025, reemplazó a ATV y TRAVI, y centraliza declaraciones y pagos en la Oficina Virtual (OVi). Cruza automáticamente los comprobantes electrónicos con lo declarado. La declaración mensual de IVA pasó del D-104 al **formulario 150**.
- **Factura electrónica 4.4**: obligatoria desde el 1 de septiembre de 2025.
- **Índices notariales**: se presentan quincenalmente al Archivo Notarial, dentro de los cinco días hábiles siguientes al 15 y al último día de cada mes. La Ley 10798 reformó el artículo 27 del Código Notarial para la presentación electrónica.
- **Ley 8968** de protección de datos personales (PRODHAB): consentimiento, finalidad y seguridad de los datos de los clientes.

## Fuentes

- Comparativas de software legal 2026: dupple.com, b2bsalestools-com.pages.dev, toolradar.com, expertinsights.com
- Lemontech: info.buk.cl (brochure), descubre.vc
- Costa Rica: revistasumma.com, observador.cr, larepublica.net
- Kosmos: freedom251.com/apps/kosmos (con datos de su GitHub)
- Docassemble: docassemble.org
- CRLibre: github.com/CRLibre/API_Hacienda
- TRIBU-CR y factura 4.4: siemprealdia.co, elfinancierocr.com, delfino.cr
- Índices notariales: archivonacional.go.cr (Reglamento para la Presentación de Índices), Ley 10798
