# Evaluación de impacto en protección de datos (borrador)

Documento de trabajo, no asesoramiento jurídico. Versión 0.38, 2026-12-14. Responsable: Juan A. Esteban Ruiz, a título personal, España.

## 1. ¿Hace falta?
Indicadores de la lista de la AEPD que pueden concurrir: elaboración de perfiles y evaluación de preferencias personales (orden del mazo); combinación de datos de varias fuentes (Bluesky, ATlas, verificadores); identificadores únicos persistentes (DID); posible revelación de aspectos íntimos por aficiones; riesgo de acceso de menores. No concurren, según lo conocido: gran escala (NO VERIFICADO), decisiones automatizadas con efectos jurídicos. Decisión provisional: se documenta esta evaluación por prudencia.

## 2. Descripción del tratamiento
Mutual muestra, entre personas conectadas en AT Protocol, tarjetas con datos públicos de Bluesky y aficiones elegidas, y avisa solo si el interés es mutuo. No ofrece chat ni organiza encuentros. Datos y plazos: ver registro de actividades.

## 3. Necesidad y proporcionalidad
- Minimización: perfil sin texto libre, sin fotos propias, sin género ni orientación, sin ubicación precisa. La ciudad de ATlas es opcional y se guarda solo la clave y el nombre.
- Limitación temporal: borrado mensual si no se confirma.
- Nadie conoce lo que otra persona ha marcado hasta que hay reciprocidad.
- El orden del mazo no oculta a nadie ni decide coincidencias.

## 4. Riesgos y medidas
| Riesgo | Medida actual | Riesgo residual |
|---|---|---|
| Inferencia de aspectos íntimos por aficiones o por marcar a alguien | Aficiones de lista cerrada; aviso de confirmación en «Naturismo»; no se deducen categorías | Medio |
| Exposición de relaciones entre personas | Huellas HMAC; reciprocidad antes de revelar | Medio-bajo |
| Acceso de menores | Declaración de mayoría de edad, motivo de denuncia «posible menor», suspensión | Medio |
| Contacto no deseado tras una coincidencia | Bloquear y denunciar; consejos de seguridad | Medio |
| Mal uso de denuncias (falsas, datos de terceros) | Texto limitado y con aviso; acceso solo de quien modera; 90 días | Medio-bajo |
| Brecha de la base de datos | Mínimos datos, borrado mensual, secretos fuera del repositorio, cabeceras de seguridad, límite de uso | Medio-bajo |
| Dependencia de terceros (Cloudflare, Bluesky, ATlas) | Fallo elegante si ATlas no responde; sin datos de terceros sin opt-in | Medio-bajo |

## 5. Conclusión provisional
Con las medidas indicadas el riesgo residual se considera aceptable para un servicio pequeño y gratuito. Condiciones: revisión de los textos legales, verificación de copias de seguridad, y reevaluar si crece la escala o se añaden funciones (grupos, mensajería).

## 6. Pendiente
Revisión profesional de las bases jurídicas, de la suficiencia de las medidas sobre menores y de las transferencias internacionales.
