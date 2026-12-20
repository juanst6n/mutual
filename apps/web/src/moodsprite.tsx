import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MoodArt } from './moods.tsx'
import type { MoodId } from '../../../packages/core/moods.ts'

const cache = new Map<string, HTMLImageElement>()
export function moodSprite(id: MoodId): HTMLImageElement | null {
  const hit = cache.get(id)
  if (hit) return hit.complete && hit.naturalWidth ? hit : null
  const img = new Image()
  cache.set(id, img)
  try {
    const svg = renderToStaticMarkup(createElement(MoodArt, { id })).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ')
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  } catch {}
  return null
}
