import { HOBBIES } from '../core/hobbies.ts'
import { en, es, newsLang, type Key, type Locale } from './index.ts'

type Extra = Exclude<Locale, 'es' | 'en'>
type Dict = Record<Key, string>
const DICT: Partial<Record<Locale, Dict>> = { es, en }
const LOAD: Record<Extra, () => Promise<Dict>> = {
  ca: () => import('./lang/ca.ts').then(m => m.ca),
  gl: () => import('./lang/gl.ts').then(m => m.gl),
  eu: () => import('./lang/eu.ts').then(m => m.eu),
  de: () => import('./lang/de.ts').then(m => m.de),
  fr: () => import('./lang/fr.ts').then(m => m.fr),
  it: () => import('./lang/it.ts').then(m => m.it),
}
let hob: typeof import('./lang/hobbies.ts') | null = null
let news: Record<number, Partial<Record<Extra, string>>> | null = null
const base = (l: Locale) => (newsLang(l) === 'es' ? 'es' : 'en')

export const localeReady = (l: Locale) => l === 'es' || l === 'en' || (!!DICT[l] && !!hob && !!news)
export async function loadLocale(l: Locale) {
  if (l === 'es' || l === 'en') return
  await Promise.all([
    DICT[l] ? null : LOAD[l]().then(d => { DICT[l] = d }),
    hob ? null : import('./lang/hobbies.ts').then(m => { hob = m }),
    news ? null : import('./lang/news.ts').then(m => { news = m.NEWS_TR }),
  ])
}
export const dict = (l: Locale): Dict => DICT[l] ?? DICT[base(l)]!
export const newsText = (n: { v: number; es: string; en: string }, l: Locale): string =>
  l === 'es' ? n.es : l === 'en' ? n.en : news?.[n.v]?.[l] ?? (base(l) === 'es' ? n.es : n.en)
export const hobbyName = (id: string, l: Locale): string => {
  if (l !== 'es' && l !== 'en' && hob) {
    const i = (hob.HOBBY_IDS_ORDER as readonly string[]).indexOf(id)
    return i >= 0 ? hob.HOBBY_NAMES[l][i]! : hob.OTHER_HOBBY[l]!
  }
  const b = l === 'es' || l === 'en' ? l : base(l)
  const h = HOBBIES.find(x => x[0] === id)
  return h ? h[b === 'es' ? 1 : 2] : (b === 'es' ? 'Otra afición' : 'Other hobby')
}
