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

const OFF: Record<MoodId, [number, number]> = { baile: [0, 0], zombie: [0, 0], remojo: [0, 0], tostada: [0, 0], sueno: [0, 0], sol: [0, -1], tarta: [0, 4], corazon: [0, -2.5], llama: [0, .5], nube: [-1.5, 0], fantasma: [0, -1], taza: [-3, -8.5], arcoiris: [0, -7.5], trebol: [0, -1], gato: [0, .5], bizum: [0, 0], osito: [0, -1.3], fatal: [0, 0], bola: [0, -1], tiritando: [0, -1], tono: [0, -1] }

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
  if (id === 'tiritando') art = <>{grad('#e3f6ff', '#8fd0f5', true)}
    <g><ellipse cx="32" cy="35" rx="21" ry="20" fill={fill} stroke="#4a2340" strokeWidth="2.8"/><ellipse cx="17.5" cy="40.5" rx="4" ry="2.4" fill="#ff8fa8" opacity=".6"/><ellipse cx="46.5" cy="40.5" rx="4" ry="2.4" fill="#ff8fa8" opacity=".6"/><g fill="none" stroke="#4a2340" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M20 31.5l6 2.8-6 2.8"/><path d="M44 31.5l-6 2.8 6 2.8"/></g><circle cx="32" cy="38.5" r="3.1" fill="#ff5a6e" stroke="#4a2340" strokeWidth="1.5"/><ellipse cx="31" cy="37.6" rx="1" ry=".7" fill="#fff" opacity=".8"/><rect x="23.5" y="43.5" width="17" height="9.5" rx="3" fill="#4a2340"/><rect x="24.6" y="44.5" width="14.8" height="3.8" rx="1" fill="#fff"/><path d="M29.5 44.5v3.8M34.5 44.5v3.8" stroke="#c9d6e6" strokeWidth=".9"/><g><rect x="24.6" y="49.2" width="14.8" height="3.1" rx="1" fill="#fff"/><path d="M29.5 49.2v3.1M34.5 49.2v3.1" stroke="#c9d6e6" strokeWidth=".9"/></g><g><path d="M11 28C11 9 53 9 53 28z" fill="#ff6fa8" stroke="#4a2340" strokeWidth="2.6" strokeLinejoin="round"/><rect x="9.5" y="25" width="45" height="6.5" rx="3.2" fill="#ffd1e6" stroke="#4a2340" strokeWidth="2.2"/><path d="M20 25v-12M27 25v-14M34 25v-14M41 25v-12M47 25v-9" stroke="#e0368c" strokeWidth="1.2" opacity=".5" strokeLinecap="round"/><circle cx="32" cy="9" r="4.8" fill="#fff4fa" stroke="#4a2340" strokeWidth="2.2"/></g><g><path d="M12.5 50q19.5 11 39 0l-1.6 7q-17.9 8.5-35.8 0z" fill="#ffc94d" stroke="#4a2340" strokeWidth="2.4" strokeLinejoin="round"/><path d="M20 55v6M30 57v6M40 55.6v6" stroke="#e8962a" strokeWidth="1.6" strokeLinecap="round" opacity=".7"/><path d="M43 56l9 5-2 5-9-4z" fill="#ffc94d" stroke="#4a2340" strokeWidth="2.2" strokeLinejoin="round"/></g></g><path d="M5 28q-3 7 0 14" fill="none" stroke="#5aaee0" strokeWidth="1.8" strokeLinecap="round"/><path d="M59 28q3 7 0 14" fill="none" stroke="#5aaee0" strokeWidth="1.8" strokeLinecap="round"/><g transform="translate(9 13)"><path d="M0 -3.4v6.8M-2.9 -1.7l5.8 3.4M-2.9 1.7l5.8 -3.4" fill="none" stroke="#5aaee0" strokeWidth="1.5" strokeLinecap="round" /></g><g transform="translate(55 16) scale(.8)"><path d="M0 -3.4v6.8M-2.9 -1.7l5.8 3.4M-2.9 1.7l5.8 -3.4" fill="none" stroke="#5aaee0" strokeWidth="1.5" strokeLinecap="round" /></g></>
  if (id === 'tono') art = <>{grad('#e5e8f0', '#a9b2c4', true)}
    <g><g stroke="#4a2340" strokeWidth="5" strokeLinejoin="round" fill="#4a2340"><circle cx="14.5" cy="17.5" r="8"/><circle cx="49.5" cy="17.5" r="8"/><ellipse cx="32" cy="36" rx="22" ry="19"/></g><g fill={fill}><circle cx="14.5" cy="17.5" r="8"/><circle cx="49.5" cy="17.5" r="8"/><ellipse cx="32" cy="36" rx="22" ry="19"/></g><circle cx="14.5" cy="17.5" r="4" fill="#5a4a66"/><circle cx="49.5" cy="17.5" r="4" fill="#5a4a66"/><path d="M10.5 34Q19 25 32 31Q45 25 53.5 34Q50 45 40.5 42.5Q32 40.5 23.5 42.5Q14 45 10.5 34z" fill="#4a3d5c"/><ellipse cx="32" cy="46" rx="10.5" ry="7.2" fill="#fff" stroke="#4a2340" strokeWidth="1.8"/><g><circle cx="23.2" cy="35.5" r="4.6" fill="#fff"/><circle cx="23.2" cy="35.5" r="2.1" fill="#4a2340"/></g><g><circle cx="40.8" cy="35.5" r="4.6" fill="#fff"/><circle cx="40.8" cy="35.5" r="2.1" fill="#4a2340"/></g><path d="M18.2 35.5a5 5 0 0 1 10 0z" fill="#4a3d5c"/><path d="M35.8 35.5a5 5 0 0 1 10 0z" fill="#4a3d5c"/><path d="M18.4 35.5h9.6M36 35.5h9.6" stroke="#4a2340" strokeWidth="1.5" strokeLinecap="round"/><ellipse cx="15.5" cy="44" rx="4.6" ry="3" fill="#ff5d82" opacity=".85"/><ellipse cx="48.5" cy="44" rx="4.6" ry="3" fill="#ff5d82" opacity=".85"/><ellipse cx="32" cy="41.6" rx="3.2" ry="2.3" fill="#4a2340"/><path d="M26.5 46.2q5.5 6.6 11 0z" fill="#ff8fa8" stroke="#4a2340" strokeWidth="1.5" strokeLinejoin="round"/><g><path d="M55.5 48.5h4.5a3 3 0 0 1 0 8.5h-4" fill="none" stroke="#4a2340" strokeWidth="2.2" strokeLinecap="round"/><rect x="45" y="46" width="12" height="13" rx="2.6" fill="#ffd15c" stroke="#4a2340" strokeWidth="2.2"/><circle cx="47.5" cy="45.4" r="3" fill="#fff" stroke="#4a2340" strokeWidth="1.5"/><circle cx="51" cy="44" r="3.3" fill="#fff" stroke="#4a2340" strokeWidth="1.5"/><circle cx="54.6" cy="45.4" r="3" fill="#fff" stroke="#4a2340" strokeWidth="1.5"/><path d="M48 51v5M52 50v6" stroke="#fff3b5" strokeWidth="1.6" strokeLinecap="round" opacity=".8"/><circle cx="44.5" cy="54" r="4.3" fill={fill} stroke="#4a2340" strokeWidth="2"/></g></g><circle cx="51" cy="40" r="1.6" fill="#fff" stroke="#4a2340" strokeWidth="1" opacity="0"/><circle cx="51" cy="40" r="1.6" fill="#fff" stroke="#4a2340" strokeWidth="1" opacity="0"/><circle cx="51" cy="40" r="1.6" fill="#fff" stroke="#4a2340" strokeWidth="1" opacity="0"/><path d="M0 -4.2l1.43 2.77l2.77 1.43l-2.77 1.43l-1.43 2.77l-1.43 -2.77l-2.77 -1.43l2.77 -1.43z" transform="translate(10 8)" fill="#ffe36e" stroke="#4a2340" strokeWidth="1.2" strokeLinejoin="round"/><path d="M0 -3.6l1.22 2.38l2.38 1.22l-2.38 1.22l-1.22 2.38l-1.22 -2.38l-2.38 -1.22l2.38 -1.22z" transform="translate(32 4)" fill="#ff9ec8" stroke="#4a2340" strokeWidth="1.2" strokeLinejoin="round"/><path d="M0 -4.2l1.43 2.77l2.77 1.43l-2.77 1.43l-1.43 2.77l-1.43 -2.77l-2.77 -1.43l2.77 -1.43z" transform="translate(54 8)" fill="#8fd0f5" stroke="#4a2340" strokeWidth="1.2" strokeLinejoin="round"/></>
  if (id === 'zombie') art = <>{grad('#d8f5b0', '#86c96a', true)}
    <path className="deco" d="M4 36h10M4 43h9" stroke={D} strokeWidth="5.4" strokeLinecap="round" /><path className="deco" d="M4 36h10M4 43h9" stroke="#a9de86" strokeWidth="2.6" strokeLinecap="round" />
    <path className="deco" d="M50 36h10M51 43h9" stroke={D} strokeWidth="5.4" strokeLinecap="round" /><path className="deco" d="M50 36h10M51 43h9" stroke="#a9de86" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M14 24c0-10 8-15 18-15s18 5 18 15v18c0 8-7 13-18 13s-18-5-18-13z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M20 17l8 3M24 15l-1 5M36 14l8 2M40 12l-1 5" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="24" cy="31" rx="5" ry="4" fill="#9b7bbf" opacity=".55" /><ellipse cx="40" cy="31" rx="5" ry="4" fill="#9b7bbf" opacity=".55" />
    <circle cx="24" cy="30" r="2.8" fill="#fff" stroke={D} strokeWidth="1.4" /><circle cx="24.6" cy="30.4" r="1.1" fill={D} />
    <path d="M37 30h6" stroke={D} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M25 42l3-2 3 2 3-2 3 2 3-2" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M38 44q1 4 0 6" fill="none" stroke="#8fd3ff" strokeWidth="2" strokeLinecap="round" />
    <rect x="42" y="18" width="9" height="4" rx="1.5" transform="rotate(-28 46 20)" fill="#ffe0b8" stroke={D} strokeWidth="1.3" /></>
  if (id === 'remojo') art = <>{grad('#dff1ff', '#7cbcf5', true)}
    <Merged fill="#ffffff"><circle cx="20" cy="15" r="7" /><circle cx="31" cy="11" r="9" /><circle cx="43" cy="15" r="7" /><rect x="20" y="14" width="23" height="8" /></Merged>
    {[[14, 26], [50, 24], [12, 44], [53, 44]].map(([x, y]) => <path key={x} className="deco" d={`M${x} ${y}c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z`} fill="#8fd3ff" stroke={D} strokeWidth="1.3" strokeLinejoin="round" />)}
    <ellipse cx="32" cy="58" rx="17" ry="3.4" fill="#8fd3ff" stroke={D} strokeWidth="1.8" />
    <path d="M32 21c10 9 15 17 15 24a15 15 0 0 1-30 0c0-7 5-15 15-24z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <ellipse cx="26" cy="36" rx="3" ry="4.5" fill="#fff" opacity=".7" />
    <circle cx="27" cy="43" r="2.6" fill={D} /><circle cx="37" cy="43" r="2.6" fill={D} /><circle cx="27.8" cy="42" r="1" fill="#fff" /><circle cx="37.8" cy="42" r="1" fill="#fff" />
    <path d="M24 39q3-2 5 0M35 39q2-2 5 0" fill="none" stroke={D} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M29.5 49q2.5-2 5 0" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M41 45c1 2 2 3 2 4a2 2 0 0 1-4 0c0-1 1-2 2-4z" fill="#ffffff" stroke={D} strokeWidth="1" /></>
  if (id === 'tostada') art = <>{grad('#ffe3a8', '#e7a04f', true)}
    <path className="deco" d="M50 6l2 4.4 4.4 2-4.4 2L50 19l-2-4.6-4.4-2 4.4-2z" fill="#ffe36e" stroke={D} strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M14 26c-5-1-7-6-5-10 3-6 12-7 23-7s20 1 23 7c2 4 0 9-5 10v24c0 4-3 6-6 6H20c-3 0-6-2-6-6z" fill="#b96a2c" stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M19 27c-4-1-5-4-4-7 2-4 9-6 17-6s15 2 17 6c1 3 0 6-4 7v21c0 3-2 4-4 4H23c-2 0-4-1-4-4z" fill={fill} />
    <path d="M18 29h12l1 4h2l1-4h12v3c0 3-2 5-5 5h-3c-2 0-4-2-5-4-1 2-3 4-5 4h-3c-3 0-5-2-5-5z" fill={D} />
    <path d="M21 31h6M36 31h6" stroke="#7fc4ff" strokeWidth="1.4" strokeLinecap="round" opacity=".8" />
    <ellipse cx="20" cy="43" rx="4" ry="2.4" fill="#ff6f6f" opacity=".7" /><ellipse cx="44" cy="43" rx="4" ry="2.4" fill="#ff6f6f" opacity=".7" />
    <path d="M27 44q5 5 10 0" fill="none" stroke={D} strokeWidth="1.8" strokeLinecap="round" /></>
  if (id === 'sueno') art = <>{grad('#fff6c2', '#ffd24d', true)}
    <path d="M38 8a24 24 0 1 0 18 38A20 20 0 0 1 38 8z" fill={fill} stroke={D} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M16 18c4-9 14-13 22-10-6 4-9 9-9 13z" fill="#7c4dff" stroke={D} strokeWidth="2.2" strokeLinejoin="round" /><circle cx="14" cy="19" r="3.4" fill="#fff" stroke={D} strokeWidth="1.6" />
    <path d="M19 33q3 2 6 0M29 35q3 2 6 0" fill="none" stroke={D} strokeWidth="1.8" strokeLinecap="round" />
    <ellipse cx="18" cy="40" rx="3.4" ry="2" fill="#ff8fa8" opacity=".65" /><path d="M23 42q3 2 6 0" fill="none" stroke={D} strokeWidth="1.6" strokeLinecap="round" />
    <path className="deco" d="M44 16h6l-6 7h6M51 6h4l-4 5h4" fill="none" stroke="#7c4dff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>
  if (id === 'baile') art = <>{grad('#f4e9ff', '#b79cff', true)}
    <defs><clipPath id={`${gid}-c`}><circle cx="32" cy="36" r="17.5" /></clipPath></defs>
    <path d="M32 2v14" stroke={D} strokeWidth="2.2" strokeLinecap="round" />
    <rect x="28.5" y="14" width="7" height="5" rx="1.4" fill="#ffd15c" stroke={D} strokeWidth="1.8" />
    <circle cx="32" cy="36" r="18" fill={fill} stroke={D} strokeWidth="2.6" />
    <g clipPath={`url(#${gid}-c)`} opacity=".55">
      {[22, 28, 34, 40, 46].map(y => <path key={'h' + y} d={`M10 ${y}h44`} stroke="#8a6fd1" strokeWidth=".9" />)}
      {[16, 22, 28, 34, 40, 46].map(x => <path key={'v' + x} d={`M${x} 16q${(x - 32) * .25} 20 0 40`} fill="none" stroke="#8a6fd1" strokeWidth=".9" />)}
      {[[17, 23], [41, 23], [23, 47], [41, 41], [35, 47], [17, 35]].map(([x, y]) => <rect key={x + '-' + y} x={x} y={y} width="5" height="5" fill="#ffffff" />)}
      {[[29, 23], [47, 35], [23, 41]].map(([x, y]) => <rect key={'p' + x + '-' + y} x={x} y={y} width="5" height="5" fill="#ff9ec8" />)}
    </g>
    <ellipse cx="24" cy="26" rx="4" ry="2.4" fill="#fff" opacity=".8" transform="rotate(-30 24 26)" />
    <Face x={32} y={39} />
    <path className="deco" d="M8 12v9a2.6 2.6 0 1 1-2-2.5V12l6-2v7a2.6 2.6 0 1 1-2-2.5v-4z" fill="#ff5f9e" stroke={D} strokeWidth="1.2" strokeLinejoin="round" />
    <path className="deco" d="M55 20v8a2.4 2.4 0 1 1-1.8-2.3V20z" fill="#7c4dff" stroke={D} strokeWidth="1.2" strokeLinejoin="round" />
    <path className="deco" d="M52 6l1.6 3.4 3.4 1.6-3.4 1.6L52 16l-1.6-3.4L47 11l3.4-1.6z" fill="#ffe36e" stroke={D} strokeWidth="1.3" strokeLinejoin="round" /></>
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
