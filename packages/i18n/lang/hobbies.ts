export const HOBBY_IDS_ORDER = [
  'cine', 'series', 'lectura', 'escritura', 'musica_en_directo', 'tocar_instrumento', 'cantar', 'baile', 'fotografia', 'dibujo_pintura', 'museos_exposiciones', 'teatro',
  'videojuegos', 'juegos_de_mesa', 'ajedrez', 'rol', 'programacion', 'electronica_bricolaje', 'cocina', 'cafe_tertulia', 'senderismo', 'ciclismo', 'correr', 'natacion',
  'futbol', 'baloncesto', 'tenis', 'padel', 'yoga', 'gimnasio', 'escalada', 'surf', 'vela', 'viajes', 'idiomas', 'astronomia', 'naturaleza_aves', 'jardineria', 'podcasts',
  'costura_moda', 'ceramica_artesania', 'mascotas', 'chatear', 'pesca', 'naturismo', 'montana', 'furgo'
] as const

export const HOBBY_NAMES: Record<'ca' | 'gl' | 'eu' | 'de' | 'fr' | 'it', readonly string[]> = {
  ca: ['Cinema', 'Sèries', 'Lectura', 'Escriptura', 'Música en directe', 'Tocar un instrument', 'Cantar', 'Ball', 'Fotografia', 'Dibuix i pintura', 'Museus i exposicions', 'Teatre',
    'Videojocs', 'Jocs de taula', 'Escacs', 'Rol', 'Programació', 'Electrònica i bricolatge', 'Cuina', 'Cafè i tertúlia', 'Senderisme', 'Ciclisme', 'Córrer', 'Natació',
    'Futbol', 'Bàsquet', 'Tennis', 'Pàdel', 'Ioga', 'Gimnàs', 'Escalada', 'Surf', 'Vela', 'Viatges', 'Idiomes', 'Astronomia', 'Natura i ocells', 'Jardineria', 'Pòdcasts',
    'Costura i moda', 'Ceràmica i artesania', 'Mascotes', 'Xerrar', 'Pesca', 'Naturisme', 'Muntanya', 'Furgoneta camper'],
  gl: ['Cinema', 'Series', 'Lectura', 'Escritura', 'Música en directo', 'Tocar un instrumento', 'Cantar', 'Baile', 'Fotografía', 'Debuxo e pintura', 'Museos e exposicións', 'Teatro',
    'Videoxogos', 'Xogos de mesa', 'Xadrez', 'Rol', 'Programación', 'Electrónica e bricolaxe', 'Cociña', 'Café e tertulia', 'Sendeirismo', 'Ciclismo', 'Correr', 'Natación',
    'Fútbol', 'Baloncesto', 'Tenis', 'Pádel', 'Ioga', 'Ximnasio', 'Escalada', 'Surf', 'Vela', 'Viaxes', 'Idiomas', 'Astronomía', 'Natureza e aves', 'Xardinaría', 'Podcasts',
    'Costura e moda', 'Cerámica e artesanía', 'Mascotas', 'Conversar', 'Pesca', 'Naturismo', 'Montaña', 'Furgoneta camper'],
  eu: ['Zinema', 'Telesailak', 'Irakurketa', 'Idazketa', 'Zuzeneko musika', 'Musika-ttresna jotzea', 'Kantatzea', 'Dantza', 'Argazkigintza', 'Marrazketa eta pintura', 'Museoak eta erakusketak', 'Antzerkia',
    'Bideojokoak', 'Mahai-jokoak', 'Xakea', 'Rol-jokoak', 'Programazioa', 'Elektronika eta bricolagea', 'Sukaldaritza', 'Kafea eta solasaldia', 'Mendi-ibiliak', 'Txirrindularitza', 'Korrika', 'Igeriketa',
    'Futbola', 'Saskibaloia', 'Tenisa', 'Padela', 'Yoga', 'Gimnasioa', 'Eskalada', 'Surfa', 'Bela', 'Bidaiak', 'Hizkuntzak', 'Astronomia', 'Natura eta hegaztiak', 'Lorezaintza', 'Podcastak',
    'Josteta eta moda', 'Zeramika eta artisautza', 'Maskotak', 'Txateatzea', 'Arrantza', 'Naturismoa', 'Mendia', 'Furgoneta-bizimodua'],
  de: ['Kino', 'Serien', 'Lesen', 'Schreiben', 'Live-Musik', 'Ein Instrument spielen', 'Singen', 'Tanzen', 'Fotografie', 'Zeichnen und Malen', 'Museen und Ausstellungen', 'Theater',
    'Videospiele', 'Brettspiele', 'Schach', 'Rollenspiele', 'Programmieren', 'Elektronik und Heimwerken', 'Kochen', 'Kaffee und Gespräche', 'Wandern', 'Radfahren', 'Laufen', 'Schwimmen',
    'Fußball', 'Basketball', 'Tennis', 'Padel', 'Yoga', 'Fitnessstudio', 'Klettern', 'Surfen', 'Segeln', 'Reisen', 'Sprachen', 'Astronomie', 'Natur und Vögel', 'Gärtnern', 'Podcasts',
    'Nähen und Mode', 'Keramik und Handwerk', 'Haustiere', 'Chatten', 'Angeln', 'Freikörperkultur', 'Berge', 'Campervan-Leben'],
  fr: ['Cinéma', 'Séries', 'Lecture', 'Écriture', 'Musique live', 'Jouer d\'un instrument', 'Chant', 'Danse', 'Photographie', 'Dessin et peinture', 'Musées et expositions', 'Théâtre',
    'Jeux vidéo', 'Jeux de société', 'Échecs', 'Jeux de rôle', 'Programmation', 'Électronique et bricolage', 'Cuisine', 'Café et discussions', 'Randonnée', 'Cyclisme', 'Course à pied', 'Natation',
    'Football', 'Basketball', 'Tennis', 'Padel', 'Yoga', 'Salle de sport', 'Escalade', 'Surf', 'Voile', 'Voyages', 'Langues', 'Astronomie', 'Nature et oiseaux', 'Jardinage', 'Podcasts',
    'Couture et mode', 'Céramique et artisanat', 'Animaux de compagnie', 'Discuter', 'Pêche', 'Naturisme', 'Montagne', 'Vie en van'],
  it: ['Cinema', 'Serie TV', 'Lettura', 'Scrittura', 'Musica dal vivo', 'Suonare uno strumento', 'Cantare', 'Ballo', 'Fotografia', 'Disegno e pittura', 'Musei e mostre', 'Teatro',
    'Videogiochi', 'Giochi da tavolo', 'Scacchi', 'Giochi di ruolo', 'Programmazione', 'Elettronica e fai da te', 'Cucina', 'Caffè e chiacchiere', 'Escursionismo', 'Ciclismo', 'Corsa', 'Nuoto',
    'Calcio', 'Pallacanestro', 'Tennis', 'Padel', 'Yoga', 'Palestra', 'Arrampicata', 'Surf', 'Vela', 'Viaggi', 'Lingue', 'Astronomia', 'Natura e uccelli', 'Giardinaggio', 'Podcast',
    'Cucito e moda', 'Ceramica e artigianato', 'Animali domestici', 'Chattare', 'Pesca', 'Naturismo', 'Montagna', 'Vita in furgone']
}

export const OTHER_HOBBY: Record<string, string> = {
  es: 'Otra afición', en: 'Other hobby', ca: 'Una altra afició', gl: 'Outra afección', eu: 'Beste zaletasun bat', de: 'Anderes Hobby', fr: 'Autre loisir', it: 'Altro hobby'
}
