# Mutual

**Conoce a gente de tu entorno en AT Protocol por lo que os gusta hacer.** Mutual es una aplicación web progresiva, con gestos de deslizar, para cuentas de Bluesky, Eurosky y otras de AT Protocol. Ves a personas conectadas contigo en el grafo social, marcas a las que te gustaría conocer (en persona, en línea o de las dos formas) y solo cuando el interés es mutuo se revela algo.

Instancia en funcionamiento (beta): <https://mutual.allbut.art> · Interfaz y textos legales en **ocho idiomas** (alemán, catalán, español, euskera, francés, gallego, inglés, italiano; los textos legales que no están en español son traducciones de cortesía) · [Read in English](README.md)

> **Estado: beta.** Los textos legales que incluye la aplicación son borradores pendientes de revisión jurídica. Consulta [docs/legal-notes.md](docs/legal-notes.md).

## Premisas

- **Software libre.** Licencia [GNU AGPL v3 o posterior](LICENSE). Si ofreces una versión modificada como servicio, tus usuarios tienen derecho a su código fuente.
- **Gratuito.** Sin publicidad ni suscripciones. Está pensado para funcionar con los planes gratuitos de Cloudflare (Workers y D1).
- **No se venden datos.** No se comparte nada con terceros, salvo con la empresa que aloja el servicio. Sin analítica, sin rastreadores, sin huella digital del navegador.
- **Todo se borra el día 1 de cada mes** (poco después de las 00:00 hora de Madrid), salvo que la persona confirme expresamente que quiere seguir. Se borran los perfiles no confirmados y, para todo el mundo, los intereses y las coincidencias.
- **Minimización de datos.** No se guardan tokens de OAuth (la sesión se revoca en cuanto se conoce tu DID). Los intereses y los bloqueos se guardan como huellas con clave (HMAC), que son seudónimas y no anónimas; los textos lo dicen. Las tarjetas que descartas se quedan en tu dispositivo.
- **Sin chat.** Mutual no aloja conversaciones. Tras una coincidencia habláis en Bluesky o donde prefiráis.

## Características

- Mazo de tarjetas a partir de tus seguidos, tus seguidores y las personas a las que siguen. Cada tarjeta muestra el nombre, la foto y la biografía públicos de Bluesky, cómo quiere quedar la persona (en persona, en línea) y sus aficiones, con las que compartís resaltadas.
- 42 aficiones de una lista cerrada. El perfil de Mutual no tiene texto libre.
- Filtro «Solo mutuals», búsqueda de personas para marcarlas aunque no te sigan y una visibilidad ampliada opcional (se pregunta con una elección explícita, nunca premarcada) para conocer también a personas sin relación contigo.
- El interés mutuo revela la coincidencia. Aviso push opcional sin contenido, al momento (por defecto) o agrupado tres veces al día. Quien administra recibe además un aviso cuando llega una denuncia.
- Bloquear, denunciar y eliminar una coincidencia. Panel de moderación para las personas administradoras de `ADMIN_DIDS`.
- Insignia de verificación, leída de los registros públicos `app.bsky.graph.verification` de una lista de verificadores de confianza que la administración puede editar.
- Ventana de renovación mensual con avisos en la app, exportación de tus datos en JSON y botón para borrarlo todo.
- PWA instalable, ocho idiomas (de, ca, es, eu, fr, gl, en, it) con cambio inmediato e idioma del navegador por defecto, tema claro y oscuro. Pensada con la accesibilidad en mente, pero sin auditoría formal.

## Cómo funciona

| Parte | Dónde | Qué hace |
| --- | --- | --- |
| API | `apps/worker` | Cloudflare Worker con una base D1 (SQLite): sesiones, perfiles, intereses con huella, coincidencias, denuncias y tareas programadas |
| Cliente | `apps/web` | PWA con React 19 y Vite, con service worker |
| Reglas | `packages/core` | Funciones puras: hora de Madrid, aficiones, orden del mazo, lista de verificadores |
| Textos | `packages/i18n` | Cadenas en ocho idiomas y páginas legales |
| Esquema | `migrations` | Migraciones de D1 |
| Pruebas | `tests` | Pruebas unitarias (vitest) y una prueba de humo contra un Worker local |

El navegador lee tus seguidos y seguidores públicos directamente de un AppView de Bluesky y solo envía identificadores al servidor. El servidor no los guarda: los cruza con los perfiles que existen y comprueba cada relación con el AppView antes de mostrar nada.

## Ejecutarla en local

Necesitas Node.js 22.13 o posterior. Los pasos son los de la [versión en inglés](README.md#run-it-locally).

## Desplegar tu propia instancia

Consulta [docs/DEPLOY.md](docs/DEPLOY.md), en inglés. Antes de abrir una instancia pública, sustituye los textos legales y los datos del responsable en `packages/i18n/legal.ts`, el correo de contacto, los metadatos de `apps/web/index.html`, la imagen para redes y el enlace de marca de `apps/web/src/main.tsx`. Te pedimos que uses otro nombre para tu instancia pública, para que se distingan unas de otras.

## Colaborar

Se aceptan incidencias y propuestas de cambios, en español o en inglés. Lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Para avisos de seguridad: [SECURITY.md](SECURITY.md).

## Cómo se ha hecho

Mutual se ha desarrollado mediante **vibe coding**: el autor dirigió el producto y un asistente de IA (Claude, de Anthropic) escribió la mayor parte del código. Tiene pruebas y el autor lo ha usado en dispositivos reales, pero no ha pasado una auditoría independiente de seguridad ni de privacidad. Las revisiones son especialmente bienvenidas. Tenlo en cuenta antes de usarlo en despliegues sensibles.

## Independencia

Mutual es un proyecto independiente. No está afiliado a Bluesky, Eurosky, mu.social ni a ningún otro servicio de AT Protocol, ni cuenta con su respaldo.

## Licencia y créditos

Copyright (C) 2026 Juan A. Esteban Ruiz y colaboradores. Licencia GNU Affero General Public License, versión 3 o posterior (AGPL-3.0-or-later). Consulta [LICENSE](LICENSE) y [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). La tipografía Bricolage Grotesque se distribuye con la licencia SIL Open Font License 1.1.
