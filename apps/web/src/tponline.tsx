import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, Icon, profilesFor, useApp, type Profile } from './app.tsx'
import type { View } from '../../../packages/core/topo.ts'
import { creatureUrl } from './topoart.ts'
import { SPRITE_URL } from './parchisart.ts'

const Topo = lazy(() => import('./topo.tsx'))
const PchInvite = lazy(() => import('./pchonline.tsx').then(m => ({ default: m.PchInvite })))
const label = (p: Profile | undefined) => p ? (p.name || (p.handle ? '@' + p.handle : '')) : ''

interface Item { id: string; status: string; owner: string; rival: string; invited: boolean; myTurn: boolean; winner: 'me' | 'rival' | 'draw' | null; at: number }
interface Full { id: string; status: string; owner: string; rival: string; me: 0 | 1; v: View | null; version: number; inviteUntil: number }

function useProfile(did: string | undefined) {
  const [p, setP] = useState<Profile | undefined>(undefined)
  useEffect(() => { if (did) profilesFor([did]).then(m => setP(m.get(did))).catch(() => {}) }, [did])
  return p
}

export function TopoSection() {
  const { t, say } = useApp()
  const [list, setList] = useState<Item[] | null>(null)
  const [names, setNames] = useState<Map<string, Profile>>(new Map())
  const [busy, setBusy] = useState(false)
  const load = () => api<Item[]>('topo').then(l => { setList(l); return profilesFor([...new Set(l.map(x => x.rival))]).then(setNames) }).catch(() => setList([]))
  useEffect(() => { void load() }, [])
  const answer = async (id: string, accept: boolean) => { setBusy(true); try { await api(`topo/${id}/answer`, 'POST', { accept }); if (accept) location.hash = '#/topo/' + id; else await load() } catch (e) { say(e) } setBusy(false) }
  if (!list?.length) return null
  const who = (x: Item) => label(names.get(x.rival)) || t('someone')
  const state = (x: Item) => x.status === 'over' ? (x.winner === 'draw' ? t('tpDraw') : x.winner === 'me' ? t('tpWin') : t('tpLose', { name: who(x) })) : x.status === 'invite' ? (x.invited ? t('tpInvited', { name: who(x) }) : t('pendWait', { name: who(x) })) : x.myTurn ? t('pchYourTurn') : t('tpWait', { name: who(x) })
  return (
    <section className="tp-list">
      <h2>{t('tpTitle')}</h2>
      <ul>{list.map(x => <li key={x.id} className="pch-row tp-row">
        <a href={'#/topo/' + x.id} className="tp-rowlink"><img src={names.get(x.rival)?.avatar || SPRITE_URL[1]} alt="" className="tp-rowava" /><span><b>{who(x)}</b><small>{state(x)}</small></span></a>
        {x.invited ? <div className="crow"><button type="button" className="ghost" disabled={busy} onClick={() => void answer(x.id, false)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => void answer(x.id, true)}>{t('clubAccept')}</button></div>
          : <a className="btn ghost" href={'#/topo/' + x.id}>{x.status === 'over' ? t('pchSeeEnd') : x.myTurn ? t('pchPlayNow') : t('pchOpen')}</a>}
      </li>)}</ul>
    </section>
  )
}

