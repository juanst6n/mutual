# Registro de actividades de tratamiento (borrador)

Documento de trabajo, no asesoramiento jurídico. Responsable: Juan A. Esteban Ruiz, a título personal, España. Última revisión: 2026-12-14 (versión 0.38). Debe revisarse en cada versión que cambie datos o finalidades.

| Tratamiento | Finalidad | Base propuesta | Datos | Destinatarios | Plazo | Medidas |
|---|---|---|---|---|---|---|
| Sesión | Identificar a la persona usuaria | Contrato (6.1.b) | DID, hash del token de sesión | Cloudflare (alojamiento) | 7 días | Cookie HttpOnly, Secure, SameSite; solo se guarda el hash |
| Perfil mensual | Mostrar personas compatibles | Consentimiento (6.1.a), según la política vigente | Modo, aficiones, idiomas, país, países preferidos, fechas de consentimiento y vencimiento | Cloudflare | Hasta el día 1 del mes siguiente si no se confirma | Borrado automático, borrado a petición |
| Marcas y coincidencias | Avisar si el interés es mutuo | 6.1.a | Huellas HMAC de la pareja, coincidencias, crush, actividades | Cloudflare | Hasta el día 1 de cada mes | Seudonimización con clave secreta |
| Toques | Avisar a una persona con la que ya hay mutual | 6.1.a | DID de quien da y de quien recibe, fecha y hora, si se ha visto; solo el último de cada pareja, sin contenido | Cloudflare | Siete días, o antes al deshacer el mutual, bloquear, borrar la cuenta o llegar el día 1 | Solo entre personas con mutual, un toque al día por persona y límite diario |
| Estado de ánimo | Mostrar a las personas con las que ya hay mutual un estado elegido de una lista cerrada | 6.1.a | Uno de doce valores predefinidos y la fecha en que se eligió; sin texto libre | Cloudflare | Siete días, o antes al quitarlo, borrar la cuenta o llegar el día 1 | Solo entre personas con mutual. La mascota animada se muestra solo al propio usuario y se activa o no en el navegador (almacenamiento local) |
| Mensajes directos (opcional) | Leer y enviar mensajes con un mutual desde una ventana de Mutual | 6.1.a | Ninguno en Mutual: la sesión y los mensajes quedan solo en el navegador de la persona y en el servicio de mensajes de su proveedor de AT Protocol | Ninguno (Mutual no los recibe ni retransmite) | Hasta que la persona desconecta o borra los datos del navegador | Conexión voluntaria con permiso amplio (chat y cambios en la cuenta), solo entre mutuals que aceptan mensajes; se desconecta desde la misma ventana |
| Sugerencias y errores | Recibir comentarios | 6.1.a | Nada en Mutual: se escribe a @mutual.eurosky.social desde mu o Bluesky | Eurosky, Bluesky | Según esas plataformas | No pasa por los servidores de Mutual |
| Bloqueos | Seguridad elegida por la persona | 6.1.f | Huellas HMAC | Cloudflare | Mientras exista el perfil | Borrado con el perfil |
| Ciudad de ATlas (opcional) | Ordenar el mazo por cercanía | 6.1.a | Clave de ciudad, nombre, región | ATlas (lectura), Cloudflare | Con el perfil; se revalida al renovar | Activación expresa, retirada inmediata |
| Avisos push (opcional) | Avisar sin nombres; el recordatorio de renovación (día 25 y último día) es informativo | 6.1.a | Dirección técnica de la suscripción, preferencia, hora del último recordatorio de renovación enviado | Servicio push del navegador | Hasta desactivarlos o borrar el perfil | Aviso sin nombres de personas |
| Denuncias | Moderación y prevención de abusos | Interés legítimo (6.1.f) | DID denunciado, motivo, texto libre (máx. 500), resultado, DID denunciante hasta el día 1 o hasta borrar el perfil | Solo quien modera | 90 días | Acceso restringido, sin revelar al denunciante |
| Alertas | Informar dentro de la app | 6.1.b | DID, tipo, referencia | Cloudflare | 30 días | Borrado automático |
| Límites de uso | Seguridad y cuota | 6.1.f | Clave de límite con identificador, contador | Cloudflare | Caducidad corta | Borrado automático |
| Verificaciones | Mostrar insignias públicas | Por determinar | Registros públicos de verificadores | Cloudflare | Se renuevan a diario | Solo datos públicos |
| Propuestas de verificadores | Mantener la lista de verificadores con aprobación manual | Por determinar | DID y alias públicos de organizaciones de la lista «Trusted verifiers on mu» (no son datos de usuarios) | Cloudflare | Hasta que el administrador decide; se conservan las decididas | Solo datos públicos |

Pendiente de verificar: plazo real de copias de seguridad de D1 (Time Travel), contrato de encargo con Cloudflare en el plan gratuito, transferencias internacionales, base jurídica definitiva por finalidad.
