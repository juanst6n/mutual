export type ChatSetting = 'all' | 'following' | 'none'
export type ChatRel = 'follows' | 'mutual' | 'ifollow' | 'none' | null

export const chatSetting = (v: unknown): ChatSetting => (v === 'all' || v === 'none' ? v : 'following')

const admits = (setting: ChatSetting, admitterFollows: boolean) => setting === 'none' ? false : setting === 'all' ? true : admitterFollows

export function canMessage(theirs: ChatSetting | null | undefined, mine: ChatSetting | null | undefined, rel: ChatRel): boolean {
  if (!theirs || !mine || !rel) return false
  const theyFollowMe = rel === 'mutual' || rel === 'follows'
  const iFollowThem = rel === 'mutual' || rel === 'ifollow'
  return admits(theirs, theyFollowMe) && admits(mine, iFollowThem)
}