export function TopoGame({ id }: { id: string }) {
  const { t, me, say } = useApp()
  const [v, setV] = useState<Full | null>(null)
  const [gone, setGone] = useState(false)
  const [busy, setBusy] = useState(false)
  const load = () => api<Full>('topo/' + id).then(setV).catch(() => setGone(true))
  useEffect(() => { void load() }, [id])
  const waiting = !!v && (v.status === 'invite' || (v.status === 'play' && !!v.v && v.v.turn !== v.me))
  useEffect(() => {
    if (!waiting) return
    const h = setInterval(() => { if (!document.hidden) void load() }, 5000)
    return () => clearInterval(h)
  }, [waiting, id])
  const rival = useProfile(v?.rival)
  const name = label(rival) || t('someone')
  const act = async (path: 'ask' | 'guess', body: Record<string, unknown>) => {
    if (!v) return false
    try { const r = await api<Full>(`topo/${id}/${path}`, 'POST', { ...body, v: v.version }); setV(r); return true } catch (e) { say(e); await load(); return false }
  }
  const answer = async (accept: boolean) => { setBusy(true); try { await api(`topo/${id}/answer`, 'POST', { accept }); if (accept) await load(); else location.hash = '#/parchis' } catch (e) { say(e) } setBusy(false) }
  const leave = async (sure = false) => { if (!v) return; if (!sure && !confirm(v.status === 'play' ? t('tpLeaveConfirm') : t('pchCancelConfirm'))) return; setBusy(true); try { await api(`topo/${id}/leave`, 'POST'); location.hash = '#/parchis' } catch (e) { say(e); setBusy(false) } }
  const rematch = async () => { if (!v) return; try { const r = await api<{ id: string }>('topo', 'POST', { did: v.rival }); location.hash = '#/topo/' + r.id } catch (e) { say(e) } }
  if (gone) return <main className="pchpage"><p className="muted">{t('pchGone')}</p><a className="btn ghost" href="#/parchis">{t('gamesMutual')}</a></main>
  if (!v) return <main className="pchpage"><p className="muted" role="status">{t('loading')}</p></main>
  return (
    <main className="pchpage">
      <p className="pch-back"><a href="#/parchis">{t('gamesMutual')}</a></p>
      {v.status === 'invite' && <section className="panel pch-wait tp-wait">
        <h1>{t('tpTitle')}</h1>
        <div className="tp-vs"><img src={creatureUrl(14)} alt="" /><b>{v.owner === me.did ? name : t('tpInvited', { name })}</b></div>
        {v.owner === me.did ? <p className="muted small">{t('tpWaitAnswer', { name })}</p> : <p className="muted small">{t('tpIntro')}</p>}
        <div className="crow">
          {v.owner !== me.did && <><button type="button" className="ghost" disabled={busy} onClick={() => void answer(false)}>{t('clubDecline')}</button><button type="button" className="primary" disabled={busy} onClick={() => void answer(true)}>{t('clubAccept')}</button></>}
          {v.owner === me.did && <button type="button" className="ghost" disabled={busy} onClick={() => void leave()}>{t('pchCancel')}</button>}
        </div>
      </section>}
      {v.status !== 'invite' && v.v && <>
        <Suspense fallback={<p className="muted" role="status">{t('loading')}</p>}><Topo key={v.id} net={{ view: { id: v.id, status: v.status, me: v.me, v: v.v, version: v.version }, rival: name, avatar: rival?.avatar, act, onLeave: () => { location.hash = '#/parchis' }, onRematch: () => void rematch(), onQuit: () => void leave(true) }} /></Suspense>
        {v.status === 'play' && <p className="pch-leave"><button type="button" className="ghost" disabled={busy} onClick={() => void leave()}>{t('pchLeave')}</button></p>}
      </>}
    </main>
  )
}

export function ChallengeSheet({ did, name, onClose }: { did: string; name?: string; onClose: () => void }) {
  const { t, say } = useApp()
  const [step, setStep] = useState<'pick' | 'topo' | 'pch'>('pick')
  const [mutuals, setMutuals] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && step !== 'pch') { e.stopPropagation(); onClose() } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true) }, [onClose, step])
  const pch = async () => { try { const ms = await api<any[]>('matches'); setMutuals(ms.map(x => String(x.did))); setStep('pch') } catch (e) { say(e) } }
  const topo = async () => { setBusy(true); try { const r = await api<{ id: string }>('topo', 'POST', { did }); onClose(); location.hash = '#/topo/' + r.id } catch (e) { say(e); setBusy(false) } }
  if (step === 'pch' && mutuals) return <Suspense fallback={null}><PchInvite start={did} mutuals={mutuals} onClose={onClose} /></Suspense>
  return createPortal(
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ch-title" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet ch-sheet">
        <div className="sheet-body">
          <div className="chead"><h2 id="ch-title">{step === 'topo' ? t('tpTitle') : t('chPick')}</h2><button type="button" className="ghost xbtn" onClick={onClose} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
          {!!name && <p className="muted small">{t('chTitle')}: {name}</p>}
          {step === 'pick' && <div className="ch-games">
            <button type="button" className="ch-game" onClick={() => void pch()}><img src={SPRITE_URL[0]} alt="" /><b>{t('pchTitle')}</b><small>2–4</small></button>
            <button type="button" className="ch-game" onClick={() => setStep('topo')}><img src={creatureUrl(14)} alt="" /><b>{t('tpTitle')}</b><small>2</small></button>
          </div>}
          {step === 'topo' && <>
            <p>{t('tpIntro')}</p>
            <p className="muted small">{t('tpChallengeConfirm')}</p>
            <div className="crow"><button type="button" className="ghost" onClick={() => setStep('pick')}>{t('back')}</button><button type="button" className="primary" disabled={busy} onClick={() => void topo()}>{t('tpSend')}</button></div>
          </>}
        </div>
      </div>
    </div>, document.body)
}
