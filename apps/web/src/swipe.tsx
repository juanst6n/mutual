import { useRef, useState, type ReactNode } from 'react'

const THRESHOLD = 96
const MAX_PULL = 140
const SKIP = 'input,select,textarea,a,[data-noswipe]'

export function SwipeRow({ onLeft, onRight, leftLabel, rightLabel, helpId, children }: { onLeft: () => void; onRight: () => void; leftLabel: string; rightLabel: string; helpId?: string; children: ReactNode }) {
  const st = useRef<{ id: number; x: number; y: number; on: boolean } | null>(null)
  const eat = useRef(false)
  const [dx, setDx] = useState(0)
  const [drag, setDrag] = useState(false)
  const end = (commit: boolean, cur: number) => {
    const s = st.current
    st.current = null
    setDrag(false); setDx(0)
    if (!s?.on) return
    eat.current = true
    setTimeout(() => { eat.current = false }, 60)
    if (!commit) return
    if (cur <= -THRESHOLD) onLeft()
    else if (cur >= THRESHOLD) onRight()
  }
  const side = dx < 0 ? 'left' : dx > 0 ? 'right' : ''
  const armed = Math.abs(dx) >= THRESHOLD
  return (
    <div className={`swrow${side ? ' ' + side : ''}${armed ? ' armed' : ''}`}>
      <div className="swbg del" aria-hidden="true"><span>{leftLabel}</span></div>
      <div className="swbg rep" aria-hidden="true"><span>{rightLabel}</span></div>
      <div
        className={`swfront${drag ? ' dragging' : ''}`}
        style={dx ? { transform: `translateX(${dx}px)` } : undefined}
        tabIndex={0}
        aria-describedby={helpId}
        onKeyDown={e => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onLeft() }
          else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); onRight() }
        }}
        onClickCapture={e => { if (eat.current) { e.preventDefault(); e.stopPropagation() } }}
        onPointerDown={e => {
          if ((e.pointerType === 'mouse' && e.button !== 0) || (e.target as HTMLElement).closest(SKIP)) return
          st.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }
        }}
        onPointerMove={e => {
          const s = st.current
          if (!s || s.id !== e.pointerId) return
          const mx = e.clientX - s.x
          const my = e.clientY - s.y
          if (!s.on) {
            if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { st.current = null; return }
            if (Math.abs(mx) < 14 || Math.abs(mx) < Math.abs(my) * 1.5) return
            s.on = true
            setDrag(true)
            try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* sin efecto */ }
          }
          setDx(Math.max(-MAX_PULL, Math.min(MAX_PULL, mx)))
        }}
        onPointerUp={e => { if (st.current?.id === e.pointerId) end(true, dx) }}
        onPointerCancel={e => { if (st.current?.id === e.pointerId) end(false, 0) }}
      >{children}</div>
    </div>
  )
}
