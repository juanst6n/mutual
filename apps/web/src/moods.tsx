import { useEffect, useRef, useState, type ReactNode } from 'react'
import { reducedMotion, storage } from './app.tsx'
import type { MoodId } from '../../../packages/core/moods.ts'

const D = '#4a2340'
const Face = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="-13" cy="5" rx="3.4" ry="2.1" fill="#ff8fa8" opacity=".65" />
    <ellipse cx="13" cy="5" rx="3.4" ry="2.1" fill="#ff8fa8" opacity=".65" />
    <circle cx="-8" cy="0" r="2.9" fill={D} /><circle cx="8" cy="0" r="2.9" fill={D} />
    <circle cx="-7.1" cy="-1" r="1" fill="#fff" /><circle cx="8.9" cy="-1" r="1" fill="#fff" />
    <path d="M-3.4 4.2q1.7 2.4 3.4 0q1.7 2.4 3.4 0" fill="none" stroke={D} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)
const Merged = ({ children, fill, w = 5 }: { children: ReactNode; fill: string; w?: number }) => (
  <><g stroke={D} strokeWidth={w} strokeLinejoin="round" fill={D}>{children}</g><g fill={fill}>{children}</g></>
)

const OFF: Record<MoodId, [number, number]> = { sol: [0, -1], tarta: [0, 4], corazon: [0, -2.5], llama: [0, .5], nube: [-1.5, 0], fantasma: [0, -1], taza: [-3, -8.5], arcoiris: [0, -7.5], trebol: [0, -1], gato: [0, .5], bizum: [0, 0], osito: [0, -1.3], fatal: [0, 0], bola: [0, -1] }

