import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { adminDids, type Env } from '../apps/worker/src/lib.ts'

const env = (admins: string | undefined, rows: string[] | Error): Env => ({
  ADMIN_DIDS: admins,
  DB: { prepare: () => ({ bind: () => ({ all: async () => { if (rows instanceof Error) throw rows; return { results: rows.map(did => ({ did })) } } }) }) }
} as unknown as Env)

describe('administrators', () => {
  it('joins the wrangler list and the admins table without duplicates', async () => {
    expect((await adminDids(env('did:plc:a, did:plc:b', ['did:plc:b', 'did:plc:c']))).sort()).toEqual(['did:plc:a', 'did:plc:b', 'did:plc:c'])
  })
  it('works without the variable and survives a missing table', async () => {
    expect(await adminDids(env(undefined, ['did:plc:c']))).toEqual(['did:plc:c'])
    expect(await adminDids(env('did:plc:a', new Error('no such table')))).toEqual(['did:plc:a'])
  })
  it('the migration seeds the second administrator and nothing else', () => {
    const sql = readFileSync(new URL('../migrations/0016_admins.sql', import.meta.url), 'utf8')
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS admins')
    expect([...sql.matchAll(/did:plc:[a-z2-7]{24}/g)].map(m => m[0])).toEqual(['did:plc:piwf4kevpadkukoowopczp6s'])
  })
})
