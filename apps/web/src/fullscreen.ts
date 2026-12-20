import { useCallback, useEffect, useRef, useState } from 'react'
import { setStatusBarHidden } from './native.ts'

type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type FsDoc = Document & { webkitExitFullscreen?: () => Promise<void> | void; webkitFullscreenElement?: Element | null }

const nativeEl = () => { const d = document as FsDoc; return d.fullscreenElement ?? d.webkitFullscreenElement ?? null }
const isPhone = () => /iPhone|iPod/.test(navigator.userAgent)

export function useFullscreen() {
  const ref = useRef<HTMLElement | null>(null)
  const [fs, setFs] = useState(false)
  const native = useRef(false)

  const exit = useCallback(() => {
    setFs(false)
    document.documentElement.classList.remove('fsgame')
    setStatusBarHidden(false)
    if (native.current) {
      native.current = false
      try { const d = document as FsDoc; if (nativeEl()) void (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.()) } catch { /* sin pantalla completa nativa */ }
    }
  }, [])

  const enter = useCallback(() => {
    const el = ref.current as FsEl | null
    if (!el) return
    setFs(true)
    document.documentElement.classList.add('fsgame')
    setStatusBarHidden(true)
    if (!isPhone()) {
      try {
        const p = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.()
        if (p) { native.current = true; void Promise.resolve(p).catch(() => { native.current = false }) }
      } catch { native.current = false }
    }
  }, [])

  const toggle = useCallback(() => { if (fs) exit(); else enter() }, [fs, enter, exit])

  useEffect(() => {
    if (!fs) return
    const onChange = () => { if (native.current && !nativeEl()) { native.current = false; setFs(false); document.documentElement.classList.remove('fsgame'); setStatusBarHidden(false) } }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !native.current) exit() }
    document.addEventListener('fullscreenchange', onChange); document.addEventListener('webkitfullscreenchange', onChange)
    addEventListener('keydown', onKey)
    return () => { document.removeEventListener('fullscreenchange', onChange); document.removeEventListener('webkitfullscreenchange', onChange); removeEventListener('keydown', onKey) }
  }, [fs, exit])

  useEffect(() => () => { document.documentElement.classList.remove('fsgame'); setStatusBarHidden(false) }, [])

  return { ref, fs, toggle }
}
