export interface NewsItem { v: number; at: number; es: string; en: string }
export const NEWS: NewsItem[] = [
  { v: 35, at: Date.UTC(2026, 11, 13, 18, 40), es: 'Nuevo botón para bloquear a una persona directamente desde su tarjeta del mazo, sin esperar a tener coincidencia. Además, mejoras de seguridad.', en: 'New button to block someone straight from their deck card, without waiting for a match. Plus security improvements.' },
  { v: 33, at: Date.UTC(2026, 11, 13, 18), es: 'Nuevo «Solo cercanos» en el mazo. En Ajustes puedes elegir los idiomas en los que quieres comunicarte y los países que quieres ver primero.', en: 'New "Close circle only" in the deck. In Settings you can choose the languages you want to communicate in and the countries you want to see first.' },
  { v: 32, at: Date.UTC(2026, 11, 13, 16, 30), es: 'Las novedades de Alertas salen ahora ordenadas por fecha, con la más reciente arriba.', en: 'News in Alerts now appear sorted by date, newest first.' },
  { v: 31, at: Date.UTC(2026, 11, 13, 16, 20), es: 'Nuevo «Hazlo crush» en Coincidencias: elige a una persona y, si ella también te elige, vuestras tarjetas quedan fijadas arriba. Nuevas aficiones: chatear, pesca, naturismo, montaña y furgo.', en: 'New "Set as crush" in Matches: pick one person and, if they pick you too, your cards are pinned at the top. New hobbies: chatting, fishing, naturism, mountains and van life.' },
  { v: 29, at: Date.UTC(2026, 11, 13, 15), es: 'En Coincidencias puedes proponer una o dos actividades para compartir con esa persona, y ella verá cuáles has elegido.', en: 'In Matches you can suggest one or two activities to share with that person, and they will see which ones you picked.' },
  { v: 28, at: Date.UTC(2026, 11, 13, 13), es: 'Nueva sección Alertas con tus avisos, y una animación de carga nueva.', en: 'New Alerts section with your notices, and a new loading animation.' },
  { v: 27, at: Date.UTC(2026, 11, 13, 11), es: 'Las fichas muestran si esa persona te sigue y si os seguís.', en: 'Cards now show whether that person follows you and whether you follow each other.' },
  { v: 24, at: Date.UTC(2026, 11, 13, 8), es: 'Ahora puedes elegir en Ajustes entre avisos instantáneos o agrupados tres veces al día.', en: 'You can now choose in Settings between instant notices or grouped three times a day.' }
]
export const NEWS_DEFAULT_SEEN = 26
export const newsUnread = (seen: number | null) => NEWS.filter(n => n.v > (seen ?? NEWS_DEFAULT_SEEN)).length
