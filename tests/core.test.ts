import { describe, expect, it } from 'vitest'
import { daysInMonth, daysLeft, firstOfMonth, inRenewalWindow, madridMidnight, madridParts, monthlyDecision, pushDue, renewPush, renewValidUntil, signupValidUntil } from '../packages/core/time.ts'
import { HOBBIES } from '../packages/core/hobbies.ts'
import { canMessage, chatSetting } from '../packages/core/chat.ts'
import { MOOD_DAYS, MOOD_IDS, isMood, moodActive } from '../packages/core/moods.ts'
import { I18N, LOCALES, hobbyName, newsLang, newsText, pickLocale } from '../packages/i18n/index.ts'
import { HOBBY_IDS_ORDER, HOBBY_NAMES, OTHER_HOBBY } from '../packages/i18n/lang/hobbies.ts'
import { NEWS } from '../packages/core/news.ts'
import { NEWS_TR } from '../packages/i18n/lang/news.ts'
import { arrange, POKE_PIN_MS } from '../packages/core/pokes.ts'
import { MU_LIST_URI, bskyCheck, parseListSubject } from '../packages/core/verifiers.ts'
import { legal } from '../packages/i18n/legal.ts'
import { compatible, pickVias, profileError, rank } from '../packages/core/deck.ts'
import { COUNTRIES, LANGS, displayName, geoError, readCodes } from '../packages/core/geo.ts'

const at = (y: number, m: number, d: number, h = 12, min = 0) => madridMidnight(y, m, d) + (h * 60 + min) * 60_000

describe('hora de Madrid', () => {
  it('medianoche del día 1 en invierno y verano', () => {
    expect(new Date(firstOfMonth(2027, 1, 0)).toISOString()).toBe('2026-12-31T23:00:00.000Z')
    expect(new Date(firstOfMonth(2027, 7, 0)).toISOString()).toBe('2027-06-30T22:00:00.000Z')
  })
  it('cambio de hora de marzo y octubre', () => {
    expect(new Date(madridMidnight(2027, 3, 28)).toISOString()).toBe('2027-03-27T23:00:00.000Z')
    expect(new Date(madridMidnight(2027, 3, 29)).toISOString()).toBe('2027-03-28T22:00:00.000Z')
    expect(new Date(madridMidnight(2027, 10, 31)).toISOString()).toBe('2027-10-30T22:00:00.000Z')
    expect(new Date(madridMidnight(2027, 11, 1)).toISOString()).toBe('2027-10-31T23:00:00.000Z')
    expect(madridParts(Date.UTC(2027, 2, 28, 1, 30))).toMatchObject({ d: 28, h: 3 })
  })
  it('vencimiento de un mes con cambio de hora dentro', () => {
    expect(signupValidUntil(at(2027, 10, 5))).toBe(madridMidnight(2027, 11, 1))
    expect(signupValidUntil(at(2027, 3, 10))).toBe(madridMidnight(2027, 4, 1))
  })
})

describe('ventana de renovación', () => {
  const first = (y: number, m: number) => { for (let d = 1; d <= 31; d++) if (d <= daysInMonth(y, m) && inRenewalWindow(at(y, m, d))) return d; return 0 }
  it('empieza siempre el día 25 y llega al último día del mes', () => {
    for (const [y, m] of [[2026, 12], [2027, 4], [2027, 2], [2028, 2]] as const) expect(first(y, m)).toBe(25)
    expect(inRenewalWindow(at(2026, 12, 24, 23))).toBe(false)
    expect(inRenewalWindow(at(2027, 2, 28, 12))).toBe(true)
  })
  it('días que quedan', () => {
    expect(daysLeft(at(2026, 12, 25))).toBe(7)
    expect(daysLeft(at(2026, 12, 31))).toBe(1)
    expect(daysLeft(at(2027, 2, 25))).toBe(4)
  })
  it('alta dentro de la ventana vale hasta fin del mes siguiente', () => {
    expect(signupValidUntil(at(2026, 12, 27))).toBe(madridMidnight(2027, 2, 1))
    expect(signupValidUntil(at(2026, 12, 10))).toBe(madridMidnight(2027, 1, 1))
  })
  it('renovar prolonga una vez y no suma al repetir', () => {
    const now = at(2026, 12, 28)
    const cur = madridMidnight(2027, 1, 1)
    const once = renewValidUntil(now, cur)
    expect(once).toBe(madridMidnight(2027, 2, 1))
    expect(renewValidUntil(now, once)).toBe(once)
  })
  it('fuera de la ventana renovar no hace nada', () => {
    const cur = madridMidnight(2027, 1, 1)
    expect(renewValidUntil(at(2026, 12, 20), cur)).toBe(cur)
  })
})

