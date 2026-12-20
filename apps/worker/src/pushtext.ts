export type PushKind = 'tp' | 'pc' | 'vf' | 'ro' | 'pk' | 'rt' | 'rp' | 'pe' | 'acc'
export const PUSH_LANGS = ['es', 'en', 'ca', 'gl', 'eu', 'de', 'fr', 'it'] as const
export type PushLang = (typeof PUSH_LANGS)[number]

type Txt = Record<'tp' | 'pc' | 'vf' | 'ro' | 'pk' | 'rt' | 'rb' | 'rl' | 'rp' | 'pe' | 'acc', string>

export const PUSH_TEXT: Record<PushLang, Txt> = {
  es: { tp: 'Te toca en Topo o te han retado', pc: 'Te toca en el parchís', vf: 'Hay verificadores nuevos por revisar', ro: 'Aún puedes permanecer un mes más', pk: 'Alguien te ha mandado un toque', rt: 'Confirma que sigues en Mutual', rb: 'Si no confirmas antes de que acabe el mes, el día 1 se borra tu perfil y todo lo asociado.', rl: 'Hoy es el último día. Si no confirmas, mañana se borra tu perfil y todo lo asociado.', rp: 'Nueva denuncia', pe: 'Tienes una acción pendiente', acc: 'Han aceptado tu partida' },
  en: { tp: 'Your turn in Topo, or a new challenge', pc: "It's your turn in parchís", vf: 'New verifiers to review', ro: 'You can stay on Mutual one more month', pk: 'Someone sent you a nudge', rt: 'Confirm you are staying on Mutual', rb: 'If you do not confirm before the month ends, your profile and everything linked to it is deleted on the 1st.', rl: 'Today is the last day. If you do not confirm, your profile and everything linked to it is deleted tomorrow.', rp: 'New report', pe: 'You have a pending action', acc: 'Someone accepted your game' },
  ca: { tp: "Et toca a Topo o t'han reptat", pc: 'Et toca al parchís', vf: 'Hi ha verificadors nous per revisar', ro: 'Encara pots quedar-te un mes més', pk: "Algú t'ha enviat un toc", rt: 'Confirma que continues a Mutual', rb: "Si no confirmes abans que acabi el mes, l'1 s'esborra el teu perfil i tot el que hi està associat.", rl: "Avui és l'últim dia. Si no confirmes, demà s'esborra el teu perfil i tot el que hi està associat.", rp: 'Nova denúncia', pe: 'Tens una acció pendent', acc: 'Han acceptat la teva partida' },
  gl: { tp: 'Tócache en Topo ou desafiáronte', pc: 'Tócache no parchís', vf: 'Hai verificadores novos por revisar', ro: 'Aínda podes quedar un mes máis', pk: 'Alguén che mandou un toque', rt: 'Confirma que segues en Mutual', rb: 'Se non confirmas antes de que remate o mes, o día 1 bórrase o teu perfil e todo o asociado.', rl: 'Hoxe é o último día. Se non confirmas, mañá bórrase o teu perfil e todo o asociado.', rp: 'Nova denuncia', pe: 'Tes unha acción pendente', acc: 'Aceptaron a túa partida' },
  eu: { tp: 'Zure txanda Topon, edo erronka berria', pc: 'Zure txanda da parchísean', vf: 'Egiaztatzaile berriak berrikusteko', ro: 'Hilabete bat gehiagoz geratu zaitezke', pk: 'Norbaitek ukitu bat bidali dizu', rt: 'Berretsi Mutualen jarraitzen duzula', rb: 'Hilabetea amaitu aurretik berresten ez baduzu, hilaren 1ean zure profila eta berarekin lotutako guztia ezabatuko dira.', rl: 'Gaur da azken eguna. Berresten ez baduzu, bihar zure profila eta berarekin lotutako guztia ezabatuko dira.', rp: 'Salaketa berria', pe: 'Egiteko bat duzu zain', acc: 'Zure partida onartu dute' },
  de: { tp: 'Du bist dran bei Topo oder wurdest herausgefordert', pc: 'Du bist dran beim Parchís', vf: 'Neue Verifizierer zur Prüfung', ro: 'Du kannst noch einen Monat bleiben', pk: 'Jemand hat dir einen Anstupser geschickt', rt: 'Bestätige, dass du bei Mutual bleibst', rb: 'Wenn du nicht vor Monatsende bestätigst, werden dein Profil und alles Zugehörige am 1. gelöscht.', rl: 'Heute ist der letzte Tag. Wenn du nicht bestätigst, werden dein Profil und alles Zugehörige morgen gelöscht.', rp: 'Neue Meldung', pe: 'Du hast eine offene Aktion', acc: 'Deine Partie wurde angenommen' },
  fr: { tp: 'À vous de jouer à Topo, ou nouveau défi', pc: "C'est ton tour au parchís", vf: 'De nouveaux vérificateurs à examiner', ro: 'Tu peux encore rester un mois de plus', pk: 'Quelqu’un t’a envoyé un coucou', rt: 'Confirmez que vous restez sur Mutual', rb: 'Si vous ne confirmez pas avant la fin du mois, votre profil et tout ce qui y est associé seront effacés le 1er.', rl: "Aujourd'hui est le dernier jour. Si vous ne confirmez pas, votre profil et tout ce qui y est associé seront effacés demain.", rp: 'Nouveau signalement', pe: 'Vous avez une action en attente', acc: 'Ta partie a été acceptée' },
  it: { tp: 'Tocca a te a Topo, o nuova sfida', pc: 'Tocca a te a parchís', vf: 'Nuovi verificatori da rivedere', ro: 'Puoi restare ancora un mese', pk: 'Qualcuno ti ha mandato un tocco', rt: 'Conferma che resti su Mutual', rb: 'Se non confermi prima della fine del mese, il giorno 1 verranno cancellati il tuo profilo e tutto ciò che è collegato.', rl: "Oggi è l'ultimo giorno. Se non confermi, domani verranno cancellati il tuo profilo e tutto ciò che è collegato.", rp: 'Nuova segnalazione', pe: "Hai un'azione in sospeso", acc: 'Hanno accettato la tua partita' }
}

export const pushLang = (l: unknown): PushLang => (PUSH_LANGS as readonly string[]).includes(String(l)) ? (l as PushLang) : 'es'

export interface PeekInfo { kind?: string; last?: boolean; url?: string }

export interface PushMessage { title: string; body?: string; url: string }

export function pushMessage(info: PeekInfo, lang: unknown): PushMessage {
  const x = PUSH_TEXT[pushLang(lang)]
  switch (info.kind) {
    case 'acc': return { title: x.acc, url: typeof info.url === 'string' && info.url.startsWith('/#/') ? info.url : '/#/matches' }
    case 'renew': return { title: info.last ? x.rt : x.ro, body: info.last ? x.rl : x.rb, url: '/#/settings' }
    case 'report': return { title: x.rp, url: '/#/admin' }
    case 'verifier': return { title: x.vf, url: '/#/admin' }
    case 'pch': return { title: x.pc, url: '/#/parchis' }
    case 'tp': return { title: x.tp, url: '/#/parchis' }
    case 'poke': return { title: x.pk, url: '/#/matches' }
    default: return { title: x.pe, url: '/#/matches' }
  }
}
