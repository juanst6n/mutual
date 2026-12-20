import { describe, expect, it } from 'vitest'
import { clubCity, clubHobby, clubMascot, clubMode, clubName, nextCandidate, parseTried, propDay, propTitle, CLUB_GENERAL } from '../packages/core/clubs.ts'

describe('clubes', () => {
  it('valida nombres, textos y campos', () => {
    expect(clubName('  Club   de lectura en español ')).toBe('Club de lectura en español')
    expect(clubName('ab')).toBeNull()
    expect(clubName('x'.repeat(51))).toBeNull()
    expect(clubName('Bsky\u202eMálaga')).toBe('BskyMálaga')
    expect(propTitle('Lectura del mes')).toBe('Lectura del mes')
    expect(propTitle('y'.repeat(81))).toBeNull()
    expect(clubCity('Málaga')).toBe('Málaga')
    expect(clubHobby(CLUB_GENERAL)).toBe(CLUB_GENERAL)
    expect(clubHobby('lectura')).toBe('lectura')
    expect(clubHobby('inventada')).toBeNull()
    expect(clubMode('virtual')).toBe('virtual')
    expect(clubMode('otra')).toBeNull()
    expect(clubMascot('sol')).toBe('sol')
    expect(clubMascot('nada')).toBeNull()
    expect(propDay('2027-01-15')).toBe('2027-01-15')
    expect(propDay('15/01/2027')).toBeNull()
  })
  it('elige al miembro más antiguo no consultado, con desempate por DID', () => {
    const m = [{ did: 'did:plc:c', joined_at: 3 }, { did: 'did:plc:b', joined_at: 2 }, { did: 'did:plc:a', joined_at: 2 }, { did: 'did:plc:mod', joined_at: 1 }]
    expect(nextCandidate(m, [], 'did:plc:mod')).toBe('did:plc:a')
    expect(nextCandidate(m, ['did:plc:a'], 'did:plc:mod')).toBe('did:plc:b')
    expect(nextCandidate(m, ['did:plc:a', 'did:plc:b', 'did:plc:c'], 'did:plc:mod')).toBeNull()
  })
  it('lee la lista de consultados aunque esté dañada', () => {
    expect(parseTried('["did:plc:a",3]')).toEqual(['did:plc:a'])
    expect(parseTried('{')).toEqual([])
    expect(parseTried(null)).toEqual([])
  })
})