export function MoodArt({ id }: { id: MoodId }) {
  const gid = `mg-${id}`
  const grad = (a: string, b: string, abs = false) => <defs><linearGradient id={gid} {...(abs ? { gradientUnits: 'userSpaceOnUse' as const, x1: 0, y1: 8, x2: 0, y2: 56 } : { x1: 0, y1: 0, x2: 0, y2: 1 })}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
  const fill = `url(#${gid})`
  let art: ReactNode = null
  if (id === 'sol') art = <>{grad('#fff0a0', '#ffb84d')}
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1="32" y1="6" x2="32" y2="12" stroke={D} strokeWidth="5.5" strokeLinecap="round" transform={`rotate(${i * 45} 32 33)`} />)}
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1="32" y1="6" x2="32" y2="12" stroke="#ffc94d" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${i * 45} 32 33)`} />)}
    <circle cx="32" cy="33" r="17" fill={fill} stroke={D} strokeWidth="2.5" /><ellipse cx="25" cy="24" rx="4" ry="2.4" fill="#fff" opacity=".7" /><Face x={32} y={34} /></>
  if (id === 'tarta') art = <>{grad('#ffd3e6', '#ff9ec7')}
    <rect x="30" y="8" width="4" height="12" rx="2" fill="#8fd3ff" stroke={D} strokeWidth="2" />
    <path d="M32 2c4 4 3 7 0 7s-4-3 0-7z" fill="#ffc94d" stroke={D} strokeWidth="1.6" />
    <rect x="10" y="20" width="44" height="34" rx="9" fill={fill} stroke={D} strokeWidth="2.5" />
    <path d="M10 31q5 7 11 0q5 7 11 0q5 7 11 0q5 7 11 0v-4a9 9 0 0 0-9-7H19a9 9 0 0 0-9 7z" fill="#fffdf6" stroke={D} strokeWidth="2.2" strokeLinejoin="round" />
    <circle cx="19" cy="25" r="1.6" fill="#ff5f9e" /><circle cx="45" cy="25" r="1.6" fill="#7c4dff" /><Face x={32} y={43} s={.9} /></>
  if (id === 'corazon') art = <>{grad('#ffc2dc', '#ff6fa8')}
    <path d="M32 55C9 39 7 22 19 15c7-3 13 1 13 7 0-6 6-10 13-7 12 7 10 24-13 40z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <ellipse cx="20" cy="22" rx="4.2" ry="2.6" fill="#fff" opacity=".7" transform="rotate(-30 20 22)" /><Face x={32} y={34} /></>
  if (id === 'llama') art = <>{grad('#ffd24d', '#ff6a3d')}
    <path d="M33 5C36 16 50 22 50 40a18 18 0 0 1-36 0c0-9 5-14 9-19 1 6 4 8 7 8 0-8-2-15 3-24z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M32 58a10 10 0 0 1-10-10c0-6 5-8 7-13 2 3 4 3 5 1 4 3 8 6 8 12a10 10 0 0 1-10 10z" fill="#fff1a8" opacity=".9" />
    <Face x={32} y={46} s={.78} /></>
  if (id === 'nube') art = <>{grad('#ffffff', '#cfe8ff', true)}
    <Merged fill={fill}><circle cx="22" cy="38" r="11" /><circle cx="35" cy="29" r="14" /><circle cx="46" cy="39" r="10" /><rect x="22" y="38" width="24" height="11" /></Merged>
    <Face x={34} y={38} /><path className="deco" d="M52 10l1.6 3.4 3.4 1.6-3.4 1.6L52 20l-1.6-3.4L47 15l3.4-1.6z" fill="#fff3a6" stroke={D} strokeWidth="1.4" strokeLinejoin="round" /></>
  if (id === 'fantasma') art = <>{grad('#ffffff', '#dcd6ff')}
    <path d="M12 56V30a20 20 0 0 1 40 0v26l-7-5-6 5-7-5-7 5-6-5z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <Face x={32} y={31} /><ellipse cx="32" cy="41" rx="3" ry="2.4" fill={D} opacity=".0" />
    <path className="deco" d="M52 16l1.4 3 3 1.4-3 1.4L52 25l-1.4-3.2-3-1.4 3-1.4z" fill="#ffe36e" stroke={D} strokeWidth="1.3" strokeLinejoin="round" /></>
  if (id === 'taza') art = <>{grad('#ffffff', '#ffe0c2')}
    <path className="deco" d="M24 12q-4 5 0 9M32 8q-4 6 0 11M40 12q-4 5 0 9" fill="none" stroke={D} strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
    <path d="M50 28h3a7 7 0 0 1 0 14h-5" fill="none" stroke={D} strokeWidth="5.5" strokeLinecap="round" /><path d="M50 28h3a7 7 0 0 1 0 14h-5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M10 25h40v14a17 17 0 0 1-17 17h-6A17 17 0 0 1 10 39z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M12 28h36v4H12z" fill="#8b5a3c" opacity=".85" /><Face x={30} y={43} s={.85} /></>
  if (id === 'arcoiris') art = <>{grad('#ffffff', '#cfe8ff', true)}
    {['#ff7a8a', '#ffb45e', '#ffe36e', '#7fd99a', '#7fc4ff'].map((c, i) => <path key={c} d={`M${10 + i * 3.6} 46a${22 - i * 3.6} ${22 - i * 3.6} 0 0 1 ${44 - i * 7.2} 0`} fill="none" stroke={D} strokeWidth="5.4" strokeLinecap="round" />)}
    {['#ff7a8a', '#ffb45e', '#ffe36e', '#7fd99a', '#7fc4ff'].map((c, i) => <path key={c + 'f'} d={`M${10 + i * 3.6} 46a${22 - i * 3.6} ${22 - i * 3.6} 0 0 1 ${44 - i * 7.2} 0`} fill="none" stroke={c} strokeWidth="2.8" strokeLinecap="round" />)}
    <Merged fill={fill}><circle cx="18" cy="48" r="7" /><circle cx="29" cy="45" r="9" /><circle cx="41" cy="48" r="7" /><rect x="18" y="48" width="23" height="7" /></Merged><Face x={30} y={49} s={.8} /></>
  if (id === 'trebol') art = <>{grad('#b8f0a0', '#52c86e', true)}
    <path d="M33 38q3 10 11 16" fill="none" stroke={D} strokeWidth="5.5" strokeLinecap="round" /><path d="M33 38q3 10 11 16" fill="none" stroke="#52c86e" strokeWidth="2.6" strokeLinecap="round" />
    <Merged fill={fill}><circle cx="23" cy="23" r="11" /><circle cx="41" cy="23" r="11" /><circle cx="23" cy="40" r="11" /><circle cx="41" cy="40" r="11" /><rect x="23" y="23" width="18" height="17" /></Merged><Face x={32} y={32} s={.8} /></>
  if (id === 'gato') art = <>{grad('#fff3df', '#ffd7a8', true)}
    <Merged fill={fill}><path d="M10 28L12 8l15 9z" /><path d="M54 28L52 8 37 17z" /><ellipse cx="32" cy="36" rx="23" ry="19" /></Merged>
    <path d="M14 14l8 4-8 5z" fill="#ffb3c7" /><path d="M50 14l-8 4 8 5z" fill="#ffb3c7" />
    <Face x={32} y={36} /><path d="M4 36h8M5 42l7-2M60 36h-8M59 42l-7-2" stroke={D} strokeWidth="1.4" strokeLinecap="round" /></>
  if (id === 'bizum') art = <>{grad('#fff3a6', '#ffb62e')}
    <circle cx="32" cy="32" r="23" fill={fill} stroke={D} strokeWidth="2.6" />
    <circle cx="32" cy="32" r="18" fill="none" stroke="#d98a12" strokeWidth="1.6" strokeDasharray="3 3" />
    <text x="32" y="25" textAnchor="middle" fontSize="11" fontWeight="800" fill="#a85f00" fontFamily="system-ui,sans-serif">€</text>
    <Face x={32} y={36} s={.85} />
    <path className="deco" d="M52 8l1.8 4 4 1.8-4 1.8L52 20l-1.8-4.4-4-1.8 4-1.8z" fill="#fff" stroke={D} strokeWidth="1.3" strokeLinejoin="round" /></>
  if (id === 'osito') art = <>{grad('#e9b97d', '#c98a52', true)}
    <Merged fill={fill}><circle cx="17" cy="19" r="8.5" /><circle cx="47" cy="19" r="8.5" /><circle cx="32" cy="35" r="21" /></Merged>
    <circle cx="17" cy="19" r="4.2" fill="#ffb3c7" /><circle cx="47" cy="19" r="4.2" fill="#ffb3c7" />
    <ellipse cx="32" cy="42" rx="9.5" ry="7.5" fill="#fbe6c8" stroke={D} strokeWidth="2" />
    <circle cx="24" cy="32" r="2.8" fill={D} /><circle cx="40" cy="32" r="2.8" fill={D} /><circle cx="24.9" cy="31" r="1" fill="#fff" /><circle cx="40.9" cy="31" r="1" fill="#fff" />
    <ellipse cx="32" cy="38.5" rx="3" ry="2.2" fill={D} /><path d="M32 40.5v2.4M28.6 44q3.4 2.6 6.8 0" fill="none" stroke={D} strokeWidth="1.5" strokeLinecap="round" />
    <ellipse cx="17" cy="40" rx="3.6" ry="2.2" fill="#ff8fa8" opacity=".6" /><ellipse cx="47" cy="40" rx="3.6" ry="2.2" fill="#ff8fa8" opacity=".6" />
    <path className="deco" d="M52 6c2-3 7 0 4 4l-4 4-4-4c-3-4 2-7 4-4z" fill="#ff6fa8" stroke={D} strokeWidth="1.4" strokeLinejoin="round" /></>
  if (id === 'fatal') art = <>{grad('#f3cf9a', '#d9a366', true)}
    <ellipse cx="12" cy="29" rx="7" ry="13" transform="rotate(14 12 29)" fill="#9a6034" stroke={D} strokeWidth="2.4" /><ellipse cx="52" cy="29" rx="7" ry="13" transform="rotate(-14 52 29)" fill="#9a6034" stroke={D} strokeWidth="2.4" />
    <Merged fill={fill}><ellipse cx="32" cy="34" rx="20" ry="18" /></Merged>
    <ellipse cx="32" cy="43" rx="10" ry="7.5" fill="#fbe9cf" stroke={D} strokeWidth="2" />
    <circle cx="24" cy="31" r="2.7" fill={D} /><circle cx="40" cy="31" r="2.7" fill={D} /><circle cx="24.8" cy="30" r="1" fill="#fff" /><circle cx="40.8" cy="30" r="1" fill="#fff" />
    <path d="M20 26q4-3 8 0M36 26q4-3 8 0" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="32" cy="38.6" rx="3.2" ry="2.3" fill={D} />
    <ellipse cx="19" cy="38" rx="3.4" ry="2" fill="#ff8fa8" opacity=".7" /><ellipse cx="45" cy="38" rx="3.4" ry="2" fill="#ff8fa8" opacity=".7" />
    <path d="M33 45L57 40" stroke={D} strokeWidth="6" strokeLinecap="round" /><path d="M33 45L57 40" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" /><path d="M34 44.8L44 42.7" stroke="#ff4d5e" strokeWidth="3.2" strokeLinecap="round" /><circle cx="57" cy="40" r="1.6" fill="#9aa3b5" />
    <path className="deco" d="M52 8c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z" fill="#8fd3ff" stroke={D} strokeWidth="1.4" strokeLinejoin="round" /></>
  if (id === 'bola') art = <>{grad('#c9f7a6', '#6fd36a', true)}
    <path d="M32 7c15 0 23 11 23 23 0 14-10 25-23 25S9 44 9 30C9 18 17 7 32 7z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M10 33a22 25 0 0 1 44 0" fill="none" stroke={D} strokeWidth="5.5" strokeLinecap="round" /><path d="M10 33a22 25 0 0 1 44 0" fill="none" stroke="#e8e0ff" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="4" y="29" width="9" height="16" rx="4.5" fill="#7c4dff" stroke={D} strokeWidth="2.4" /><rect x="51" y="29" width="9" height="16" rx="4.5" fill="#7c4dff" stroke={D} strokeWidth="2.4" />
    <ellipse cx="23" cy="34" rx="5" ry="6.4" transform="rotate(18 23 34)" fill={D} /><ellipse cx="41" cy="34" rx="5" ry="6.4" transform="rotate(-18 41 34)" fill={D} />
    <circle cx="24.4" cy="32" r="1.7" fill="#fff" /><circle cx="42.4" cy="32" r="1.7" fill="#fff" />
    <path d="M28.5 45q3.5 2.6 7 0" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" />
    <path className="deco" d="M54 7v9M54 7l5 1.5" fill="none" stroke={D} strokeWidth="2" strokeLinecap="round" /><circle className="deco" cx="51.8" cy="16.5" r="2.6" fill="#ff6fa8" stroke={D} strokeWidth="1.4" /></>
  return <svg className="moodart" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g transform={`translate(${OFF[id].join(' ')})`}>{art}</g></svg>
}

export const petEnabled = () => storage.get('pet') !== '0'
export const setPetEnabled = (on: boolean) => { storage.set('pet', on ? '1' : '0'); window.dispatchEvent(new Event('mutualpet')) }

const SIZE = 56
export function Pet({ mood }: { mood: MoodId }) {
  const [on, setOn] = useState(petEnabled())
  const box = useRef<HTMLDivElement>(null)
  const [dir, setDir] = useState<1 | -1>(1)
  const [walk, setWalk] = useState(false)
  useEffect(() => { const f = () => setOn(petEnabled()); window.addEventListener('mutualpet', f); return () => window.removeEventListener('mutualpet', f) }, [])
  useEffect(() => {
    const el = box.current
    if (!on || !el) return
    const max = () => Math.max(0, document.documentElement.clientWidth - SIZE - 12)
    let x = Math.min(max(), 12 + Math.random() * max())
    let timer = 0
    const place = (nx: number, sec: number) => { el.style.transition = sec ? `transform ${sec}s linear` : 'none'; el.style.transform = `translateX(${nx}px)`; x = nx }
    place(x, 0)
    if (reducedMotion()) return
    const step = () => {
      if (document.hidden) return
      if (Math.random() < 0.7) {
        const to = 12 + Math.random() * max()
        const sec = Math.max(1.2, Math.abs(to - x) / 38)
        setDir(to >= x ? 1 : -1); setWalk(true); place(to, sec)
        timer = window.setTimeout(() => { setWalk(false); timer = window.setTimeout(step, 1200 + Math.random() * 2500) }, sec * 1000)
      } else { setWalk(false); timer = window.setTimeout(step, 2000 + Math.random() * 3500) }
    }
    const vis = () => { window.clearTimeout(timer); if (!document.hidden) timer = window.setTimeout(step, 600) }
    document.addEventListener('visibilitychange', vis)
    timer = window.setTimeout(step, 800)
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', vis) }
  }, [on])
  if (!on) return null
  return <div className="pet" ref={box} aria-hidden="true"><div className={walk ? 'petin walking' : 'petin'} style={{ transform: `scaleX(${dir})` }}><MoodArt id={mood} /></div></div>
}

export const MoodPlaceholder = () => (
  <svg className="moodart" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id="mg-none" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="1" stopColor="#ffc2dc" /></linearGradient></defs>
    <circle cx="32" cy="32" r="22" fill="url(#mg-none)" stroke={D} strokeWidth="2.6" />
    <Face x={32} y={32} s={.95} />
    <path d="M52 8l2 4.4 4.4 2-4.4 2-2 4.4-2-4.4-4.4-2 4.4-2z" fill="#ffe36e" stroke={D} strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)