describe('reinicio mensual', () => {
  it('solo el día 1 y una vez por mes', () => {
    expect(monthlyDecision(Date.UTC(2026, 11, 31, 22, 30), null).reset).toBe(false)
    const d = monthlyDecision(Date.UTC(2026, 11, 31, 23, 30), '2026-12')
    expect(d).toEqual({ firstDay: true, ym: '2027-01', reset: true })
    expect(monthlyDecision(Date.UTC(2026, 11, 31, 23, 30), '2027-01').reset).toBe(false)
  })
  it('verano: la pasada de las 22:30 UTC ya es día 1', () => {
    expect(monthlyDecision(Date.UTC(2027, 5, 30, 22, 30), null).reset).toBe(true)
    expect(monthlyDecision(Date.UTC(2027, 5, 30, 21, 30), null).reset).toBe(false)
  })
})

describe('avisos push', () => {
  const vu = madridMidnight(2027, 1, 1)
  it('apertura de ventana y víspera, a las 10:00', () => {
    expect(pushDue(at(2026, 12, 27, 10), vu, null, null)).toBe('open')
    expect(pushDue(at(2026, 12, 27, 9), vu, null, null)).toBe(null)
    expect(pushDue(at(2026, 12, 31, 10), vu, '2026-12', null)).toBe('last')
  })
  it('no repite ni avisa a quien ya renovó', () => {
    expect(pushDue(at(2026, 12, 27, 10), vu, '2026-12', null)).toBe(null)
    expect(pushDue(at(2026, 12, 27, 10), madridMidnight(2027, 2, 1), null, null)).toBe(null)
    expect(pushDue(at(2026, 12, 28, 10), vu, null, null)).toBe(null)
  })
  it('el aviso de apertura es el día 25 en meses de 28, 30 y 31 días', () => {
    expect(pushDue(at(2027, 2, 27, 10), madridMidnight(2027, 3, 1), null, null)).toBe('open')
    expect(pushDue(at(2027, 2, 28, 10), madridMidnight(2027, 3, 1), '2027-02', null)).toBe('last')
    expect(pushDue(at(2027, 4, 27, 10), madridMidnight(2027, 5, 1), null, null)).toBe('open')
    expect(pushDue(at(2027, 4, 26, 10), madridMidnight(2027, 5, 1), null, null)).toBe(null)
    expect(pushDue(at(2026, 12, 25, 10), vu, null, null)).toBe(null)
    expect(pushDue(at(2027, 4, 30, 10), madridMidnight(2027, 5, 1), '2027-04', null)).toBe('last')
  })
})

