import { useEffect, useRef } from 'react'
import { BskyMark, storage, useApp } from './app.tsx'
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
  useEffect(() => { box.current?.focus() }, [phase])
  return (
    <div className="moodlist" role="dialog" aria-label={t('shareAsk')} tabIndex={-1} ref={box}>
      <p className="mood"><MoodArt id={id} /><span>{t(`mood_${id}` as Key)}</span></p>
      {phase === 'ask' && <>
        <h2>{t('shareAsk')}</h2>
        <p className="muted small">{t('shareHint')}</p>
        <div className="openrow">
          {mu && <button type="button" className="btn mubtn" aria-label={t('shareMu')} onClick={() => onGo('mu')}><span className="mutilt">{t('openMu')}</span></button>}
          <button type="button" className="btn ghost" onClick={onNo}>{t('shareNo')}</button>
          {bsky && <button type="button" className="btn bskybtn" aria-label={t('shareBsky')} onClick={() => onGo('bsky')}><BskyMark /></button>}
        </div>
      </>}
      {phase === 'busy' && <p className="muted" role="status">{t('shareBusy')}</p>}
      {phase === 'done' && <>
        <h2>{t('shareDone')}</h2>
        <p className="muted small" role="status">{t('shareDoneHint')}</p>
        <div className="moodfoot"><button type="button" className="ghost" onClick={onNo}>{t('close')}</button></div>
      </>}
      {phase === 'err' && <>
        <p className="error notice" role="alert">{t('shareErr')}</p>
        <div className="moodfoot"><button type="button" className="primary" onClick={onRetry}>{t('shareRetry')}</button><button type="button" className="ghost" onClick={onNo}>{t('close')}</button></div>
      </>}
    </div>
  )
}
