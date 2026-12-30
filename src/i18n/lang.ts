export type Lang = 'en' | 'id'

export const LANGS: Lang[] = ['en', 'id']
export const DEFAULT_LANG: Lang = 'en'

/** Nama bahasa ditulis dalam bahasa itu sendiri. */
export const LANG_NAME: Record<Lang, string> = {
  en: 'English',
  id: 'Bahasa Indonesia',
}

/** Label pendek untuk tombol pengalih bahasa. */
export const LANG_SHORT: Record<Lang, string> = {
  en: 'EN',
  id: 'ID',
}

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'id'
}
