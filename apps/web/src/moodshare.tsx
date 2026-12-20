import { useEffect, useRef, useState } from 'react'
import { BskyMark, storage, useApp, Icon } from './app.tsx'
import { MoodArt } from './moods.tsx'
import { isMood, type MoodId } from '../../../packages/core/moods.ts'
import type { Key } from '../../../packages/i18n/index.ts'
import type { Dest } from './share.ts'

export type SharePhase = 'ask' | 'busy' | 'done' | 'err'

const PEND = 'sharepend'
const PEND_MS = 15 * 60_000

export const setPending = (id: MoodId, dest: Dest) => storage.set(PEND, JSON.stringify({ id, dest, at: Date.now() }))
export function takePending(now = Date.now()): { id: MoodId; dest: Dest } | null {
  const raw = storage.get(PEND)
  if (!raw) return null
  storage.set(PEND, '')
  try {
    const p = JSON.parse(raw)
    if (isMood(p?.id) && (p.dest === 'mu' || p.dest === 'bsky') && typeof p.at === 'number' && now - p.at >= 0 && now - p.at < PEND_MS) return { id: p.id, dest: p.dest }
  } catch { /* an unreadable value is simply discarded */ }
  return null
}

interface Props { id: MoodId; phase: SharePhase; mu: boolean; bsky: boolean; onGo: (d: Dest) => void; onNo: () => void; onRetry: () => void }

export function ShareDialog({ id, phase, mu, bsky, onGo, onNo, onRetry }: Props) {
  const { t } = useApp()
  const box = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState(false)
  useEffect(() => { box.current?.focus() }, [phase])
  useEffect(() => {
    if (phase !== 'done') { setFade(false); return }
    const a = setTimeout(() => setFade(true), 1000)
    const b = setTimeout(onNo, 1450)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [phase])
  return (
    <div className={`moodlist${phase === 'done' ? ' done' : ''}${fade ? ' fade' : ''}`} role="dialog" aria-label={t('shareAsk')} tabIndex={-1} ref={box}>
      <p className="mood"><MoodArt id={id} /><span>{t(`mood_${id}` as Key)}</span></p>
      {phase === 'ask' && <>
        <h2>{t('shareAsk')}</h2>
        <p className="muted small">{t('shareHint')}</p>
        <div className="openrow">
          <button type="button" className="btn ghost" onClick={onNo}>{t('shareNo')}</button>
          {bsky && <button type="button" className="btn bskybtn" aria-label={t('shareBsky')} onClick={() => onGo('bsky')}><BskyMark /></button>}
        </div>
      </>}
      {phase === 'busy' && <p className="muted" role="status">{t('shareBusy')}</p>}
      {phase === 'done' && <>
        <h2>{t('shareDone')}</h2>
        <p className="muted small" role="status">{t('shareDoneHint')}</p>
      </>}
      {phase === 'err' && <>
        <p className="error notice" role="alert">{t('shareErr')}</p>
        <div className="moodfoot"><button type="button" className="primary" onClick={onRetry}>{t('shareRetry')}</button><button type="button" className="ghost xbtn" onClick={onNo} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div>
      </>}
    </div>
  )
}
