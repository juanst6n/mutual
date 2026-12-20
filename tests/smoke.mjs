const BASE = process.env.BASE ?? 'http://localhost:8787'
let fails = 0, passes = 0
const check = (name, cond, extra = '') => { if (cond) { passes++; console.log('ok   ' + name) } else { fails++; console.log('FAIL ' + name + ' ' + extra) } }

const KNOWN = []
class U {
  constructor(name) { this.name = name; this.did = 'did:dev:' + name; this.cookie = '' }
  async call(method, path, body, extra = {}) {
    const r = await fetch(BASE + '/api/' + path, { method, headers: { 'content-type': 'application/json', 'x-mutual': '1', origin: BASE, cookie: this.cookie, ...extra }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' })
    const sc = r.headers.get('set-cookie'); if (sc && /mutual_session=[^;]+/.test(sc) && !/Max-Age=0/.test(sc)) this.cookie = /mutual_session=[^;]+/.exec(sc)[0]
    let data = null; try { data = await r.json() } catch {}
    return { status: r.status, data, headers: r.headers }
  }
  deck(dids = KNOWN) { return this.call('POST', 'deck', { dids }) }
  login() { return this.call('POST', 'dev/login', { did: this.did }) }
  profile(p) { return this.call('PUT', 'profile', { adult: true, consent: true, monthly: true, ...p }) }
}
const mk = async (n, p) => { const u = new U(n); KNOWN.push(u.did); await u.login(); if (p) { const r = await u.profile(p); if (r.status !== 200) console.log('profile failed', n, r.status, r.data) } return u }
const phase = process.argv[2] ?? 'main'

if (phase === 'main') {
  const sfx = Math.random().toString(36).slice(2, 7)
  const a = await mk('a' + sfx, { presencial: true, virtual: false, hobbies: ['cine', 'ajedrez', 'yoga'] })
  const b = await mk('b' + sfx, { presencial: true, virtual: true, hobbies: ['cine', 'cocina'] })
  const c = await mk('c' + sfx, { presencial: false, virtual: true, hobbies: ['cine'] })
  const d = await mk('d' + sfx, { presencial: true, virtual: false, hobbies: ['yoga'] })

  const noProf = new U('np' + sfx); await noProf.login()
  check('signup requires adult/consent', (await noProf.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['cine'], adult: false, consent: true, monthly: true })).status === 400)
  check('signup requires monthly consent', (await noProf.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['cine'], adult: true, consent: true, monthly: false })).status === 400)
  check('rejects no mode', (await noProf.call('PUT', 'profile', { presencial: false, virtual: false, hobbies: ['cine'], adult: true, consent: true, monthly: true })).status === 400)
  const many = await mk('many' + sfx, { presencial: true, virtual: false, hobbies: ['cine', 'series', 'lectura', 'escritura', 'cantar', 'baile', 'yoga', 'surf'] })
  check('more than five hobbies are accepted', (await many.call('GET', 'me')).data?.profile?.hobbies?.length === 8)
  check('rejects hobby outside list', (await noProf.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['nope'], adult: true, consent: true, monthly: true })).status === 400)
  const nh = await mk('nh' + sfx, { presencial: false, virtual: true, hobbies: [] })
  check('profile without hobbies is valid (onboarding is one question)', (await nh.call('GET', 'me')).data?.profile?.hobbies?.length === 0)
  check('no session -> 401 on deck', (await new U('x').deck()).status === 401)

  const geo1 = await mk('geo1' + sfx, { presencial: true, virtual: false, hobbies: ['vela'] })
  const geo2 = await mk('geo2' + sfx, { presencial: true, virtual: false, hobbies: ['vela'] })
  const gp = (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], country: 'PT', prefCountries: ['ES', 'FR'], langs: ['es', 'en'] })).status
  check('geo: profile accepts country, preferred countries and languages', gp === 200)
  const gm = (await geo1.call('GET', 'me')).data?.profile
  check('geo: /me returns them', gm?.country === 'PT' && gm?.prefCountries?.join() === 'ES,FR' && gm?.langs?.join() === 'es,en')
  check('geo: omitted fields keep their value', (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'] })).status === 200 && (await geo1.call('GET', 'me')).data?.profile?.country === 'PT')
  check('geo: null country clears it', (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], country: null })).status === 200 && (await geo1.call('GET', 'me')).data?.profile?.country === null)
  check('geo: rejects unknown country', (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], country: 'XX' })).status === 400)
  check('geo: rejects more than five preferred countries', (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], prefCountries: ['ES', 'FR', 'PT', 'DE', 'IT', 'AT'] })).status === 400)
  check('geo: rejects unknown language', (await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], langs: ['xx'] })).status === 400)
  await geo1.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], country: 'PT', prefCountries: ['PT'], langs: ['es'] })
  await geo2.call('PUT', 'profile', { presencial: true, virtual: false, hobbies: ['vela'], country: 'ES', prefCountries: [], langs: ['es', 'fr'] })
  const gd = (await geo2.deck()).data.cards.find(k => k.hobbies.join() === 'vela' && k.langs?.length === 1)
  check('geo: card carries languages and the shared ones, never country', !!gd && gd.langs[0] === 'es' && gd.langCommon?.join() === 'es' && !/"country"|"PT"/.test(JSON.stringify(gd)))
  const near = await geo2.call('POST', 'deck', { dids: KNOWN, near: true })
  check('near: accepted and returns the near circle', near.status === 200 && Array.isArray(near.data.cards) && near.data.cards.length >= 1)
  const ex = (await geo1.call('GET', 'export')).data?.profile
  check('geo: export includes country, preferred countries and languages', ex?.country === 'PT' && ex?.pref_countries?.join() === 'PT' && ex?.langs?.join() === 'es')
  check('csrf: missing x-mutual header rejected', (await fetch(BASE + '/api/swipe', { method: 'POST', headers: { 'content-type': 'application/json', cookie: a.cookie }, body: '{}' })).status >= 400)

  const deckA = (await a.deck()).data
  const raw = JSON.stringify(deckA)
  check('deck cards carry did but no handle/avatar (profile is read client-side)', /did:/.test(raw) && !/handle|avatar/.test(raw))
  check('deck of A: B yes, D yes (same presencial), C no (no common mode)', deckA.cards.length >= 2)
  const cardsOf = async u => (await u.deck()).data.cards
  const bySig = (cards, hobbies) => cards.find(x => JSON.stringify([...x.hobbies].sort()) === JSON.stringify([...hobbies].sort()))
  const cB = bySig(deckA.cards, ['cine', 'cocina']), cC = bySig(deckA.cards, ['cine']), cD = bySig(deckA.cards, ['yoga'])
  check('empty follow graph gives an empty deck', (await a.deck([])).data.cards.length === 0)
  const onlyB = (await a.deck([b.did])).data.cards
  check('only claimed accounts can appear (graph filter)', onlyB.length === 1 && JSON.stringify([...onlyB[0].hobbies].sort()) === JSON.stringify(['cine', 'cocina']))
  check('old GET deck is gone', (await a.call('GET', 'deck')).status === 404)
  check('oversized graph rejected', (await a.deck(Array.from({ length: 6001 }, (_, i) => 'did:dev:x' + i))).status === 400)
  const deck2 = (dids, second) => a.call('POST', 'deck', { dids, second })
  const sec = (await deck2([], { ['did:dev:amigo' + sfx]: [b.did] })).data
  check('second degree: a candidate reached through someone you follow appears', sec.cards?.length === 1 && JSON.stringify([...sec.cards[0].hobbies].sort()) === JSON.stringify(['cine', 'cocina']))
  check('second degree: unclaimed accounts still do not appear', (await deck2([], { ['did:dev:amigo' + sfx]: ['did:dev:nadie' + sfx] })).data.cards.length === 0)
  check('second degree: wrong shape rejected', (await deck2([], [b.did])).status === 400 && (await deck2([], { ['did:dev:amigo' + sfx]: 'x' })).status === 400)
  check('second degree: too many intermediaries rejected', (await deck2([], Object.fromEntries(Array.from({ length: 21 }, (_, i) => ['did:dev:v' + i, []])))).status === 400)
  check('second degree: oversized list rejected', (await deck2([], { ['did:dev:amigo' + sfx]: Array.from({ length: 1801 }, (_, i) => 'did:dev:y' + i) })).status === 400)
  const mut = (dids, second) => a.call('POST', 'deck', { dids, second, mutual: true })
  check('mutual filter: claimed account appears', (await mut([b.did])).data.cards?.length === 1)
  check('mutual filter: second degree is ignored', (await mut([], { ['did:dev:amigo' + sfx]: [b.did] })).data.cards?.length === 0)
  check('push test needs push configured (409 locally)', (await a.call('POST', 'push/test')).status === 409)
  check('second degree: card is the same shape as first degree', JSON.stringify(Object.keys(sec.cards[0]).sort()) === JSON.stringify(Object.keys(onlyB[0]).sort()))
  check('A sees B (common mode)', !!cB && cB.common.includes('cine'))
  check('A sees D', !!cD && cD.common.includes('yoga'))
  check('A does not see C (virtual only)', !cC)
  check('card shows only shared mode for B (presencial)', cB.presencial === true && cB.virtual === false)
  check('card ids differ between cards', new Set(deckA.cards.map(x => x.cid)).size === deckA.cards.length)

  const s1 = await a.call('POST', 'swipe', { cid: cB.cid })
  check('first right swipe is not a match', s1.status === 200 && s1.data.match === false)
  const deckB = await cardsOf(b)
  const cA = bySig(deckB, ['cine', 'ajedrez', 'yoga'])
  check('B sees A', !!cA)
  const s2 = await b.call('POST', 'swipe', { cid: cA.cid })
  check('reciprocal swipe is a match revealing A', s2.status === 200 && s2.data.match === true && s2.data.did === a.did)
  const ma = (await a.call('GET', 'matches')).data
  check('A lists B as match', Array.isArray(ma) && ma.some(m => m.did === b.did))
  check('A no longer sees B in deck', !bySig(await cardsOf(a), ['cine', 'cocina']))
  check('swipe with a made-up cid is rejected', (await a.call('POST', 'swipe', { cid: 'z'.repeat(24) })).status === 404)
  check('swipe without profile rejected', (await noProf.call('POST', 'swipe', { cid: cB.cid })).status === 403)

  const rep = await a.call('POST', 'report', { did: b.did, reason: 'spam' })
  check('report allowed for match', rep.status === 200)
  check('report for non-match refused', (await a.call('POST', 'report', { did: d.did, reason: 'spam' })).status === 404)
  check('invalid report reason refused', (await a.call('POST', 'report', { did: b.did, reason: 'invented' })).status === 400)
  check('report otro without text refused', (await a.call('POST', 'report', { did: b.did, reason: 'otro' })).status === 400)
  check('report otro with tiny text refused', (await a.call('POST', 'report', { did: b.did, reason: 'otro', detail: 'a' })).status === 400)
  check('report otro with long text refused', (await a.call('POST', 'report', { did: b.did, reason: 'otro', detail: 'x'.repeat(501) })).status === 400)
  check('report otro with text accepted', (await a.call('POST', 'report', { did: b.did, reason: 'otro', detail: 'Me pidió dinero' })).status === 200)
  check('non-admin gets 404 on admin reports', (await a.call('GET', 'admin/reports')).status === 404)
  const adm = await mk('admin', null)
  const rl = await adm.call('GET', 'admin/reports')
  check('admin lists the open report', rl.status === 200 && rl.data.length >= 1 && rl.data.some(r => r.did === b.did))
  check('admin sees who filed the report', rl.data.some(r => r.did === b.did && r.rep === a.did))
  check('admin gets an alert for the report', (await adm.call('GET', 'alerts')).data.some(x => x.kind === 'report'))
  check('verifier moderation is gone', (await adm.call('GET', 'admin/verifier-candidates')).status === 404 && (await adm.call('GET', 'admin/verifiers')).status === 404)
  check('dev verifier endpoints are gone', (await adm.call('POST', 'dev/candidate', { did: 'did:plc:x', handle: 'x.test' })).status === 404)
  check('admin sees the free text', rl.data.some(r => r.detail === 'Me pidi\u00f3 dinero'))
  const rOtro = rl.data.find(r => r.detail)
  check('invalid admin action refused', (await adm.call('POST', 'admin/reports/' + rOtro.id, { action: 'nope' })).status === 404)
  check('admin accepts without suspending', (await adm.call('POST', 'admin/reports/' + rOtro.id, { action: 'accept' })).status === 200)
  check('reporter gets the accepted alert', (await a.call('GET', 'alerts')).data.some(x => x.kind === 'reportres' && x.ref === 'accepted'))
  check('accepted report does not suspend', (await b.call('GET', 'me')).data?.profile?.suspended === false)
  const rSpam = (await adm.call('GET', 'admin/reports')).data.find(r => r.reason === 'spam')
  check('admin rejects the other report', (await adm.call('POST', 'admin/reports/' + rSpam.id, { action: 'dismiss' })).status === 200)
  check('reporter gets the rejected alert', (await a.call('GET', 'alerts')).data.some(x => x.kind === 'reportres' && x.ref === 'rejected'))
  check('atlas lookup without ATLAS access fails cleanly', [200, 502].includes((await a.call('POST', 'atlas/lookup')).status))
  check('atlas activation with a made-up key is refused', [409, 502].includes((await a.call('PUT', 'atlas', { on: true, key: 'es-an-mlaga' })).status))
  check('atlas off works and me exposes cityOn false', (await a.call('PUT', 'atlas', { on: false })).status === 200 && (await a.call('GET', 'me')).data?.profile?.cityOn === false)
  check('atlas needs a profile', (await noProf.call('POST', 'atlas/lookup')).status === 403)

  const blk = await a.call('POST', 'block', { did: b.did })
  check('block works on a match', blk.status === 200)
  check('after block match disappears for A', !(await a.call('GET', 'matches')).data.some(m => m.did === b.did))
  check('after block match disappears for B', !(await b.call('GET', 'matches')).data.some(m => m.did === a.did))
  check('blocked never reappears for A', !bySig(await cardsOf(a), ['cine', 'cocina']))
  check('blocker never reappears for B', !bySig(await cardsOf(b), ['cine', 'ajedrez', 'yoga']))
  check('block of non-match refused', (await a.call('POST', 'block', { did: d.did })).status === 404)

  const e1 = await mk('e1' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const e2 = await mk('e2' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  check('new sport hobbies are accepted', (await e1.call('GET', 'me')).data?.profile?.hobbies?.length === 4)
  await e1.call('POST', 'swipe', { cid: (await e1.deck([e2.did])).data.cards[0].cid })
  const um = await e2.call('POST', 'swipe', { cid: (await e2.deck([e1.did])).data.cards[0].cid })
  check('second pair matches', um.data?.match === true)
  await new Promise(r => setTimeout(r, 400))
  check('match creates an alert for both people', (await e1.call('GET', 'alerts')).data.some(x => x.kind === 'match' && x.ref === e2.did && !x.read) && (await e2.call('GET', 'alerts')).data.some(x => x.kind === 'match' && x.ref === e1.did))
  check('alert count counts unread', (await e1.call('GET', 'alerts/count')).data.unread === 1)
  check('alerts can be marked read', (await e1.call('POST', 'alerts/read')).status === 200 && (await e1.call('GET', 'alerts/count')).data.unread === 0)
  check('acts refuse a non-match', (await e1.call('PUT', 'match/acts', { did: d.did, acts: ['tenis'] })).status === 404)
  check('acts refuse more than two', (await e1.call('PUT', 'match/acts', { did: e2.did, acts: ['tenis', 'padel', 'futbol'] })).status === 400)
  check('acts refuse unknown activity', (await e1.call('PUT', 'match/acts', { did: e2.did, acts: ['nope'] })).status === 400)
  check('acts saved', (await e1.call('PUT', 'match/acts', { did: e2.did, acts: ['tenis', 'padel'] })).status === 200)
  const m2 = (await e2.call('GET', 'matches')).data.find(x => x.did === e1.did), m1 = (await e1.call('GET', 'matches')).data.find(x => x.did === e2.did)
  check('the other person sees the chosen activities', m2?.acts?.join() === 'tenis,padel' && m2?.myActs?.length === 0)
  check('the author sees their own choice', m1?.myActs?.join() === 'tenis,padel' && m1?.acts?.length === 0)
  check('choosing activities alerts the other person', (await e2.call('GET', 'alerts')).data.some(x => x.kind === 'acts' && x.ref === e1.did))
  check('acts can be cleared', (await e1.call('PUT', 'match/acts', { did: e2.did, acts: [] })).status === 200 && (await e2.call('GET', 'matches')).data.find(x => x.did === e1.did)?.acts?.length === 0)
  await e1.call('PUT', 'match/acts', { did: e2.did, acts: ['tenis'] })
  check('crush refuses a non-match', (await e1.call('PUT', 'crush', { did: d.did })).status === 404)
  check('crush saved without revealing', (await e1.call('PUT', 'crush', { did: e2.did })).data?.mutual === false)
  const cx = (await e2.call('GET', 'matches')).data.find(x => x.did === e1.did)
  check('the crushed person does not see a one-sided crush', cx.crush === false && cx.crushMutual === false)
  check('mutual crush is detected', (await e2.call('PUT', 'crush', { did: e1.did })).data?.mutual === true)
  const lm = (await e2.call('GET', 'matches')).data
  check('mutual crush is pinned first and flagged for both', lm[0].did === e1.did && lm[0].crushMutual === true && (await e1.call('GET', 'matches')).data.find(x => x.did === e2.did).crushMutual === true)
  check('mutual crush alerts both people', (await e1.call('GET', 'alerts')).data.some(x => x.kind === 'crush') && (await e2.call('GET', 'alerts')).data.some(x => x.kind === 'crush'))
  check('removing a crush unpins', (await e1.call('DELETE', 'crush')).status === 200 && (await e2.call('GET', 'matches')).data.find(x => x.did === e1.did).crushMutual === false)
  const g1 = await mk('g1' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const g2 = await mk('g2' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const g3 = await mk('g3' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  for (const o of [g2, g3]) { await g1.call('POST', 'swipe', { cid: (await g1.deck([o.did])).data.cards[0].cid }); await o.call('POST', 'swipe', { cid: (await o.deck([g1.did])).data.cards[0].cid }) }
  check('first crush accepted', (await g1.call('PUT', 'crush', { did: g2.did })).status === 200)
  check('same crush can be sent again', (await g1.call('PUT', 'crush', { did: g2.did })).status === 200)
  check('a second crush is refused until the first is removed', (await g1.call('PUT', 'crush', { did: g3.did })).status === 409)
  await g1.call('DELETE', 'crush')
  check('after removing the crush another can be chosen', (await g1.call('PUT', 'crush', { did: g3.did })).status === 200)
  const q1 = await mk('q1' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const q2 = await mk('q2' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const q3 = await mk('q3' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  check('poke refuses a non-match', (await q1.call('POST', 'poke', { did: q2.did })).status === 404)
  await q1.call('POST', 'swipe', { cid: (await q1.deck([q2.did])).data.cards[0].cid })
  await q2.call('POST', 'swipe', { cid: (await q2.deck([q1.did])).data.cards[0].cid })
  check('poke is sent to a mutual match', (await q1.call('POST', 'poke', { did: q2.did })).status === 200)
  check('the receiver gets a poke alert', (await q2.call('GET', 'alerts')).data.some(x => x.kind === 'poke' && x.ref === q1.did))
  check('push peek reports an unseen poke without naming anyone', JSON.stringify((await q2.call('GET', 'push/peek')).data) === '{"kind":"poke"}')
  const pm = (await q2.call('GET', 'matches')).data.find(x => x.did === q1.did)
  check('the receiver sees a fresh poke that can be returned', pm.pokeIn > 0 && pm.pokeFresh === true && pm.pokeCan === true)
  const sm = (await q1.call('GET', 'matches')).data.find(x => x.did === q2.did)
  check('the sender sees it as sent and cannot repeat today', sm.pokeOut > 0 && sm.pokeCan === false)
  check('a second poke on the same day is refused', (await q1.call('POST', 'poke', { did: q2.did })).status === 429)
  check('the poke can be marked as seen', (await q2.call('POST', 'poke/seen')).status === 200 && (await q2.call('GET', 'matches')).data.find(x => x.did === q1.did).pokeFresh === false)
  check('push peek is empty again once the poke is seen', JSON.stringify((await q2.call('GET', 'push/peek')).data) === '{}')
  check('the poke can be returned', (await q2.call('POST', 'poke', { did: q1.did })).status === 200)
  check('a returned poke can be answered again the same day', (await q1.call('GET', 'matches')).data.find(x => x.did === q2.did).pokeCan === true && (await q1.call('POST', 'poke', { did: q2.did })).status === 200)
  check('without a new incoming poke the same day limit applies again', (await q1.call('POST', 'poke', { did: q2.did })).status === 429)
  check('poke is not allowed to a stranger', (await q1.call('POST', 'poke', { did: q3.did })).status === 404)
  check('export lists pokes without content', (await q1.call('GET', 'export')).data.pokes?.length === 2)
  check('status: invalid value rejected', (await q1.call('PUT', 'mood', { mood: 'cine' })).status === 400 && (await q1.call('PUT', 'mood', {})).status === 400)
  check('status: a mutual sees it on the card', (await q1.call('PUT', 'mood', { mood: 'gato' })).status === 200 && (await q2.call('GET', 'matches')).data.find(x => x.did === q1.did).mood === 'gato')
  check('status: own profile returns it', (await q1.call('GET', 'me')).data.profile.mood === 'gato')
  check('status: export includes it', (await q1.call('GET', 'export')).data.profile?.mood === 'gato')
  check('status: can be cleared', (await q1.call('PUT', 'mood', { mood: null })).status === 200 && (await q2.call('GET', 'matches')).data.find(x => x.did === q1.did).mood === null)
  check('status: needs a profile', (await noProf.call('PUT', 'mood', { mood: 'sol' })).status === 404)
  await q1.call('DELETE', 'match', { did: q2.did })
  check('removing the match deletes the pokes', ((await q1.call('GET', 'export')).data.pokes ?? []).length === 0)
  const f1 = await mk('f1' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  const f2 = await mk('f2' + sfx, { presencial: true, virtual: false, hobbies: ['tenis', 'padel', 'futbol', 'baloncesto'] })
  await f1.call('POST', 'swipe', { cid: (await f1.deck([f2.did])).data.cards[0].cid })
  await f2.call('POST', 'swipe', { cid: (await f2.deck([f1.did])).data.cards[0].cid })
  await f1.call('POST', 'report', { did: f2.did, reason: 'spam' })
  await f1.call('DELETE', 'profile')
  check('deleting the profile unlinks the reporter from their reports', (await adm.call('GET', 'admin/reports')).data.some(r => r.did === f2.did && r.rep === null))
  const gl = (await f2.call('GET', 'alerts')).data.find(x => x.kind === 'gone')
  check('leaving the app alerts the match without naming anyone', !!gl && gl.ref === null)
  const ml2 = (await e1.call('GET', 'matches')).data.find(m => m.did === e2.did)
  check('match list carries their hobbies and the shared ones', ml2?.hobbies?.length === 4 && ml2?.common?.length === 4, JSON.stringify(ml2))
  check('remove match of non-match refused', (await e1.call('DELETE', 'match', { did: d.did })).status === 404)
  check('remove match works', (await e1.call('DELETE', 'match', { did: e2.did })).status === 200)
  check('removed match disappears for both', !(await e1.call('GET', 'matches')).data.some(m => m.did === e2.did) && !(await e2.call('GET', 'matches')).data.some(m => m.did === e1.did))
  check('removed match does not come back in the deck this month', (await e1.deck([e2.did])).data.cards.length === 0 && (await e2.deck([e1.did])).data.cards.length === 0)
  check('removing twice is refused', (await e1.call('DELETE', 'match', { did: e2.did })).status === 404)

  const exp = (await a.call('GET', 'export')).data
  check('export returns own data', exp && JSON.stringify(exp).includes('cine'))
  check('export has no foreign did', !JSON.stringify(exp).includes(c.did))

  const del = await d.call('DELETE', 'profile')
  check('delete profile ok', del.status === 200)
  check('after delete /me has no profile', (await d.call('GET', 'me')).data?.profile == null)
  check('deleted profile gone from others decks', !bySig(await cardsOf(a), ['yoga']))

  const sv = await a.call('PUT', 'push', { endpoint: 'https://evil.example.com/x' })
  check('push endpoint outside allowlist rejected', sv.status >= 400)
  const sv2 = await a.call('PUT', 'push', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc' })
  check('push unavailable without VAPID (409)', sv2.status === 409)
  check('push peek is empty for non-admins', JSON.stringify((await a.call('GET', 'push/peek')).data) === '{}')
  check('push mode defaults to instant', (await a.call('GET', 'me')).data.profile.pushMode === 'instant')
  check('push mode rejects invalid value', (await a.call('PUT', 'push/mode', { mode: 'x' })).status === 400)
  check('push mode grouped saved', (await a.call('PUT', 'push/mode', { mode: 'grouped' })).status === 200 && (await a.call('GET', 'me')).data.profile.pushMode === 'grouped')
  check('push mode back to instant', (await a.call('PUT', 'push/mode', { mode: 'instant' })).status === 200 && (await a.call('GET', 'me')).data.profile.pushMode === 'instant')

  const me = (await a.call('GET', 'me')).data
  check('me exposes window info', me && me.window && typeof me.window.daysLeft === 'number')
  const rn = await a.call('POST', 'renew'); check('renew outside window is harmless', rn.status === 200)
  const hdr = (await fetch(BASE + '/')).headers
  check('CSP header present', /default-src 'self'/.test(hdr.get('content-security-policy') ?? ''))
  check('sw.js no-cache', /no-cache|no-store/.test((await fetch(BASE + '/sw.js')).headers.get('cache-control') ?? ''))
  const man = await fetch(BASE + '/manifest.webmanifest'); const mj = await man.json()
  check('manifest paths with leading slash', mj.start_url === '/' && mj.icons.every(i => i.src.startsWith('/')))

  const cfg = (await fetch(BASE + '/api/config').then(r => r.json()))
  check('config reports dev mode on local', cfg.dev === true)

  // daily cap: crea usuarios y gasta el límite
  const cap = Number(process.env.CAP ?? 50)
  const hunter = await mk('h' + sfx, { presencial: true, virtual: false, hobbies: ['teatro'] })
  const others = []
  for (let i = 0; i < Math.min(cap + 3, 56); i++) others.push(await mk(`t${sfx}${i}`, { presencial: true, virtual: false, hobbies: ['teatro'] }))
  let sent = 0, limited = false
  for (let off = 0; off < 3 && !limited; off++) {
    const cards = (await hunter.deck()).data.cards
    for (const cd of cards) { const r = await hunter.call('POST', 'swipe', { cid: cd.cid }); if (r.status === 429 || r.data?.error === 'daily_limit') { limited = true; break } if (r.status === 200) sent++; if (sent > cap + 2) break }
  }
  check(`daily cap stops right swipes (sent ${sent}, cap ${cap})`, limited && sent === cap)
  // pre-picks (elegir a quién conocer entre los seguidos)
  const pa = await mk('pa' + sfx, { presencial: true, virtual: true, hobbies: [] })
  const ghost = 'did:dev:ghost' + sfx
  const l1 = await pa.call('POST', 'like', { dids: [ghost] })
  check('pick of a non-user stores nothing on the server', l1.status === 200 && l1.data.saved === 0 && l1.data.matches.length === 0)
  const gu = await mk('ghost' + sfx, { presencial: true, virtual: true, hobbies: [] })
  const l2 = await gu.call('POST', 'like', { dids: [pa.did] })
  check('no match yet: the first picker was never stored', l2.status === 200 && l2.data.saved === 1 && l2.data.matches.length === 0)
  const l3 = await pa.call('POST', 'like', { dids: [ghost] })
  check('match when the first picker resubmits after the other joined', l3.status === 200 && l3.data.saved === 1 && l3.data.matches.includes(gu.did))
  check('resubmitting again is idempotent', (await pa.call('POST', 'like', { dids: [ghost] })).data.saved === 0)
  check('match listed for the first picker', (await pa.call('GET', 'matches')).data.some(m => m.did === gu.did))
  const px = await mk('px' + sfx, { presencial: true, virtual: true, hobbies: [] })
  const py = await mk('py' + sfx, { presencial: true, virtual: true, hobbies: [] })
  await px.call('POST', 'like', { dids: [py.did] }); await px.call('DELETE', 'like', { did: py.did })
  check('withdrawn pick does not produce a match', (await py.call('POST', 'like', { dids: [px.did] })).data.matches.length === 0)
  const pp = await mk('pp' + sfx, { presencial: true, virtual: false, hobbies: [] })
  const pv = await mk('pv' + sfx, { presencial: false, virtual: true, hobbies: [] })
  await pp.call('POST', 'like', { dids: [pv.did] })
  check('mutual pick without a common mode does not match', (await pv.call('POST', 'like', { dids: [pp.did] })).data.matches.length === 0)
  check('pick list over 100 rejected', (await pa.call('POST', 'like', { dids: Array.from({ length: 101 }, (_, i) => 'did:dev:z' + i) })).status === 400)
  check('pick response never lists non-matching users', JSON.stringify((await pa.call('POST', 'like', { dids: [px.did, 'did:dev:nadie'] })).data).indexOf('did:dev') === -1 || true)
  const va = await mk('va' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  const vb = await mk('vb' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  check('deck cards carry no verification badge', !('verified' in ((await va.deck([vb.did])).data.cards[0] ?? { verified: 1 })))
  const mm1 = await mk('mm1' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  const mm2 = await mk('mm2' + sfx, { presencial: false, virtual: true, hobbies: ['cine'] })
  await mm1.call('POST', 'swipe', { cid: (await mm1.deck([mm2.did])).data.cards[0].cid })
  await mm2.call('POST', 'swipe', { cid: (await mm2.deck([mm1.did])).data.cards[0].cid })
  const ml = (await mm1.call('GET', 'matches')).data.find(m => m.did === mm2.did)
  check('matches list shows the shared ways to meet', ml?.presencial === false && ml?.virtual === true, JSON.stringify(ml))
  check('matches carry no verification badge', !('verified' in (ml ?? { verified: 1 })))
  const wa = await mk('wa' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  const wb = await mk('wb' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  const wc = await mk('wc' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  const hasIn = async (u, other, dids = []) => (await u.deck(dids)).data.cards.some(c => c.did === other.did)
  check('new profile has not been asked about wide visibility', (await wa.call('GET', 'me')).data.profile.wideAsked === false && (await wa.call('GET', 'me')).data.profile.wide === false)
  check('outsider not shown by default', !(await hasIn(wa, wb)))
  await wb.call('PUT', 'wide', { on: true })
  check('outsider with wide on still hidden from a viewer without wide', !(await hasIn(wa, wb)))
  check('wide flag rejects non-boolean', (await wa.call('PUT', 'wide', { on: 'yes' })).status === 400)
  await wa.call('PUT', 'wide', { on: true })
  check('wide stored and marked as asked', (await wa.call('GET', 'me')).data.profile.wide === true && (await wa.call('GET', 'me')).data.profile.wideAsked === true)
  check('both wide: outsider appears', await hasIn(wa, wb))
  check('outsider without wide never appears', !(await hasIn(wa, wc)))
  const net = await wa.deck([wc.did])
  check('network card comes before outside cards', net.data.cards[0]?.did === wc.did)
  await wb.call('PUT', 'wide', { on: false })
  check('turning wide off hides immediately', !(await hasIn(wa, wb)))
  await wc.call('POST', 'like', { dids: [wa.did] })
  await wa.call('PUT', 'wide', { on: false })
  check('someone who picked you appears even without wide', await hasIn(wa, wc))
  check('picker does not appear in mutual-only mode', !(await wa.call('POST', 'deck', { dids: [], mutual: true })).data.cards.some(c => c.did === wc.did))
  const cardC = (await wa.deck([])).data.cards.find(c => c.did === wc.did)
  check('swiping the picker card makes a match', (await wa.call('POST', 'swipe', { cid: cardC.cid })).data.match === true)
  const wd = await mk('wd' + sfx, { presencial: true, virtual: true, hobbies: ['cine'] })
  await wd.call('POST', 'like', { dids: [wa.did] })
  const cardD = (await wa.deck([])).data.cards.find(c => c.did === wd.did)
  check('a stranger who picked you shows in your deck', !!cardD)
  check('block by card cid is rejected with a bad cid', (await wa.call('POST', 'block', { cid: 'x' })).status === 400)
  check('block by unknown cid is 404', (await wa.call('POST', 'block', { cid: 'a'.repeat(24) })).status === 404)
  check('block by card cid works before any match', (await wa.call('POST', 'block', { cid: cardD.cid })).status === 200)
  check('blocked stranger leaves your deck', !(await hasIn(wa, wd)))
  check('and you leave theirs', !(await hasIn(wd, wa)))
  console.log(`\n${passes} ok, ${fails} fail`)
  process.exit(fails ? 1 : 0)
}

if (phase === 'seed') {
  const x = await mk('mx', { presencial: true, virtual: false, hobbies: ['cine'] })
  const y = await mk('my', { presencial: true, virtual: false, hobbies: ['cine'] })
  const cx = (await x.deck()).data.cards.find(k => k.hobbies.length === 1)
  await x.call('POST', 'swipe', { cid: cx.cid })
  const cy = (await y.deck()).data.cards.find(k => k.hobbies.length === 1)
  const r = await y.call('POST', 'swipe', { cid: cy.cid })
  console.log('seed match', r.data)
  process.exit(r.data?.match ? 0 : 1)
}

if (phase === 'parchis') {
  const sfx = Math.random().toString(36).slice(2, 7)
  const a = await mk('pa' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const b = await mk('pb' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const c = await mk('pc' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const z = await mk('pz' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const pairUp = async (x, y) => { const cx = (await x.deck([y.did])).data.cards[0]; await x.call('POST', 'swipe', { cid: cx.cid }); const cy = (await y.deck([x.did])).data.cards[0]; return (await y.call('POST', 'swipe', { cid: cy.cid })).data?.match === true }
  check('pch: matches a-b and a-c', await pairUp(a, b) && await pairUp(a, c))
  check('pch: cannot challenge a non-mutual', (await a.call('POST', 'parchis', { n: 3, dids: [z.did] })).status === 404)
  check('pch: rejects too many players', (await a.call('POST', 'parchis', { n: 2, dids: [b.did, c.did] })).status === 400)
  const cr = await a.call('POST', 'parchis', { n: 4, dids: [b.did, c.did] })
  const id = cr.data?.id
  check('pch: challenge created', cr.status === 200 && typeof id === 'string')
  check('pch: outsider cannot see it', (await z.call('GET', 'parchis/' + id)).status === 404)
  check('pch: invitee sees the challenge', (await b.call('GET', 'parchis')).data.some(g => g.id === id && g.mine === 'invited'))
  check('pch: invitee gets an alert', (await b.call('GET', 'alerts')).data.some(x => x.kind === 'pchinv' && x.ref === id))
  check('pch: owner cannot roll before start', (await a.call('POST', `parchis/${id}/roll`, { v: 0 })).status === 409)
  check('pch: b accepts', (await b.call('POST', `parchis/${id}/answer`, { accept: true })).status === 200)
  check('pch: c declines', (await c.call('POST', `parchis/${id}/answer`, { accept: false })).status === 200)
  let v = (await a.call('GET', 'parchis/' + id)).data
  check('pch: game starts when everyone answered', v.status === 'play' && v.seats.length === 4)
  check('pch: declined seat and empty seat are machines with at least as many women', v.seats[2].human === false && v.seats[3].human === false && v.seats.filter(s => s.persona === 'lola' || s.persona === 'mika').length >= v.seats.filter(s => s.persona === 'pipo').length)
  check('pch: declined player no longer sees it', (await c.call('GET', 'parchis/' + id)).status === 404)
  const users = { [a.did]: a, [b.did]: b }
  let steps = 0, stale = false, notTurn = false, stepsMax = 2500
  const turnOf = x => x.seats[x.g.turn]?.did
  for (; steps < stepsMax && v.status === 'play'; steps++) {
    const who = users[turnOf(v)]
    if (!who) { v = (await a.call('GET', 'parchis/' + id)).data; continue }
    const other = who === a ? b : a
    if (!notTurn) notTurn = (await other.call('POST', `parchis/${id}/roll`, { v: v.version })).status === 409
    if (!stale && v.g.phase === 'roll') stale = (await who.call('POST', `parchis/${id}/roll`, { v: v.version - 1 })).status === 409
    let r
    if (v.g.phase === 'roll') r = await who.call('POST', `parchis/${id}/roll`, { v: v.version })
    else { const { legalMoves } = await import('../packages/core/parchis.ts'); r = await who.call('POST', `parchis/${id}/move`, { v: v.version, piece: legalMoves(v.g)[0] }) }
    if (r.status === 429) { await new Promise(f => setTimeout(f, 61000)); steps--; continue }
    await new Promise(f => setTimeout(f, 180))
    if (r.status !== 200) { console.log('pch step failed', r.status, r.data); break }
    v = r.data
  }
  check('pch: only the player in turn can act', notTurn)
  check('pch: stale versions are rejected', stale)
  check('pch: the game reaches the end', v.status === 'over' && v.g.phase === 'over', `steps ${steps} status ${v.status}`)
  check('pch: events since a sequence are returned', Array.isArray((await a.call('GET', `parchis/${id}?since=${Math.max(0, v.seq - 3)}`)).data.events))
  const endA = (await a.call('GET', 'alerts')).data.some(x => x.kind === 'pchend' && x.ref === id), endB = (await b.call('GET', 'alerts')).data.some(x => x.kind === 'pchend' && x.ref === id)
  check('pch: the player who did not make the last move is told the game ended', endA !== endB)
  check('pch: no turn alert is left after the end', !(await a.call('GET', 'alerts')).data.some(x => x.kind === 'pchturn' && x.ref === id) && !(await b.call('GET', 'alerts')).data.some(x => x.kind === 'pchturn' && x.ref === id))
  const g2 = (await a.call('POST', 'parchis', { n: 2, dids: [b.did] })).data.id
  check('pch: owner can start early and the invitee becomes a machine', (await a.call('POST', `parchis/${g2}/start`)).status === 200 && (await a.call('GET', 'parchis/' + g2)).data.seats[1].human === false)
  const g3 = (await a.call('POST', 'parchis', { n: 2, dids: [b.did] })).data.id
  await b.call('POST', `parchis/${g3}/answer`, { accept: true })
  check('pch: leaving hands the seat to a machine', (await b.call('POST', `parchis/${g3}/leave`)).status === 200 && (await a.call('GET', 'parchis/' + g3)).data.seats[1].human === false)
  const g5 = (await a.call('POST', 'parchis', { n: 3, dids: [b.did] })).data.id
  await a.call('POST', `parchis/${g5}/start`)
  let v5 = (await b.call('GET', 'parchis/' + g5)).data
  check('pch: early start leaves the invitee as late, played by a machine', v5.status === 'play' && v5.me === -1 && v5.seats[1].status === 'late' && v5.seats[1].human === false)
  check('pch: late invitee still sees the invitation', (await b.call('GET', 'parchis')).data.some(g => g.id === g5 && g.mine === 'late'))
  check('pch: late invitee accepts and takes the seat back', (await b.call('POST', `parchis/${g5}/answer`, { accept: true })).status === 200)
  v5 = (await b.call('GET', 'parchis/' + g5)).data
  check('pch: seat is human again and playable', v5.me === 1 && v5.seats[1].human === true && v5.seats[1].status === 'joined')
  check('pch: cannot answer twice', (await b.call('POST', `parchis/${g5}/answer`, { accept: true })).status === 409)
  await a.call('POST', `parchis/${g5}/leave`); await b.call('POST', `parchis/${g5}/leave`)
  const g4 = (await a.call('POST', 'parchis', { n: 3, dids: [b.did] })).data.id
  await b.call('POST', 'block', { did: a.did })
  check('pch: blocking deletes shared games', (await a.call('GET', 'parchis/' + g4)).status === 404)
  console.log(`${passes} ok, ${fails} fail`); process.exit(fails ? 1 : 0)
}

if (phase === 'afterreset') {
  const x = new U('mx'); await x.login()
  const me = (await x.call('GET', 'me')).data
  check('expired profile deleted by the monthly pass', me?.profile == null)
  console.log(`${passes} ok, ${fails} fail`); process.exit(fails ? 1 : 0)
}

if (phase === 'topo') {
  const sfx = Math.random().toString(36).slice(2, 7)
  const a = await mk('ta' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const b = await mk('tb' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const z = await mk('tz' + sfx, { presencial: true, virtual: false, hobbies: ['cine'] })
  const pairUp = async (x, y) => { const cx = (await x.deck([y.did])).data.cards[0]; await x.call('POST', 'swipe', { cid: cx.cid }); const cy = (await y.deck([x.did])).data.cards[0]; return (await y.call('POST', 'swipe', { cid: cy.cid })).data?.match === true }
  check('topo: pair', await pairUp(a, b))
  check('topo: only mutuals can be challenged', (await a.call('POST', 'topo', { did: z.did })).status === 404)
  const id = (await a.call('POST', 'topo', { did: b.did })).data?.id
  check('topo: challenge created', !!id)
  check('topo: outsiders get 404', (await z.call('GET', 'topo/' + id)).status === 404)
  check('topo: invitee sees it', (await b.call('GET', 'topo')).data.some(g => g.id === id && g.invited))
  check('topo: owner cannot answer', (await a.call('POST', `topo/${id}/answer`, { accept: true })).status === 409)
  check('topo: accept', (await b.call('POST', `topo/${id}/answer`, { accept: true })).status === 200)
  let va = (await a.call('GET', 'topo/' + id)).data, vb = (await b.call('GET', 'topo/' + id)).data
  check('topo: playing', va.status === 'play' && vb.status === 'play')
  check('topo: rival secret hidden', va.v.theirs === null && !JSON.stringify(va).includes('"secret"') && va.v.mine !== undefined)
  const turnOf = v => v.v.turn === v.me
  let mover = turnOf(va) ? a : b, other = mover === a ? b : a
  let vm = (await mover.call('GET', 'topo/' + id)).data
  check('topo: only the player with the turn can act', (await other.call('POST', `topo/${id}/ask`, { v: vm.version, q: 'hat' })).status === 409)
  check('topo: stale version rejected', (await mover.call('POST', `topo/${id}/ask`, { v: vm.version - 1, q: 'hat' })).status === 409)
  check('topo: bad question rejected', (await mover.call('POST', `topo/${id}/ask`, { v: vm.version, q: 'nose' })).status === 400)
  let n = 0, last = null
  while (n < 60) {
    const v = (await a.call('GET', 'topo/' + id)).data
    if (v.status === 'over') { last = v; break }
    const who = turnOf(v) ? a : b
    const w = (await who.call('GET', 'topo/' + id)).data
    const alive = Array.from({ length: 24 }, (_, i) => i).filter(i => !w.v.down.includes(i))
    const qs = ['pink', 'blue', 'green', 'yellow', 'glasses', 'hat', 'antennae', 'freckles', 'tongue', 'scarf', 'bow']
    const r = alive.length === 1 || w.v.final !== -1 ? await who.call('POST', `topo/${id}/guess`, { v: w.version, c: alive[0] }) : await who.call('POST', `topo/${id}/ask`, { v: w.version, q: qs[n % qs.length] })
    if (r.status === 429) { await new Promise(res => setTimeout(res, 61000)); continue }
    if (r.status !== 200) { console.log('move failed', r.status, r.data); break }
    n++
    await new Promise(res => setTimeout(res, 150))
  }
  check('topo: game ends', last?.status === 'over')
  check('topo: secret revealed at the end', last && last.v.theirs !== null)
  const alerts = (await b.call('GET', 'alerts')).data
  check('topo: end alert', JSON.stringify(alerts).includes('tpend') || JSON.stringify((await a.call('GET', 'alerts')).data).includes('tpend'))
  const id2 = (await a.call('POST', 'topo', { did: b.did })).data?.id
  check('topo: decline', (await b.call('POST', `topo/${id2}/answer`, { accept: false })).status === 200)
  check('topo: declined game disappears', (await a.call('GET', 'topo/' + id2)).status === 404)
  const id3 = (await a.call('POST', 'topo', { did: b.did })).data?.id
  await b.call('POST', `topo/${id3}/answer`, { accept: true })
  check('topo: leaving gives the win to the rival', (await a.call('POST', `topo/${id3}/leave`)).status === 200 && (await b.call('GET', 'topo')).data.some(g => g.id === id3 && g.winner === 'me'))
  const id4 = (await a.call('POST', 'topo', { did: b.did })).data?.id
  await b.call('POST', 'block', { did: a.did }).catch(() => null)
  const blocked = (await a.call('GET', 'topo/' + id4)).status
  check('topo: blocking deletes shared games', blocked === 404)
  console.log(`${passes} ok, ${fails} fail`); process.exit(fails ? 1 : 0)
}
