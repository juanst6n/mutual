export const COUNTRIES = ('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ')

export const LANGS = ('es en fr de it pt ca gl eu nl sv da no fi is pl cs sk sl hr sr bs sq mk bg ro hu el tr ru uk be lt lv et ka hy ar he fa ur hi bn ta zh ja ko vi th id ms tl sw af ga cy eo').split(' ')

export const MAX_PREF_COUNTRIES = 5
export const MAX_LANGS = 6
export const COUNTRY_BONUS = 2
export const LANG_BONUS = 1
export const CITY_BONUS = 4
export const REGION_BONUS = 2

const countrySet = new Set(COUNTRIES)
const langSet = new Set(LANGS)

const codeList = (v: unknown, set: Set<string>, max: number): v is string[] =>
  Array.isArray(v) && v.length <= max && new Set(v).size === v.length && v.every(x => typeof x === 'string' && set.has(x))

export function geoError(input: { country?: unknown; prefCountries?: unknown; langs?: unknown }): string | null {
  if (input.country !== undefined && input.country !== null && !(typeof input.country === 'string' && countrySet.has(input.country))) return 'bad_country'
  if (input.prefCountries !== undefined && !codeList(input.prefCountries, countrySet, MAX_PREF_COUNTRIES)) return 'bad_countries'
  if (input.langs !== undefined && !codeList(input.langs, langSet, MAX_LANGS)) return 'bad_langs'
  return null
}

export function readCodes(raw: unknown, set: 'country' | 'lang'): string[] {
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw
    const ok = set === 'country' ? countrySet : langSet
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && ok.has(x)) : []
  } catch { return [] }
}

export const sharedLangs = (a: string[], b: string[]) => a.filter(l => b.includes(l))

const LOWER_LANGS = new Set(['es', 'ca', 'gl', 'fr', 'it', 'eu'])
export function displayName(code: string, kind: 'region' | 'language', locale: string): string {
  try {
    const n = new Intl.DisplayNames([locale], { type: kind }).of(code) ?? code
    return kind === 'language' && LOWER_LANGS.has(locale) ? n.toLocaleLowerCase(locale) : n
  } catch { return code }
}
