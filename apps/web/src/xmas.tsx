import { useEffect } from 'react'
import { isUnlocked, onUnlock, playJingle } from './sound.ts'

export function isXmas(d = new Date()): boolean {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', month: 'numeric', day: 'numeric' }).formatToParts(d)
    const m = Number(p.find(x => x.type === 'month')?.value), day = Number(p.find(x => x.type === 'day')?.value)
    return (m === 12 && day >= 1) || (m === 1 && day <= 7)
  } catch { return false }
}

const FLAKES = Array.from({ length: 28 }, (_, k) => {
  const r = (n: number) => ((Math.sin(k * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
  return { x: `${(r(1) * 100).toFixed(1)}%`, s: `${3 + Math.floor(r(2) * 3)}px`, o: (0.55 + r(3) * 0.45).toFixed(2), t: `${(9 + r(4) * 9).toFixed(1)}s`, d: `${(-r(5) * 18).toFixed(1)}s`, w: `${Math.round((r(6) - 0.5) * 60)}px` }
})

export function Xmas() {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('xmas')
    if (!isUnlocked()) onUnlock(() => setTimeout(playJingle, 120))
    return () => root.classList.remove('xmas')
  }, [])
  return <div className="snow" aria-hidden="true">{FLAKES.map((f, k) => <i key={k} style={{ ['--x' as string]: f.x, ['--s' as string]: f.s, ['--o' as string]: f.o, ['--t' as string]: f.t, ['--d' as string]: f.d, ['--w' as string]: f.w }} />)}</div>
}
