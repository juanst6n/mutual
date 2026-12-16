export const TZ = 'Europe/Madrid'
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })

export interface Parts { y: number; m: number; d: number; h: number; min: number }

export function madridParts(ms: number): Parts {
  const o: Record<string, number> = {}
  for (const p of fmt.formatToParts(ms)) if (p.type !== 'literal') o[p.type] = +p.value
  return { y: o.year!, m: o.month!, d: o.day!, h: o.hour!, min: o.minute! }
}

export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
export const ymKey = (p: Parts) => `${p.y}-${String(p.m).padStart(2, '0')}`

export function madridMidnight(y: number, m: number, d: number): number {
  const base = Date.UTC(y, m - 1, d)
  const b = new Date(base)
  for (const off of [1, 2]) {
    const t = base - off * 3_600_000
    const p = madridParts(t)
    if (p.y === b.getUTCFullYear() && p.m === b.getUTCMonth() + 1 && p.d === b.getUTCDate() && p.h === 0 && p.min === 0) return t
  }
  throw new Error('madrid_midnight')
}

export const firstOfMonth = (y: number, m: number, add: number) => madridMidnight(y, m + add, 1)

export const RENEWAL_FROM_DAY = 25
export const RENEWAL_PUSH_DAY = 27
export const RENEW_PUSH_TTL = 30 * 60_000

export function inRenewalWindow(now: number) {
  return madridParts(now).d >= RENEWAL_FROM_DAY
}

export function daysLeft(now: number) {
  const p = madridParts(now)
  return daysInMonth(p.y, p.m) - p.d + 1
}

export function signupValidUntil(now: number) {
  const p = madridParts(now)
  return firstOfMonth(p.y, p.m, inRenewalWindow(now) ? 2 : 1)
}

export function renewValidUntil(now: number, current: number) {
  if (!inRenewalWindow(now)) return current
  const p = madridParts(now)
  return Math.max(current, firstOfMonth(p.y, p.m, 2))
}

export function monthlyDecision(now: number, lastReset: string | null) {
  const p = madridParts(now)
  const ym = ymKey(p)
  const firstDay = p.d === 1
  return { firstDay, ym, reset: firstDay && lastReset !== ym }
}

export function pushDue(now: number, validUntil: number, sentOpen: string | null, sentLast: string | null): 'open' | 'last' | null {
  const p = madridParts(now)
  if (p.h !== 10 || !inRenewalWindow(now)) return null
  if (validUntil > firstOfMonth(p.y, p.m, 1)) return null
  const ym = ymKey(p)
  const left = daysLeft(now)
  if (p.d === RENEWAL_PUSH_DAY && sentOpen !== ym) return 'open'
  if (left === 1 && sentLast !== ym) return 'last'
  return null
}

export function renewPush(now: number, sentAt: number | null | undefined, validUntil: number): 'open' | 'last' | null {
  if (!sentAt || now < sentAt || now - sentAt > RENEW_PUSH_TTL || !inRenewalWindow(now)) return null
  const p = madridParts(now)
  if (validUntil > firstOfMonth(p.y, p.m, 1)) return null
  return daysLeft(now) === 1 ? 'last' : 'open'
}
