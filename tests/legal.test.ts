import { describe, expect, it } from 'vitest'
import { LEGAL_VERSION, legal } from '../packages/i18n/legal.ts'
import { LOCALES } from '../packages/i18n/index.ts'

describe('textos legales', () => {
  it('versión 1.0 y responsable Kripties en todos los idiomas', () => {
    expect(LEGAL_VERSION).toBe('1.0')
    for (const l of LOCALES) {
      const txt = JSON.stringify(legal(l, 'privacy', 'a@b.c')) + JSON.stringify(legal(l, 'conditions', 'a@b.c'))
      expect(txt).toContain('Kripties Fundación')
      expect(txt).not.toContain('borrador')
      expect(txt).not.toContain('draft')
    }
  })
  it('las seis lenguas sin traducción reciben la nota en su idioma', () => {
    const first = (l: any) => legal(l, 'privacy', '')[0]![1]
    expect(first('de')).toContain('Spanisch')
    expect(first('fr')).toContain('espagnol')
    expect(first('it')).toContain('spagnolo')
  })
})