describe('mazo', () => {
  it('compatibilidad de modo', () => {
    expect(compatible({ presencial: true, virtual: false }, { presencial: false, virtual: true })).toBe(false)
    expect(compatible({ presencial: true, virtual: true }, { presencial: false, virtual: true })).toBe(true)
  })
  it('orden por aficiones en común y desempate estable', () => {
    const cs = [{ did: 'a', hobbies: ['cine'] }, { did: 'b', hobbies: ['cine', 'yoga'] }, { did: 'c', hobbies: ['surf'] }, { did: 'd', hobbies: ['vela'] }]
    const me = { did: 'me', hobbies: ['cine', 'yoga'] }
    const r = rank(me, cs, '2026-12')
    expect(r.map(x => x.did).slice(0, 2)).toEqual(['b', 'a'])
    expect(rank(me, [...cs].reverse(), '2026-12').map(x => x.did)).toEqual(r.map(x => x.did))
  })
  it('validación del perfil', () => {
    expect(profileError({ presencial: false, virtual: false, hobbies: ['cine'] })).toBe('bad_mode')
    expect(profileError({ presencial: true, hobbies: [] })).toBe(null)
    expect(profileError({ presencial: true })).toBe('bad_hobbies')
    expect(profileError({ presencial: true, hobbies: ['cine', 'cine'] })).toBe('bad_hobbies')
    expect(profileError({ presencial: true, hobbies: ['a', 'b', 'c', 'd', 'e', 'f'] })).toBe('bad_hobbies')
    expect(profileError({ presencial: true, hobbies: ['cine', 'series', 'lectura', 'escritura', 'cantar', 'baile'] })).toBe(null)
    expect(profileError({ presencial: true, hobbies: HOBBIES.map(h => h[0]) })).toBe(null)
    expect(profileError({ virtual: true, presencial: true, hobbies: ['cine', 'yoga'] })).toBe(null)
  })
  it('lista cerrada sin etiquetas sensibles', () => {
    expect(HOBBIES.length).toBe(47)
    for (const id of ['futbol', 'baloncesto', 'tenis', 'padel']) expect(HOBBIES.some(h => h[0] === id)).toBe(true)
    expect(new Set(HOBBIES.map(h => h[0])).size).toBe(HOBBIES.length)
    const text = HOBBIES.map(h => h.join(' ')).join(' ').toLowerCase()
    for (const w of ['relig', 'polít', 'politic', 'salud', 'health', 'gay', 'lgbt', 'church', 'iglesia']) expect(text).not.toContain(w)
  })
})

describe('contactos de segundo grado', () => {
  const follows = Array.from({ length: 200 }, (_, i) => `did:plc:f${i}`)
  it('la elección es estable entre recargas del mismo mes', () => {
    const a = pickVias(follows, 'did:plc:yo', '2026-12', 15)
    const b = pickVias(follows.slice().reverse(), 'did:plc:yo', '2026-12', 15)
    expect(a).toEqual(b)
    expect(a.length).toBe(15)
    expect(new Set(a).size).toBe(15)
  })
  it('cambia de mes y de persona', () => {
    const a = pickVias(follows, 'did:plc:yo', '2026-12', 15)
    expect(pickVias(follows, 'did:plc:yo', '2027-01', 15)).not.toEqual(a)
    expect(pickVias(follows, 'did:plc:otra', '2026-12', 15)).not.toEqual(a)
  })
  it('con pocos seguidos devuelve todos', () => {
    expect(pickVias(['did:plc:a', 'did:plc:b'], 'did:plc:yo', '2026-12', 15).sort()).toEqual(['did:plc:a', 'did:plc:b'])
  })
})

