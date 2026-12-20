import { describe, expect, it } from 'vitest'
import { offensive } from '../packages/core/filter.ts'

describe('filtro de contenido ofensivo', () => {
  it('detecta insultos y amenazas con variaciones', () => {
    expect(offensive('Eres un MARICÓN')).toBe(true)
    expect(offensive('n1gg3r')).toBe(true)
    expect(offensive('te voy a matar mañana')).toBe(true)
    expect(offensive('i will kill you')).toBe(true)
    expect(offensive('s u d a c a')).toBe(false)
    expect(offensive('Sudaaaaca')).toBe(true)
  })
  it('no marca palabras normales ni coincidencias dentro de otras palabras', () => {
    expect(offensive('Club de senderismo en Málaga')).toBe(false)
    expect(offensive('Parchís y Topo')).toBe(false)
    expect(offensive('spicy food lovers')).toBe(false)
    expect(offensive('Mataró, Escocia y matemáticas')).toBe(false)
    expect(offensive('')).toBe(false)
    expect(offensive(undefined)).toBe(false)
  })
})
