import { useEffect, useRef, useState } from 'react'
import { reducedMotion, storage, useApp, Icon } from './app.tsx'
import { CAST, GROUPS, N, ask, botPlay, guess, isGame, newGame, other, view, type Game, type Move, type Persona, type Question, type View } from '../../../packages/core/topo.ts'
import { startTheme, stopTheme } from './music.ts'
import { playGame, playTopo, setSoundEnabled, soundEnabled } from './sound.ts'
import { buttonUrl } from './tapizart.ts'
import { useFullscreen } from './fullscreen.ts'
import { SPRITE_URL } from './parchisart.ts'
import { creatureUrl } from './topoart.ts'
import type { Key } from '../../../packages/i18n/index.ts'

export interface TopoNetView { id: string; status: string; me: 0 | 1; v: View; version: number }
export interface TopoNet { view: TopoNetView; rival: string; avatar?: string; act: (path: 'ask' | 'guess', body: Record<string, unknown>) => Promise<boolean>; onLeave: () => void; onRematch?: () => void; onQuit?: () => void }

interface Saved { v: 1; persona: Persona; g: Game }
const KEY = 'topo'
const NAMES: Record<Persona, string> = { pipo: 'Pipo', mika: 'Mika', lola: 'Lola' }
const BOT_SPRITE: Record<Persona, number> = { lola: 1, pipo: 2, mika: 3 }
const LEVEL: Persona[] = ['pipo', 'mika', 'lola']
const BOT_MS = 1800
const TIP_MS = 4500
const FLIP_MS = 45
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 4294967296

const read = (): Saved | null => { try { const x = JSON.parse(storage.get(KEY) ?? 'null') as Saved; return x && x.v === 1 && LEVEL.includes(x.persona) && isGame(x.g) ? x : null } catch { return null } }
const write = (s: Saved | null) => { try { storage.set(KEY, s ? JSON.stringify(s) : '') } catch {} }