import { normHandle, parseVerification, safePds, SEED_VERIFIERS } from '../packages/core/verifiers'
import { hobbyLabel } from '../packages/core/hobbies'
describe('verificadores', () => {
  it('normaliza handles', () => {
    expect(normHandle('@Spain-Atmosphe.re')).toBe('spain-atmosphe.re')
    expect(normHandle('no es handle')).toBeNull()
    expect(normHandle('localhost')).toBeNull()
    expect(normHandle(5)).toBeNull()
  })
  it('la lista inicial es válida y sin duplicados', () => {
    expect(SEED_VERIFIERS.every(h => normHandle(h) === h)).toBe(true)
    expect(new Set(SEED_VERIFIERS).size).toBe(SEED_VERIFIERS.length)
    expect(SEED_VERIFIERS[0]).toBe('eurosky.social')
  })
  it('lee solo registros de verificación bien formados', () => {
    const ok = { uri: 'at://did:plc:a/app.bsky.graph.verification/1', value: { $type: 'app.bsky.graph.verification', subject: 'did:plc:b', handle: 'x.y' } }
    expect(parseVerification(ok)).toEqual({ subject: 'did:plc:b', uri: ok.uri })
    expect(parseVerification({ ...ok, value: { ...ok.value, $type: 'app.bsky.graph.follow' } })).toBeNull()
    expect(parseVerification({ ...ok, value: { ...ok.value, subject: 'https://x' } })).toBeNull()
    expect(parseVerification(null)).toBeNull()
  })
  it('acepta solo PDS https con dominio', () => {
    expect(safePds('https://eurosky.social')).toBe('https://eurosky.social')
    expect(safePds('http://eurosky.social')).toBeNull()
    expect(safePds('https://127.0.0.1')).toBeNull()
    expect(safePds('https://localhost')).toBeNull()
    expect(safePds('https://a.b/ruta')).toBeNull()
  })
  it('una afición desconocida nunca muestra su código', () => {
    expect(hobbyLabel('inventada_xyz', 'es')).toBe('Otra afición')
    expect(hobbyLabel('inventada_xyz', 'en')).toBe('Other hobby')
  })
})

