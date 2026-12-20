import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react'
import { reducedMotion, storage, useApp, Icon } from './app.tsx'
import { GOAL, SIZE, canMove, maxTile, move, newGame, parseBest, parseSaved, spawn, type Board, type Dir, type Saved } from './game2048.ts'
import { startTheme, stopTheme } from './music.ts'
import { playGame, setSoundEnabled, soundEnabled } from './sound.ts'
import { useFullscreen } from './fullscreen.ts'
import { GRID, buttonUrl, numUrl, tileUrl, worldUrl } from './tapizart.ts'
import gatoUrl from './img/gato.png'
import solUrl from './img/sol.png'

interface Tile { id: number; v: number; i: number; kind?: 'new' | 'pop' }
interface Spark { key: number; i: number; dx: number; dy: number; c: number }

const KEY = 'g2048'
const KEY_BEST = 'g2048best'
const SLIDE_MS = 130
const SWIPE_PX = 28
const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right' }
const level = (v: number) => Math.max(0, Math.round(Math.log2(Math.max(4, v))) - 2)

const read = (): Saved => parseSaved(storage.get(KEY)) ?? newGame()
const save = (s: Saved) => { try { storage.set(KEY, JSON.stringify(s)) } catch {} }
const dq = () => { try { return matchMedia('(prefers-color-scheme: dark)') } catch { return null } }
function useDark() {
  const [d, setD] = useState(() => !!dq()?.matches)
  useEffect(() => { const m = dq(); if (!m) return; const f = () => setD(m.matches); m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f) }, [])
  return d
}
const pct = (n: number) => (n / GRID.S * 100).toFixed(4) + '%'
const pos = (i: number): CSSProperties => ({ left: pct(GRID.M + (i % SIZE) * (GRID.T + GRID.GAP)), top: pct(GRID.M + Math.floor(i / SIZE) * (GRID.T + GRID.GAP)) })
const off = (n: number) => (n / GRID.T * 100).toFixed(4) + '%'
const place = (i: number): CSSProperties => ({ ['--x' as string]: off(GRID.M + (i % SIZE) * (GRID.T + GRID.GAP)), ['--y' as string]: off(GRID.M + Math.floor(i / SIZE) * (GRID.T + GRID.GAP)) })

type ShareState = { n: number; best: boolean; phase: 'ask' | 'busy' | 'done' | 'err' | 'conn' }

