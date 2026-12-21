# Evaluación de impacto en protección de datos (borrador)

Documento de trabajo, no asesoramiento jurídico. Versión 0.79, 21 de diciembre de 2026. Responsable: Kripties Fundación (carril del Siroco, 8, local anexo 8A, 29631 Benalmádena, Málaga), fundación inscrita en el Registro de Fundaciones de competencia estatal (BOE de 20 de junio de 2025).

## 1. ¿Hace falta?
Pueden concurrir varios criterios de la lista de la AEPD: evaluación de preferencias personales (orden del mazo), combinación de fuentes (Bluesky, ATlas, verificadores), identificadores persistentes (DID), posible revelación de aspectos íntimos (aficiones, pertenencia a clubes) y riesgo de acceso de menores. No consta gran escala (NO VERIFICADO) ni decisiones automatizadas con efectos jurídicos. Se mantiene esta evaluación por prudencia.

## 2. Descripción
Mutual muestra, entre personas conectadas en AT Protocol, tarjetas con datos públicos de Bluesky y aficiones elegidas, y avisa si el interés es mutuo. Desde la 0.54 permite, de forma opcional y en el navegador, usar los mensajes de Bluesky; desde la 0.56, compartir el estado; desde la 0.58, clubes privados con chat de grupo de Bluesky; desde la 0.78, aplicación para iPhone con avisos mediante el servicio de notificaciones de Apple; desde la 0.79, denuncia y bloqueo de cualquier persona desde chats y listas de miembros, con envío opcional a la moderación de Bluesky, rechazo automático de términos ofensivos al escribir, motivo visible al suspender y huella de cuentas suspendidas durante 365 días. Datos y plazos: ver el registro de actividades.

## 3. Necesidad y proporcionalidad
- Minimización: sin texto libre en el perfil, sin fotos propias, sin género ni orientación, sin ubicación precisa. En clubes, texto libre solo en el nombre (≤ 50), el mensaje fijado (≤ 500) y las propuestas (≤ 80).
- Limitación temporal: borrado mensual; estado de un día; propuestas de club hasta el día 1; solicitudes 30 días; enlaces 14 días.
- Reciprocidad antes de revelar intereses.
- Mensajes, chats de grupo y publicaciones no pasan por los servidores de Mutual.

## 4. Riesgos y medidas
| Riesgo | Medida | Riesgo residual |
|---|---|---|
| Inferencia de aspectos íntimos por aficiones | Lista cerrada; aviso en «Naturismo» | Medio |
| Revelación de datos especialmente protegidos por pertenecer a un club | Prohibición en las condiciones de clubes cuyo nombre o propuestas los revelen; clubes privados sin listado; denuncia de clubes; suspensión por el responsable | Medio |
| Exposición de la pertenencia a un club ante los demás miembros y ante quien tenga un enlace | Aviso previo; el enlace muestra solo nombre, afición, modalidad, ciudad, mascota e invitante; caduca a los 14 días | Medio-bajo |
| Mensajes de grupo sin cifrado de extremo a extremo | Aviso claro; Mutual no los lee ni guarda; moderación de Bluesky | Medio |
| Personas ajenas a Mutual en el chat de un club | Sin enlace público del chat; comprobación desde el navegador de quien modera y expulsión | Medio-bajo |
| Permiso amplio sobre la cuenta al conectar mensajes | Voluntario, solo en el navegador, desconexión inmediata | Medio |
| Exposición de relaciones | Huellas HMAC; reciprocidad | Medio-bajo |
| Cuenta suspendida que vuelve a registrarse | Huella HMAC del DID y motivo durante 365 días; interés legítimo; se borra sola | Medio-bajo |
| Suspensión sin explicación o error de moderación | Decide siempre una persona; motivo y fecha visibles en la aplicación; reclamación durante seis meses | Medio-bajo |
| Identificador de aviso del iPhone | Solo token, entorno e idioma; sin nombres en los avisos; se borra al desactivar o borrar el perfil | Bajo |
| Acceso de menores | Declaración de edad, motivo de denuncia «posible menor», suspensión | Medio |
| Contacto no deseado | Bloquear, denunciar, expulsar de clubes | Medio |
| Brecha de la base de datos | Datos mínimos, borrado mensual, secretos fuera del código, límites de uso | Medio-bajo |

## 5. Conclusión provisional
El riesgo residual se considera aceptable para un servicio pequeño y gratuito, condicionado a que el patronato de la fundación apruebe asumir el servicio, a la revisión profesional de los textos y a reevaluar si crece la escala.

## 6. Pendiente
Revisión profesional de bases jurídicas, de las medidas sobre menores, de la aplicación del RGPD a la información que muestra un enlace de invitación, y de las transferencias internacionales.