describe('países e idiomas', () => {
  it('listas sin duplicados y con nombre propio en es y en', () => {
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length)
    expect(new Set(LANGS).size).toBe(LANGS.length)
    for (const c of COUNTRIES) for (const l of ['es', 'en']) expect(displayName(c, 'region', l)).not.toBe(c)
    for (const c of LANGS) for (const l of ['es', 'en']) expect(displayName(c, 'language', l)).not.toBe(c)
  })
  it('validación', () => {
    expect(geoError({})).toBe(null)
    expect(geoError({ country: null, prefCountries: [], langs: [] })).toBe(null)
    expect(geoError({ country: 'ES', prefCountries: ['ES', 'FR', 'PT'], langs: ['es', 'en'] })).toBe(null)
    expect(geoError({ country: 'XX' })).toBe('bad_country')
    expect(geoError({ country: 'es' })).toBe('bad_country')
    expect(geoError({ prefCountries: ['ES', 'ES'] })).toBe('bad_countries')
    expect(geoError({ prefCountries: ['ES', 'FR', 'PT', 'DE', 'IT', 'AT'] })).toBe('bad_countries')
    expect(geoError({ prefCountries: 'ES' })).toBe('bad_countries')
    expect(geoError({ langs: ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'] })).toBe('bad_langs')
    expect(geoError({ langs: ['xx'] })).toBe('bad_langs')
    expect(profileError({ presencial: true, hobbies: [], country: 'ES', langs: ['es'] })).toBe(null)
    expect(profileError({ presencial: true, hobbies: [], langs: ['xx'] })).toBe('bad_langs')
  })
  it('lectura tolerante de datos guardados', () => {
    expect(readCodes('["ES","zz",3]', 'country')).toEqual(['ES'])
    expect(readCodes('no json', 'lang')).toEqual([])
    expect(readCodes(null, 'lang')).toEqual([])
  })
  it('el país prioritario y el idioma común suben posiciones sin dominar a las aficiones', () => {
    const me = { did: 'me', hobbies: ['cine', 'yoga', 'surf'], langs: ['es'], prefCountries: ['PT'] }
    const cs = [
      { did: 'a', hobbies: ['cine', 'yoga', 'surf'], langs: [], country: 'FR' },
      { did: 'b', hobbies: ['cine'], langs: ['en'], country: 'PT' },
      { did: 'c', hobbies: [], langs: ['es'], country: 'ES' },
      { did: 'd', hobbies: [], langs: [], country: null }
    ]
    expect(rank(me, cs, 's').map(x => x.did)).toEqual(['a', 'b', 'c', 'd'])
    expect(rank({ did: 'me', hobbies: [] }, cs, 's').length).toBe(4)
    const solo = rank({ did: 'me', hobbies: [], prefCountries: ['PT'] }, [cs[3]!, cs[1]!], 's')
    expect(solo[0]!.did).toBe('b')
    const lang = rank({ did: 'me', hobbies: [], langs: ['es'] }, [cs[3]!, cs[2]!], 's')
    expect(lang[0]!.did).toBe('c')
  })
})

describe('texto del aviso de renovación', () => {
  const vu = madridMidnight(2027, 1, 1)
  const sent = at(2026, 12, 25, 10)
  it('informativo solo justo después de enviarlo y sin renovar', () => {
    expect(renewPush(sent + 5_000, sent, vu)).toBe('open')
    expect(renewPush(at(2026, 12, 31, 10) + 5_000, at(2026, 12, 31, 10), vu)).toBe('last')
    expect(renewPush(sent + 31 * 60_000, sent, vu)).toBe(null)
    expect(renewPush(sent + 5_000, null, vu)).toBe(null)
    expect(renewPush(sent + 5_000, sent, madridMidnight(2027, 2, 1))).toBe(null)
    expect(renewPush(sent - 1, sent, vu)).toBe(null)
  })
  it('fuera de la ventana no hay aviso de renovación', () => {
    const early = at(2026, 12, 20, 10)
    expect(renewPush(early + 1000, early, vu)).toBe(null)
  })
})

describe('idiomas', () => {
  const ph = (x: string) => (x.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(',')
  it('ocho idiomas ordenados alfabéticamente por el nombre con el que se muestran', () => {
    expect([...LOCALES]).toEqual(['ca', 'de', 'en', 'es', 'eu', 'fr', 'gl', 'it'])
  })
  it('todas las claves existen, no están vacías y conservan los marcadores', () => {
    for (const l of LOCALES) for (const k of Object.keys(I18N.es)) {
      const v = (I18N[l] as Record<string, string>)[k]
      expect(typeof v, `${l}.${k}`).toBe('string')
      expect(v.length, `${l}.${k}`).toBeGreaterThan(0)
      expect(ph(v), `${l}.${k}`).toBe(ph((I18N.es as Record<string, string>)[k]))
    }
  })
  it('las aficiones están completas y en el mismo orden', () => {
    expect([...HOBBY_IDS_ORDER]).toEqual(HOBBIES.map(h => h[0]))
    for (const l of ['ca', 'gl', 'eu', 'de', 'fr', 'it'] as const) {
      expect(HOBBY_NAMES[l].length).toBe(HOBBIES.length)
      expect(HOBBY_NAMES[l].every(x => x.trim().length > 0)).toBe(true)
    }
    for (const l of LOCALES) { expect(hobbyName('cine', l).length).toBeGreaterThan(0); expect(hobbyName('inventada_xyz', l)).toBe(l === 'es' ? 'Otra afición' : l === 'en' ? 'Other hobby' : OTHER_HOBBY[l]) }
  })
  it('los textos legales solo existen en español e inglés y tienen las mismas secciones', () => {
    for (const p of ['how', 'privacy', 'conditions'] as const) {
      const a = legal('es', p, 'a@b.c'), en = legal('en', p, 'a@b.c')
      expect(en.length, p).toBe(a.length)
      for (const l of LOCALES) {
        const b = legal(l, p, 'a@b.c')
        expect(b.every(([h, t]) => h.length > 0 && t.length > 0)).toBe(true)
        if (l !== 'es' && l !== 'en') { expect(b.length).toBe(en.length + 1); expect(b.slice(1)).toEqual(en) }
      }
    }
  })
  it('los textos legales mencionan el contacto y no citan servicios retirados', () => {
    for (const l of ['es', 'en'] as const) for (const p of ['privacy', 'conditions'] as const) {
      const txt = legal(l, p, 'hola@ejemplo.es').map(x => x.join(' ')).join(' ')
      expect(txt).toContain('hola@ejemplo.es')
      expect(txt).not.toMatch(/Colibri|botón de mu|mu button/)
    }
  })
  it('detecta el idioma del navegador', () => {
    expect(pickLocale(['gl-ES', 'es'])).toBe('gl')
    expect(pickLocale(['pt-BR', 'fr-CA'])).toBe('fr')
    expect(pickLocale(['ja'])).toBe('es')
    expect(pickLocale(undefined)).toBe('es')
    expect(newsLang('eu')).toBe('es')
    expect(newsLang('de')).toBe('en')
  })
  it('cada novedad está traducida a los ocho idiomas', () => {
    for (const n of NEWS) for (const l of LOCALES) {
      const x = newsText(n, l)
      expect(x.length, `${n.v}.${l}`).toBeGreaterThan(10)
      if (l !== 'es' && l !== 'en') { expect(NEWS_TR[n.v]?.[l], `${n.v}.${l}`).toBeTruthy(); expect(x).not.toBe(n.es); expect(x).not.toBe(n.en) }
    }
  })
})

describe('orden de Mutuals con toques', () => {
  const now = 10 * 24 * 3600_000
  const L = [{ did: 'a' }, { did: 'b', pokeIn: now - 1000 }, { did: 'c', crushMutual: true }, { did: 'd', pokeOut: now - 5000 }, { did: 'e', pokeOut: now - POKE_PIN_MS - 1 }, { did: 'f' }]
  it('crush mutuo primero, luego toques recientes, luego el resto en su orden', () => {
    expect(arrange(L, now).map(m => m.did)).toEqual(['c', 'b', 'd', 'a', 'e', 'f'])
  })
  it('lo ordenado a mano después del toque manda sobre el toque', () => {
    expect(arrange(L, now, now - 2000).map(m => m.did)).toEqual(['c', 'b', 'a', 'd', 'e', 'f'])
    expect(arrange(L, now, now).map(m => m.did)).toEqual(['c', 'a', 'b', 'd', 'e', 'f'])
  })
  it('no modifica la lista original y conserva todo', () => {
    const copy = L.map(m => m.did)
    arrange(L, now)
    expect(L.map(m => m.did)).toEqual(copy)
    expect(arrange(L, now)).toHaveLength(L.length)
  })
  it('un toque recibido y uno enviado cuentan por el más reciente', () => {
    expect(arrange([{ did: 'x', pokeOut: now - 9000 }, { did: 'y', pokeIn: now - 8000, pokeOut: now - 100 }, { did: 'z', pokeIn: now - 50 }], now).map(m => m.did)).toEqual(['z', 'y', 'x'])
  })
  it('las dos listas de idiomas siguen orden alfabético por nombre mostrado', async () => {
    const { LOCALE_NAMES } = await import('../packages/i18n/index.ts')
    const names = LOCALES.map(l => LOCALE_NAMES[l])
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
  })
})

describe('verifier discovery', () => {
  const item = (list: string, subject: unknown, type = 'app.bsky.graph.listitem') => ({ value: { $type: type, list, subject } })
  it('reads only the subject of the mu list', () => {
    expect(parseListSubject(item(MU_LIST_URI, 'did:plc:abc123'))).toBe('did:plc:abc123')
    expect(parseListSubject(item('at://did:plc:x/app.bsky.graph.list/other', 'did:plc:abc123'))).toBeNull()
    expect(parseListSubject(item(MU_LIST_URI, 'https://evil.example'))).toBeNull()
    expect(parseListSubject(item(MU_LIST_URI, 'did:plc:abc123', 'app.bsky.graph.follow'))).toBeNull()
    expect(parseListSubject(null)).toBeNull()
  })
  it('shows a Bluesky check only when it is valid', () => {
    const ok = { verifiedStatus: 'valid', verifications: [{ issuerHandle: 'nytimes.com', issuerDisplayName: 'The New York Times', isValid: true }] }
    expect(bskyCheck(ok)).toEqual({ label: 'The New York Times', handle: 'nytimes.com' })
    expect(bskyCheck({ verifiedStatus: 'invalid', verifications: [{ issuerHandle: 'nytimes.com', isValid: false }] })).toBeNull()
    expect(bskyCheck({ verifiedStatus: 'valid', verifications: [{ issuerHandle: 'a.b', isValid: false }] })).toBeNull()
    expect(bskyCheck({ verifiedStatus: 'none' })).toBeNull()
    expect(bskyCheck(undefined)).toBeNull()
  })
})

describe('status moods', () => {
  it('validates ids', () => { expect(isMood('gato')).toBe(true); expect(isMood('cine')).toBe(false); expect(isMood(null)).toBe(false); expect(new Set(MOOD_IDS).size).toBe(MOOD_IDS.length) })
  it('expires after the configured days', () => {
    const t = Date.UTC(2026, 11, 16)
    expect(moodActive('sol', t, t + (MOOD_DAYS * 864e5 - 1))).toBe(true)
    expect(moodActive('sol', t, t + MOOD_DAYS * 864e5)).toBe(false)
    expect(moodActive(null, t, t)).toBe(false); expect(moodActive('sol', null, t)).toBe(false); expect(moodActive('zzz', t, t)).toBe(false)
  })
  it('has a phrase in every language', () => { for (const id of MOOD_IDS) for (const l of LOCALES) expect(I18N[l][('mood_' + id) as keyof typeof I18N.es]).toBeTruthy() })
})

describe('direct message envelope', () => {
  it('reads the public setting, unset meaning following', () => { expect(chatSetting('all')).toBe('all'); expect(chatSetting('none')).toBe('none'); expect(chatSetting(undefined)).toBe('following'); expect(chatSetting('zzz')).toBe('following') })
  it('needs both sides open', () => {
    expect(canMessage('all', 'all', 'none')).toBe(true)
    expect(canMessage('none', 'all', 'mutual')).toBe(false)
    expect(canMessage('all', 'none', 'mutual')).toBe(false)
  })
  it('applies the following rule to each side', () => {
    expect(canMessage('following', 'following', 'mutual')).toBe(true)
    expect(canMessage('following', 'following', 'follows')).toBe(false)
    expect(canMessage('following', 'following', 'ifollow')).toBe(false)
    expect(canMessage('following', 'all', 'follows')).toBe(true)
    expect(canMessage('all', 'following', 'ifollow')).toBe(true)
    expect(canMessage('all', 'following', 'follows')).toBe(false)
  })
  it('hides it when anything is unknown', () => { expect(canMessage(null, 'all', 'mutual')).toBe(false); expect(canMessage('all', null, 'mutual')).toBe(false); expect(canMessage('all', 'all', null)).toBe(false) })
  it('has the label in every language', () => { for (const l of LOCALES) expect(I18N[l].dmLabel).toBeTruthy() })
})

describe('0.57 rules', () => {
  it('Spanish, Catalan, Galician, Basque, French and Italian write language names in lowercase; German and English keep the ICU form', () => {
    expect(displayName('fr', 'language', 'es')).toBe('francés')
    expect(displayName('en', 'language', 'es')).toBe('inglés')
    expect(displayName('en', 'language', 'fr')).toBe('anglais')
    expect(displayName('en', 'language', 'de')).toBe('Englisch')
    expect(displayName('es', 'language', 'en')).toBe('Spanish')
    expect(displayName('ES', 'region', 'es')).toBe('España')
  })
  it('a status lasts one day', () => {
    expect(MOOD_DAYS).toBe(1)
    const at = 1_000_000
    expect(moodActive('sol', at, at + 23 * 3_600_000)).toBe(true)
    expect(moodActive('sol', at, at + 25 * 3_600_000)).toBe(false)
    expect(moodActive('tiritando', at, at + 1)).toBe(true)
    expect(moodActive('tono', at, at + 1)).toBe(true)
  })
})
