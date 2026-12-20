import { describe, expect, it } from 'vitest'
import { MOOD_SHARE, shareOptions, validVideo, validThumb, validTile, type MoodCatalog } from '../packages/core/moodshare.ts'
import { MOOD_IDS } from '../packages/core/moods.ts'

const tile = { uri: 'at://did:plc:q75sfnprgu2fqckhm74w5qhr/ing.dasl.masl/eco', cid: 'bafyreigf2k2nwvlh6qiyaavxngtgwz36qcrg43afnaphdews3bmigur3jq', href: 'https://appmosphe.re/@juanesteban.art/eco' }

describe('catalogue', () => {
  it('offers both buttons for every status, mu falling back to the GIF until a tile record is listed', () => {
    expect(Object.keys(MOOD_SHARE).sort()).toEqual([...MOOD_IDS].sort())
    for (const id of MOOD_IDS) expect(shareOptions(id)).toEqual({ mu: true, bsky: true })
  })
  it('offers each destination only when its resource is valid', () => {
    const c: MoodCatalog = { sol: { v: 1, tile, video: '/moods/sol-v1.mp4', thumb: '/moods/sol-v1.jpg' }, gato: { v: 1, video: '/moods/gato-v1.mp4' }, llama: { v: 1, tile } }
    expect(shareOptions('sol', c)).toEqual({ mu: true, bsky: true })
    expect(shareOptions('gato', c)).toEqual({ mu: true, bsky: true })
    expect(shareOptions('llama', c)).toEqual({ mu: true, bsky: false })
    expect(shareOptions('nube', c)).toEqual({ mu: false, bsky: false })
  })
  it('treats malformed entries as pending, never as an error', () => {
    const c = {
      sol: { v: 1, tile: { ...tile, cid: 'not-a-cid' }, video: 'https://elsewhere.example/sol.mp4' },
      gato: { v: 1, tile: { ...tile, href: 'http://insecure.example/x' }, video: '/moods/../x.mp4' },
      llama: { v: 1, tile: { ...tile, uri: 'at://did:plc:short/ing.dasl.masl/eco' } },
      nube: { v: 1, tile, thumb: '/moods/nube.mp4' }
    } as unknown as MoodCatalog
    for (const id of ['sol', 'gato', 'llama', 'nube'] as const) expect(shareOptions(id, c)).toEqual({ mu: false, bsky: false })
    expect(shareOptions('not-a-mood', c)).toEqual({ mu: false, bsky: false })
    expect(shareOptions(null, c)).toEqual({ mu: false, bsky: false })
  })
  it('validators', () => {
    expect(validTile(tile)).toBe(true)
    expect(validTile({ ...tile, uri: 'at://did:web:example.org/ing.dasl.masl/3n3qfcfrwjskr' })).toBe(true)
    expect(validTile({ ...tile, uri: 'at://did:plc:q75sfnprgu2fqckhm74w5qhr/app.bsky.feed.post/eco' })).toBe(false)
    expect(validTile(null)).toBe(false)
    expect(validVideo('/moods/sol-v1.mp4')).toBe(true)
    expect(validVideo('/moods/Sol.mp4')).toBe(false)
    expect(validThumb('/moods/sol-v1.png')).toBe(true)
    expect(validThumb('/moods/sol-v1.mp4')).toBe(false)
  })
})
