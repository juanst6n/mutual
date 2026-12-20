const WORDS = [
  'maricon', 'maricones', 'sudaca', 'sudacas', 'negrata', 'negratas', 'mongolo', 'mongola', 'subnormal', 'subnormales', 'pedofilo', 'pedofila', 'pedofilos', 'violador', 'violadores',
  'nigger', 'niggers', 'nigga', 'niggas', 'faggot', 'faggots', 'kike', 'kikes', 'spic', 'spics', 'chink', 'chinks', 'gook', 'gooks', 'tranny', 'trannies', 'retard', 'retards', 'pedophile', 'pedophiles', 'paedo', 'paedos',
  'bougnoule', 'bougnoules', 'youpin', 'youpins', 'neger', 'kanake', 'kanaken', 'schwuchtel', 'spast', 'hurensohn', 'judensau', 'frocio', 'froci', 'ricchione', 'ricchioni'
]
const PHRASES = [
  'te voy a matar', 'voy a matarte', 'te mato', 'matate', 'suicidate', 'ojala te mueras', 'moro de mierda', 'gitano de mierda', 'judio de mierda', 'puta zorra',
  'i will kill you', 'i am going to kill you', 'kill yourself', 'hope you die', 'go die', 'je vais te tuer', 'ich bringe dich um', 'ti uccido'
]

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' }

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[0134557@$]/g, c => LEET[c] ?? c)
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/[^a-z]+/g, ' ')
    .trim()
}

const squash = (s: string) => s.replace(/(.)\1+/g, '$1')
const TERMS = [...WORDS, ...PHRASES].map(t => squash(t))
const RE = new RegExp(`(^| )(${TERMS.map(t => t.replace(/ /g, ' ')).join('|')})( |$)`)

export function offensive(text: unknown): boolean {
  if (typeof text !== 'string' || !text) return false
  return RE.test(squash(normalize(text)))
}
