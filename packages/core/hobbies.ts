export const HOBBIES = [
  ['cine', 'Cine', 'Cinema'], ['series', 'Series', 'TV series'], ['lectura', 'Lectura', 'Reading'], ['escritura', 'Escritura', 'Writing'],
  ['musica_en_directo', 'Música en directo', 'Live music'], ['tocar_instrumento', 'Tocar un instrumento', 'Playing an instrument'], ['cantar', 'Cantar', 'Singing'], ['baile', 'Baile', 'Dancing'],
  ['fotografia', 'Fotografía', 'Photography'], ['dibujo_pintura', 'Dibujo y pintura', 'Drawing and painting'], ['museos_exposiciones', 'Museos y exposiciones', 'Museums and exhibitions'], ['teatro', 'Teatro', 'Theatre'],
  ['videojuegos', 'Videojuegos', 'Video games'], ['juegos_de_mesa', 'Juegos de mesa', 'Board games'], ['ajedrez', 'Ajedrez', 'Chess'], ['rol', 'Rol', 'Role-playing games'],
  ['programacion', 'Programación', 'Programming'], ['electronica_bricolaje', 'Electrónica y bricolaje', 'Electronics and DIY'], ['cocina', 'Cocina', 'Cooking'], ['cafe_tertulia', 'Café y tertulia', 'Coffee and conversation'],
  ['senderismo', 'Senderismo', 'Hiking'], ['ciclismo', 'Ciclismo', 'Cycling'], ['correr', 'Correr', 'Running'], ['natacion', 'Natación', 'Swimming'], ['futbol', 'Fútbol', 'Football'], ['baloncesto', 'Baloncesto', 'Basketball'], ['tenis', 'Tenis', 'Tennis'], ['padel', 'Pádel', 'Padel'],
  ['yoga', 'Yoga', 'Yoga'], ['gimnasio', 'Gimnasio', 'Gym'], ['escalada', 'Escalada', 'Climbing'], ['surf', 'Surf', 'Surfing'],
  ['vela', 'Vela', 'Sailing'], ['viajes', 'Viajes', 'Travel'], ['idiomas', 'Idiomas', 'Languages'], ['astronomia', 'Astronomía', 'Astronomy'],
  ['naturaleza_aves', 'Naturaleza y aves', 'Nature and birds'], ['jardineria', 'Jardinería', 'Gardening'], ['podcasts', 'Podcasts', 'Podcasts'], ['costura_moda', 'Costura y moda', 'Sewing and fashion'],
  ['ceramica_artesania', 'Cerámica y artesanía', 'Ceramics and crafts'], ['mascotas', 'Mascotas', 'Pets'], ['chatear', 'Chatear', 'Chatting'], ['pesca', 'Pesca', 'Fishing'], ['naturismo', 'Naturismo', 'Naturism'], ['montana', 'Montaña', 'Mountains'], ['furgo', 'Furgo', 'Van life']
] as const

export type HobbyId = (typeof HOBBIES)[number][0]
export const HOBBY_IDS: readonly string[] = HOBBIES.map(h => h[0])
export const hobbyLabel = (id: string, locale: 'es' | 'en') => { const h = HOBBIES.find(x => x[0] === id); return h ? h[locale === 'es' ? 1 : 2] : (locale === 'es' ? 'Otra afición' : 'Other hobby') }
