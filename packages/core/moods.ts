export const MOOD_DAYS = 1
export const MOOD_IDS = ['sol', 'tarta', 'corazon', 'llama', 'nube', 'fantasma', 'taza', 'arcoiris', 'trebol', 'gato', 'bizum', 'osito', 'fatal', 'bola', 'tiritando', 'tono', 'zombie', 'remojo', 'tostada', 'sueno', 'baile'] as const
export type MoodId = (typeof MOOD_IDS)[number]
export const isMood = (x: unknown): x is MoodId => typeof x === 'string' && (MOOD_IDS as readonly string[]).includes(x)
export const moodActive = (mood: string | null | undefined, at: number | null | undefined, now: number) => isMood(mood) && !!at && now - at < MOOD_DAYS * 864e5