export default function Topo({ net }: { net?: TopoNet } = {}) {
  const { t } = useApp()
  const fsx = useFullscreen()
  const online = !!net
  const saved = useRef<Saved | null>(online ? null : read())
  const [persona, setPersona] = useState<Persona>(saved.current?.persona ?? 'mika')
  const [g, setG] = useState<Game | null>(saved.current?.g ?? null)
  const [started, setStarted] = useState(false)
  const [group, setGroup] = useState<string | null>(null)
  const [magic, setMagic] = useState(() => !reducedMotion())
  useEffect(() => { if (!magic) return; const a = setTimeout(() => playGame('magic'), 80), b = setTimeout(() => setMagic(false), 1500); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const [confirm, setConfirm] = useState<number | null>(null)
  const [help, setHelp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [paused, setPaused] = useState(false)
  const [quitAsk, setQuitAsk] = useState(false)
  const [bub, setBub] = useState<{ who: 'me' | 'them'; text: string; stay?: boolean; n: number } | null>(null)
  const bubTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const bubN = useRef(0)
  const [sound, setSound] = useState(soundEnabled())
  const [fresh, setFresh] = useState<number[]>([])
  const botTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const prevDown = useRef<number[]>([])
  const prevMoves = useRef(0)

  const vw: View | null = net ? net.view.v : g ? view(g, 0) : null
  const rivalName = net ? net.rival || t('someone') : NAMES[persona]
  const over = !!vw && vw.winner !== -1
  const me = vw?.me ?? 0
  const myTurn = !!vw && started && !over && !paused && vw.turn === me && !busy
  const mustGuess = !!vw && vw.final !== -1 && vw.final !== me && !over
  const resumable = !online && !!g && g.winner === -1

  const qText = (q: Question) => t(`tpQ_${q}` as Key)
  const yn = (yes: boolean | undefined) => (yes ? t('tpYes') : t('tpNo'))
  const describe = (m: Move, mine: boolean): string => {
    const who = mine ? '' : rivalName
    if (m.k === 'miss') return mine ? t('tpYouMissed') : t('tpTheyMissed', { name: who })
    if (m.k === 'ask') return mine ? t('tpAsked', { q: qText(m.q!), a: yn(m.yes) }) : t('tpTheyAsked', { name: who, q: qText(m.q!), a: yn(m.yes) })
    const c = CAST[m.c!]!.name
    if (mine) return m.yes ? t('tpYouRight', { c }) : t('tpYouWrong', { c })
    return m.yes ? t('tpTheyRight', { name: who, c }) : t('tpTheyWrong', { name: who, c })
  }
  const endText = (v: View) => (v.winner === 2 ? t('tpDraw') : v.winner === v.me ? t('tpWin') : t('tpLose', { name: rivalName }))
  const lastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const say = (who: 'me' | 'them', text: string, stay = false) => {
    clearTimeout(bubTimer.current)
    const n = ++bubN.current
    setBub({ who, text, stay, n })
    if (!stay) bubTimer.current = setTimeout(() => setBub(b => (b && b.n === n ? null : b)), TIP_MS)
  }
  const turnText = (v: View) => (v.winner !== -1 ? endText(v) : v.turn !== v.me ? t('tpWait', { name: rivalName }) : v.final !== -1 && v.final !== v.me ? t('tpLast') : t('tpYourTurn'))

  useEffect(() => {
    if (!vw) return
    const newDown = vw.down.filter(i => !prevDown.current.includes(i))
    const newMoves = vw.moves.slice(prevMoves.current)
    prevDown.current = vw.down
    prevMoves.current = vw.moves.length
    if (newMoves.length) {
      const last = newMoves[newMoves.length - 1]!
      if (started) {
        const mine = last.p === vw.me
        if (vw.winner !== -1) playTopo(vw.winner === 2 ? 'draw' : vw.winner === vw.me ? 'win' : 'lose')
        else if (last.k === 'ask') playTopo(mine ? (last.yes ? 'yes' : 'no') : (last.yes ? 'ryes' : 'rno'))
        else if (last.k === 'guess') playTopo(mine ? (last.yes ? 'right' : 'wrong') : (last.yes ? 'rright' : 'rwrong'))
        else playTopo(mine ? 'no' : 'rmiss')
        if (vw.winner === -1) {
          say(mine ? 'me' : 'them', mine ? `${t('pchYou')}: ${describe(last, true)}` : describe(last, false))
          if (!mine && vw.final !== -1 && vw.final !== vw.me) { clearTimeout(lastTimer.current); lastTimer.current = setTimeout(() => say('me', t('tpLast'), true), 2600) }
        }
      }
    }
    if (newDown.length && started) {
      setFresh(newDown)
      if (!reducedMotion()) newDown.slice(0, 10).forEach((_, i) => setTimeout(() => playTopo('flip', i), 160 + i * FLIP_MS))
      const id = setTimeout(() => setFresh([]), 400 + newDown.length * FLIP_MS)
      return () => clearTimeout(id)
    }
  }, [vw?.moves.length, vw?.down.length, vw?.winner, vw?.turn, started])

  useEffect(() => {
    if (online || !g || !started || paused || g.winner !== -1 || g.turn !== 1) return
    botTimer.current = setTimeout(() => {
      const next = botPlay(g, 1, persona, rand)
      setG(next)
      write(next.winner === -1 ? { v: 1, persona, g: next } : null)
    }, reducedMotion() ? 1200 : BOT_MS)
    return () => clearTimeout(botTimer.current)
  }, [g, started, online, persona, paused])

  useEffect(() => () => { clearTimeout(botTimer.current); clearTimeout(bubTimer.current); clearTimeout(lastTimer.current); stopTheme() }, [])
  useEffect(() => { if (over) { clearTimeout(lastTimer.current); setBub(null) } }, [over])
  useEffect(() => { if (over) stopTheme() }, [over])
  useEffect(() => {
    if (!started || over) return
    const root = document.documentElement, el = document.querySelector('.tp .tp-frame')
    root.classList.add('gamelock')
    const stop = (e: Event) => { if (e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', stop, { passive: false })
    return () => { root.classList.remove('gamelock'); el?.removeEventListener('touchmove', stop) }
  }, [started, over])

  const begin = (fresh: boolean) => {
    let x = g
    if (!online && (fresh || !x)) { x = newGame(rand); setG(x); write({ v: 1, persona, g: x }); prevDown.current = []; prevMoves.current = 0 }
    setStarted(true)
    setTimeout(() => { const sec = document.querySelector('.tp'); if (sec) scrollTo({ top: sec.getBoundingClientRect().top + scrollY - 8, behavior: reducedMotion() ? 'auto' : 'smooth' }) }, 60)
    if (soundEnabled() && !(x && x.winner !== -1) && !(net && net.view.v.winner !== -1)) startTheme()
    playTopo('pick')
    const v0 = online ? net!.view.v : x ? view(x, 0) : null
    if (v0 && v0.winner === -1) {
      if (v0.final !== -1 && v0.final !== v0.me) say('me', t('tpLast'), true)
      else if (v0.turn === v0.me) say('me', t('tpYourTurn'))
      else if (online) say('them', t('tpWait', { name: rivalName }))
    }
  }

  const act = async (kind: 'ask' | 'guess', arg: Question | number) => {
    if (!myTurn) return
    setGroup(null); setConfirm(null); setBub(null)
    playTopo(kind === 'ask' ? 'ask' : 'pick')
    if (net) {
      setBusy(true)
      try { await net.act(kind, kind === 'ask' ? { q: arg } : { c: arg }) } finally { setBusy(false) }
      return
    }
    if (!g) return
    const next = kind === 'ask' ? ask(g, 0, arg as Question) : guess(g, 0, arg as number)
    setG(next)
    write(next.winner === -1 ? { v: 1, persona, g: next } : null)
  }

  const toggleSound = () => { const v = !sound; setSound(v); setSoundEnabled(v); if (!started || over || paused) return; if (v) startTheme(); else stopTheme() }
  const togglePause = () => { if (!started || over) return; setQuitAsk(false); if (paused) { setPaused(false); if (soundEnabled()) startTheme() } else { setPaused(true); setGroup(null); setConfirm(null); stopTheme() } }
  const quit = () => { if (net) { if (!quitAsk) { setQuitAsk(true); return } setPaused(false); setQuitAsk(false); net.onQuit ? net.onQuit() : net.onLeave(); return } setPaused(false); restart() }
  const restart = () => { if (net) { net.onLeave(); return } clearTimeout(botTimer.current); clearTimeout(lastTimer.current); setBub(null); write(null); saved.current = null; setG(null); setStarted(false); stopTheme(); prevDown.current = []; prevMoves.current = 0 }
  const rematch = () => { if (net) { net.onRematch ? net.onRematch() : net.onLeave(); return } begin(true) }

  const left = vw ? N - vw.down.length : N
  const rivalLeft = vw ? vw.rivalLeft : N
  const theirs = vw?.theirs ?? null
  const cards = Array.from({ length: N }, (_, i) => i)
  const tipShown = !!bub && started && !over && !paused && confirm === null && !help

  return (
    <section ref={fsx.ref as React.RefObject<HTMLElement>} className={`g2048 pch tp${fsx.fs ? ' fs' : ''}${started && sound && !over && !paused ? ' live' : ''}${paused ? ' paused' : ''}${magic ? ' magic' : ''}`} aria-label={t('tpTitle')}>
      <div className="g-top tp-top">
        <h2 className="sr">{t('tpTitle')}</h2>
        <ul className="p-seats tp-seats" aria-label={t('pchPlayers')}>
          <li className={started && vw && !over && vw.turn === me ? 'on' : ''} style={{ ['--tc' as string]: '#ff8fc4' }}>
            <img src={vw ? creatureUrl(vw.mine) : SPRITE_URL[0]} alt="" /><span>{t('pchYou')}</span><b aria-label={t('tpLeft', { n: left })}>{left}</b>
          </li>
          <li className={started && vw && !over && vw.turn !== me ? 'on' : ''} style={{ ['--tc' as string]: '#6fb6ff' }}>
            {net ? (net.avatar ? <img src={net.avatar} alt="" className="tp-ava" /> : <img src={SPRITE_URL[1]} alt="" />) : <img src={SPRITE_URL[BOT_SPRITE[persona]]} alt="" />}
            <span>{rivalName}</span><b aria-label={t('tpLeft', { n: rivalLeft })}>{rivalLeft}</b>
          </li>
        </ul>
        <div className="tp-icons">
          <button type="button" className="g-ico" disabled={!started || over} aria-label={paused ? t('gameResume') : t('gamePause')} title={paused ? t('gameResume') : t('gamePause')} onClick={togglePause}><img src={buttonUrl(paused ? 'play' : 'pause', paused, !started || over)} alt="" /></button>
          <button type="button" className="g-ico" aria-label={online ? t('pchGames') : t('pchNewGame')} title={online ? t('pchGames') : t('pchNewGame')} disabled={!online && !started} onClick={restart}><img src={buttonUrl('newg', false, !online && !started)} alt="" /></button>
          <button type="button" className="g-ico" aria-label={t('tpRulesTitle')} title={t('tpRulesTitle')} onClick={() => setHelp(h => !h)}><img src={buttonUrl('help', help, false)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={fsx.fs} aria-label={t(fsx.fs ? 'fsExit' : 'fsEnter')} title={t(fsx.fs ? 'fsExit' : 'fsEnter')} onClick={fsx.toggle}><img src={buttonUrl(fsx.fs ? 'unfull' : 'full', fsx.fs, false)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={sound} aria-label={t('gameSound')} title={t('gameSound')} onClick={toggleSound}><img src={buttonUrl(sound ? 'sound' : 'mute', sound, false)} alt="" /></button>
        </div>
      </div>
      <div className="g-frame p-frame tp-frame">
        {magic && <div className="g-magic" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ ['--a' as string]: (k * 360 / 14) + 'deg', ['--r' as string]: (80 + (k % 3) * 30) + 'px', ['--d' as string]: (k % 4) * 60 + 'ms' }} />)}</div>}
        <div className="tp-grid" role="group" aria-label={t('tpBoard')}>
          {cards.map(i => {
            const down = !!vw && vw.down.includes(i)
            const can = myTurn && !down
            const reveal = over && theirs === i
            const k = fresh.indexOf(i)
            return <button key={i} type="button" className={`tp-card${down ? ' down' : ''}${reveal ? ' reveal' : ''}`} style={k >= 0 ? { ['--d' as string]: `${k * FLIP_MS}ms` } : undefined}
              disabled={!can} aria-label={`${CAST[i]!.name}${down ? `, ${t('tpDown')}` : ''}${reveal ? `, ${t('tpTheirs')}` : ''}`} onClick={() => { if (can) { setConfirm(i); playTopo('pick') } }}>
              <span className="tp-face"><img src={creatureUrl(i)} alt="" draggable={false} /></span>
              <span className="tp-back" aria-hidden="true" />
            </button>
          })}
          <div className="tp-card tp-mine" aria-label={vw ? `${t('tpMine')}: ${CAST[vw.mine]!.name}` : t('tpMine')} role="img">
            <span className="tp-face">{vw && <img src={creatureUrl(vw.mine)} alt="" />}</span>
            <small aria-hidden="true">{t('pchYou')}</small>
          </div>
        </div>
        <p className={`tp-tip them${tipShown && bub!.who === 'them' ? ' on' : ''}`} role="status" aria-live="polite" onClick={() => setBub(null)}>{bub?.who === 'them' && <span>{bub.text}</span>}</p>
        <p className={`tp-tip me${tipShown && bub!.who === 'me' ? ' on' : ''}`} role="status" aria-live="polite" onClick={() => setBub(null)}>{bub?.who === 'me' && <span>{bub.text}</span>}</p>
        {online && started && !paused && !over && !!vw && vw.turn !== me && <div className="g-glass g-wait" role="status"><p><b>{t('waitOpp')}</b></p><small>{t('waitOppHint')}</small></div>}
        {started && paused && !over && <div className="g-glass" role="group" aria-labelledby="tp-pause-t">
          <img src={creatureUrl(14)} alt="" />
          <p id="tp-pause-t"><b>{t('gamePause')}</b></p>
          {quitAsk && <p className="g-small" role="alert">{t('tpLeaveConfirm')}</p>}
          <div className="g-endbtns">
            <button type="button" className="g-play" autoFocus onClick={togglePause}>{t('gameResume')}</button>
            <button type="button" className="g-play alt" onClick={quit}>{t('gameQuit')}</button>
          </div>
        </div>}
        {!started && <div className="g-glass p-intro tp-intro" role="group" aria-labelledby="tp-intro-t">
          <img src={creatureUrl(14)} alt="" />
          <p id="tp-intro-t">{online ? (over ? endText(vw!) : t('tpOnlineIntro', { name: rivalName })) : resumable ? t('tpIntroSaved') : t('tpIntro')}</p>
          {online ? <button type="button" className="g-play" onClick={() => begin(false)}>{t('gamePlay')}</button> : resumable ? <div className="g-endbtns">
            <button type="button" className="g-play" onClick={() => begin(false)}>{t('gameResume')}</button>
            <button type="button" className="g-play alt" onClick={() => { write(null); saved.current = null; setG(null) }}>{t('pchNewGame')}</button>
          </div> : <>
            <div className="p-count tp-level" role="radiogroup" aria-label={t('tpLevel')}>
              {LEVEL.map(p => <button key={p} type="button" role="radio" aria-checked={persona === p} className={persona === p ? 'on' : ''} onClick={() => { setPersona(p); playTopo('pick') }}>
                <img src={SPRITE_URL[BOT_SPRITE[p]]} alt="" /><span>{NAMES[p]}</span><small>{t(`tpLevel_${p}` as Key)}</small>
              </button>)}
            </div>
            <button type="button" className="g-play" onClick={() => begin(true)}>{t('gamePlay')}</button>
          </>}
        </div>}
        {confirm !== null && <div className="g-glass tp-confirm" role="alertdialog" aria-labelledby="tp-c-t">
          <img src={creatureUrl(confirm)} alt="" />
          <p id="tp-c-t"><b>{t('tpGuessQ', { name: CAST[confirm]!.name })}</b></p>
          <p className="g-small">{t('tpGuessHint')}</p>
          <div className="g-endbtns">
            <button type="button" className="g-play" autoFocus onClick={() => void act('guess', confirm)}>{t('tpGuessYes')}</button>
            <button type="button" className="g-play alt" onClick={() => setConfirm(null)}>{t('cancel')}</button>
          </div>
        </div>}
        {started && over && vw && <div className="g-glass" role="alertdialog" aria-labelledby="tp-end-t">
          {theirs !== null && <img src={creatureUrl(theirs)} alt="" />}
          <p id="tp-end-t"><b>{endText(vw)}</b></p>
          {theirs !== null && <p className="g-small">{t('tpWas', { name: rivalName, c: CAST[theirs]!.name })}</p>}
          <div className="g-endbtns">
            <button type="button" className="g-play" autoFocus onClick={rematch}>{t('tpRematch')}</button>
            {online ? <button type="button" className="g-play alt" onClick={restart}>{t('pchGames')}</button> : <button type="button" className="g-play alt g-x" onClick={restart} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>}
          </div>
        </div>}
        {help && <div className="g-glass p-help" role="dialog" aria-labelledby="tp-help-t">
          <p id="tp-help-t"><b>{t('tpRulesTitle')}</b></p>
          <p className="g-small">{t('tpRules')}</p>
          <p className="g-small">{t('tpRulesBots')}</p>
          <button type="button" className="g-play alt g-x" autoFocus onClick={() => setHelp(false)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
        </div>}
      </div>
      <div className="tp-bar" role="group" aria-label={t('tpAskLabel')}>
        {group === null ? GROUPS.map(gr => <button key={gr.id} type="button" className="tp-q" disabled={!myTurn || mustGuess} onClick={() => { setGroup(gr.id); playTopo('pick') }}>
          <span className={`tp-gi tp-gi-${gr.id}`} aria-hidden="true" />{t(`tpG_${gr.id}` as Key)}
        </button>) : <>
          <button type="button" className="tp-q tp-backq" aria-label={t('tpBack')} onClick={() => setGroup(null)}>‹</button>
          {GROUPS.find(x => x.id === group)!.qs.map(q => <button key={q} type="button" className={`tp-q tp-opt tp-o-${q}`} aria-label={qText(q)} disabled={!myTurn || mustGuess} onClick={() => void act('ask', q)}>
            <span className={`tp-sw tp-sw-${q}`} aria-hidden="true" />{t(`tpS_${q}` as Key)}
          </button>)}
        </>}
      </div>
    </section>
  )
}

export const topoOther = other