export default function Game2048() {
  const { t, locale, me } = useApp()
  const fsx = useFullscreen()
  const [share, setShare] = useState<ShareState | null>(null)
  const shareRef = useRef(false)
  shareRef.current = !!share
  const seq = useRef(1)
  const mk = (board: Board): Tile[] => board.flatMap((v, i) => v ? [{ id: seq.current++, v, i }] : [])
  const logic = useRef<Saved>(null as unknown as Saved)
  if (!logic.current) logic.current = read()
  const [tiles, setTiles] = useState<Tile[]>(() => mk(logic.current.board))
  const tilesRef = useRef<Tile[]>(tiles)
  const [score, setScore] = useState(logic.current.score)
  const [best, setBest] = useState(() => Math.max(parseBest(storage.get(KEY_BEST)), logic.current.score))
  const bestRef = useRef(best)
  const beat = useRef(false)
  const [over, setOver] = useState(() => !canMove(logic.current.board))
  const [won, setWon] = useState(() => logic.current.won && !logic.current.keep)
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null)
  const [sparks, setSparks] = useState<Spark[]>([])
  const [sound, setSound] = useState(soundEnabled())
  const [msg, setMsg] = useState('')
  const [canUndo, setCanUndo] = useState(false)
  const undo = useRef<Saved | null>(null)
  const settle = useRef<{ run: () => void; timer: ReturnType<typeof setTimeout> } | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const dialogBtn = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const resumed = useRef(logic.current.score > 0)
  const [started, setStarted] = useState(false)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  pausedRef.current = paused
  const resumeBtn = useRef<HTMLButtonElement>(null)
  const playBtn = useRef<HTMLButtonElement>(null)
  const locked = over || won
  const toggleRef = useRef<() => void>(() => {})
  const dark = useDark()
  const [magic, setMagic] = useState(() => !reducedMotion())
  useEffect(() => { if (!magic) return; const a = setTimeout(() => playGame('magic'), 80), b = setTimeout(() => setMagic(false), 1500); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const startedRef = useRef(false)
  startedRef.current = started

  const put = (x: Tile[]) => { tilesRef.current = x; setTiles(x) }
  const flush = () => { const s = settle.current; if (s) { clearTimeout(s.timer); settle.current = null; s.run() } }
  useEffect(() => () => { const s = settle.current; if (s) clearTimeout(s.timer) }, [])
  useEffect(() => { if (locked) dialogBtn.current?.focus() }, [locked])
  useEffect(() => { if (paused) resumeBtn.current?.focus() }, [paused])
  useEffect(() => () => stopTheme(), [])
  useEffect(() => {
    if (!started) return
    const root = document.documentElement, el = boardRef.current
    root.classList.add('gamelock')
    const stop = (e: TouchEvent) => { if (e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', stop, { passive: false })
    return () => { root.classList.remove('gamelock'); el?.removeEventListener('touchmove', stop) }
  }, [started])
  const begin = () => { setStarted(true); if (soundEnabled()) startTheme(); playGame('new'); setTimeout(() => { const sec = boardRef.current?.closest('section'); if (sec) scrollTo({ top: sec.getBoundingClientRect().top + scrollY - 8, behavior: reducedMotion() ? 'auto' : 'smooth' }); boardRef.current?.focus({ preventScroll: true }) }, 30) }

  const go = useCallback((dir: Dir) => {
    const cur = logic.current
    if (!startedRef.current || pausedRef.current || shareRef.current || cur.board.length !== SIZE * SIZE) return
    flush()
    if (!canMove(cur.board) || (cur.won && !cur.keep)) return
    const r = move(cur.board, dir)
    if (!r.moved) return
    undo.current = { ...cur, board: cur.board.slice() }; setCanUndo(true)
    const calm = reducedMotion()
    const at = new Map(tilesRef.current.map(x => [x.i, x]))
    const moved = tilesRef.current.map(x => ({ ...x, kind: undefined as Tile['kind'] }))
    const byId = new Map(moved.map(x => [x.id, x]))
    for (const m of r.moves) { const src = at.get(m.from); if (src) byId.get(src.id)!.i = m.to }
    put(moved)
    const sp = spawn(r.board)
    const board = sp.board
    const nextScore = cur.score + r.gained
    const reached = maxTile(board) >= GOAL && !cur.won
    logic.current = { board, score: nextScore, won: cur.won || reached, keep: cur.keep }
    save(logic.current)
    setScore(nextScore)
    if (nextScore > bestRef.current) {
      const old = bestRef.current
      bestRef.current = nextScore; setBest(nextScore); try { storage.set(KEY_BEST, String(nextScore)) } catch {}
      if (old > 0 && !beat.current) { beat.current = true; setTimeout(() => playGame('best'), 260) }
    }
    const merged = r.moves.filter(m => m.merged)
    const top = merged.reduce((a, m) => Math.max(a, board[m.to] ?? 0), 0)
    playGame(merged.length ? 'merge' : 'slide', merged.length ? level(top) : 0)
    if (r.gained > 0) setGain({ n: r.gained, key: Date.now() })
    const dead = !canMove(board)
    const run = () => {
      const by = new Map<number, Tile[]>()
      for (const x of tilesRef.current) by.set(x.i, [...(by.get(x.i) ?? []), x])
      const out: Tile[] = []
      for (const [i, list] of by) out.push(list.length > 1 ? { id: seq.current++, v: board[i] ?? 0, i, kind: 'pop' } : { ...list[0]!, kind: undefined })
      if (sp.spawn) out.push({ id: seq.current++, v: sp.spawn.value, i: sp.spawn.index, kind: 'new' })
      put(out)
      if (merged.length && !calm) {
        const sk = merged.slice(0, 4).flatMap((m, n) => [0, 1, 2, 3].map(k => ({ key: seq.current++, i: m.to, dx: Math.round(Math.cos((k + n) * 1.7) * 34), dy: Math.round(Math.sin((k + n) * 1.7) * 34), c: k })))
        setSparks(sk)
        setTimeout(() => setSparks(s => s.filter(x => !sk.includes(x))), 700)
      }
      if (reached) { setWon(true); setMsg(t('gameWin')); setTimeout(() => playGame('win'), 150) }
      else if (dead) { setOver(true); setMsg(t('gameOver')); setTimeout(() => playGame('over'), 150) }
    }
    if (calm) run()
    else settle.current = { run, timer: setTimeout(() => { settle.current = null; run() }, SLIDE_MS) }
  }, [t])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const d = KEYS[e.key], p = e.key === 'p' || e.key === 'P'
      if ((!d && !p) || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input,textarea,select,[contenteditable],[role=dialog]')) return
      if (document.querySelector('.overlay') || !startedRef.current) return
      e.preventDefault()
      if (p) { if (!e.repeat) toggleRef.current(); return }
      go(d!)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [go])

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest('.g-glass')) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
  }
  const moveP = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return
    drag.current = null
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
  }
  const up = (e: RPointerEvent<HTMLDivElement>) => { if (drag.current?.id === e.pointerId) drag.current = null }

  const reset = (ask: boolean) => {
    if (ask && !over && logic.current.score > 0 && !confirm(t('gameNewConfirm'))) return
    flush()
    const g = newGame()
    logic.current = g; save(g); undo.current = null; setCanUndo(false)
    beat.current = false
    put(mk(g.board).map(x => ({ ...x, kind: 'new' as const })))
    setScore(0); setOver(false); setWon(false); setMsg(''); setSparks([]); setGain(null)
    playGame('new')
    boardRef.current?.focus()
  }
  const back = () => {
    const u = undo.current
    if (!u) return
    flush()
    logic.current = u; save(u); undo.current = null; setCanUndo(false)
    put(mk(u.board)); setScore(u.score); setOver(false); setWon(u.won && !u.keep); setMsg('')
    playGame('undo')
    boardRef.current?.focus()
  }
  const keep = () => { logic.current = { ...logic.current, keep: true }; save(logic.current); setWon(false); setMsg(''); boardRef.current?.focus() }
  const toggleSound = () => { const v = !sound; setSound(v); setSoundEnabled(v); if (!startedRef.current || pausedRef.current) return; if (v) { startTheme(); setTimeout(() => playGame('new'), 60) } else stopTheme() }
  const togglePause = () => {
    if (!startedRef.current || locked || shareRef.current) return
    if (pausedRef.current) { setPaused(false); if (soundEnabled()) startTheme(); setTimeout(() => boardRef.current?.focus({ preventScroll: true }), 30); return }
    flush(); drag.current = null; setPaused(true); stopTheme()
  }
  toggleRef.current = togglePause
  const shareText = (x: ShareState) => t(x.best ? 'gameShareBest' : 'gameShareScore', { n: x.n })
  const post = async (x: ShareState) => {
    setShare({ ...x, phase: 'busy' })
    try {
      const s = await import('./share.ts')
      try {
        await s.publishLink(shareText(x), 'https://mutual.allbut.art/', locale, { title: t('gameCardTitle'), description: t('gameCardDesc'), thumb: '/og-tapiz.jpg' })
        setShare({ ...x, phase: 'done' }); playGame('best')
      } catch (e) { setShare({ ...x, phase: e instanceof s.ShareError && e.code === 'noconn' ? 'conn' : 'err' }) }
    } catch { setShare({ ...x, phase: 'err' }) }
  }
  const connect = async () => { try { const d = await import('./dm.ts'); await d.startConnect(me.did) } catch { setShare(s => s && { ...s, phase: 'err' }) } }
  const scoreLabel = `${t('gameScore')}: ${score}`, bestLabel = `${t('gameBest')}: ${best}`

  return (
    <section ref={fsx.ref as React.RefObject<HTMLElement>} className={`g2048${fsx.fs ? ' fs' : ''}${started && sound && !paused ? ' live' : ''}${magic ? ' magic' : ''}${paused ? ' paused' : ''}`} aria-label={t('gameTitle')}>
      <div className="g-top">
        <h2 className={`g-title${t('gameTitle').length > 8 ? ' long' : t('gameTitle').length > 6 ? ' mid' : ''}`}>{t('gameTitle')}</h2>
        <div className="g-hud" role="img" aria-label={scoreLabel}><small aria-hidden="true">{t('gameScore')}</small><img src={numUrl(String(score))} alt="" />{gain && <i key={gain.key} className="g-gain" aria-hidden="true">+{gain.n}</i>}</div>
        <div className="g-hud" role="img" aria-label={bestLabel}><small aria-hidden="true">{t('gameBest')}</small><img src={numUrl(String(best))} alt="" /></div>
        <img className="g-mascot" src={gatoUrl} alt="" />
      </div>
      <div className="g-row">
        <div className="g-frame">
          <div ref={boardRef} className="g-board" style={{ backgroundImage: `url(${worldUrl(dark)})` }} aria-describedby="g-note" tabIndex={started ? 0 : -1} role="group" aria-roledescription={t('gameBoard')} aria-label={`${t('gameBoard')}. ${scoreLabel}. ${bestLabel}`} onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
            {tiles.map(x => <b key={x.id} className={`g-tile${x.kind ? ' ' + x.kind : ''}`} style={{ ...place(x.i), backgroundImage: `url(${tileUrl(x.v)})` }} aria-label={String(x.v)} />)}
            {sparks.map(s => <i key={s.key} className={`g-spark c${s.c}`} style={{ ...pos(s.i), ['--dx' as string]: s.dx + 'px', ['--dy' as string]: s.dy + 'px' }} aria-hidden="true" />)}
          </div>
          {magic && <div className="g-magic" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ ['--a' as string]: (k * 360 / 14) + 'deg', ['--r' as string]: (70 + (k % 3) * 26) + 'px', ['--d' as string]: (k % 4) * 60 + 'ms' }} />)}</div>}
          {!started && <div className="g-glass" role="group" aria-labelledby="g-intro-t">
            <img src={gatoUrl} alt="" />
            <p id="g-intro-t">{resumed.current ? t('gameIntroSaved') : t('gameIntro')}</p>
            <button type="button" ref={playBtn} className="g-play" onClick={begin}>{t('gamePlay')}</button>
          </div>}
          {share && <div className="g-glass g-share" role="dialog" aria-modal="false" aria-labelledby="g-share-t">
            <p id="g-share-t" className="g-quote">{shareText(share)}</p>
            {share.phase === 'ask' && <><p className="g-small">{t('shareHint')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void post(share)}>{t('shareBsky')}</button><button type="button" className="g-play alt" onClick={() => setShare(null)}>{t('shareNo')}</button></div></>}
            {share.phase === 'busy' && <p className="g-small" role="status">{t('shareBusy')}</p>}
            {share.phase === 'done' && <><p className="g-small" role="status">{t('gameShareDone')}</p><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></>}
            {share.phase === 'err' && <><p className="g-small" role="alert">{t('gameShareErr')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void post(share)}>{t('shareRetry')}</button><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div></>}
            {share.phase === 'conn' && <><p className="g-small" role="alert">{t('gameShareConn')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void connect()}>{t('gameShareConnect')}</button><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div></>}
          </div>}
          {started && paused && !locked && !share && <div className="g-glass" role="group" aria-labelledby="g-pause-t">
            <img src={gatoUrl} alt="" />
            <p id="g-pause-t"><b>{t('gamePause')}</b></p>
            <button type="button" ref={resumeBtn} className="g-play" onClick={togglePause}>{t('gameResume')}</button>
          </div>}
          {!share && started && locked && <div className="g-glass" role="alertdialog" aria-modal="false" aria-labelledby="g-end-t">
            <img src={won ? solUrl : gatoUrl} alt="" />
            <p id="g-end-t"><b>{won ? t('gameWin') : t('gameOver')}</b><br />{scoreLabel}</p>
            <div className="g-endbtns">
              {won && <button type="button" ref={dialogBtn} className="g-play" onClick={keep}>{t('gameKeep')}</button>}
              {!won && canUndo && <button type="button" className="g-play alt" onClick={back}>{t('gameUndo')}</button>}
              <button type="button" ref={won ? undefined : dialogBtn} className={won ? 'g-play alt' : 'g-play'} onClick={() => reset(false)}>{t('gameNew')}</button>
              {score > 0 && <button type="button" className="g-play alt" onClick={() => setShare({ n: score, best: false, phase: 'ask' })}>{t('shareBsky')}</button>}
            </div>
          </div>}
        </div>
        <div className="g-side">
          <button type="button" className="g-ico" disabled={!started || locked || !!share} aria-label={paused ? t('gameResume') : t('gamePause')} title={paused ? t('gameResume') : t('gamePause')} onClick={togglePause}><img src={buttonUrl(paused ? 'play' : 'pause', paused, !started || locked || !!share)} alt="" /></button>
          <button type="button" className="g-ico" disabled={!started || !canUndo || locked || paused} aria-label={t('gameUndo')} title={t('gameUndo')} onClick={back}><img src={buttonUrl('undo', false, !started || !canUndo || locked)} alt="" /></button>
          <button type="button" className="g-ico" disabled={!started || paused} aria-label={t('gameNew')} title={t('gameNew')} onClick={() => reset(true)}><img src={buttonUrl('newg', false, !started || paused)} alt="" /></button>
          <button type="button" className="g-ico" disabled={best <= 0 || !!share || paused} aria-label={t('shareBsky')} title={t('shareBsky')} onClick={() => setShare({ n: best, best: true, phase: 'ask' })}><img src={buttonUrl('share', false, best <= 0 || !!share || paused)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={fsx.fs} aria-label={t(fsx.fs ? 'fsExit' : 'fsEnter')} title={t(fsx.fs ? 'fsExit' : 'fsEnter')} onClick={fsx.toggle}><img src={buttonUrl(fsx.fs ? 'unfull' : 'full', fsx.fs, false)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={sound} aria-label={t('gameSound')} title={t('gameSound')} onClick={toggleSound}><img src={buttonUrl(sound ? 'sound' : 'mute', sound, false)} alt="" /></button>
        </div>
      </div>
      <p className="g-note" id="g-note">{t('gameHint')}</p>
      <p className="sr" role="status" aria-live="polite">{msg}</p>
      <div className="g-pad" role="group" aria-label={t('gamePad')}>
        {(['up', 'left', 'down', 'right'] as const).map(d => <button key={d} type="button" disabled={locked || !started || paused} onClick={() => go(d)}>{t(`game_${d}` as 'game_up')}</button>)}
      </div>
    </section>
  )
}
