import { useGame } from '../store/game'
import type { Lang } from './lang'
import { STRINGS, type UiStrings } from './strings'

/** String UI untuk bahasa aktif beserta kode bahasanya. */
export function useT(): { lang: Lang; t: UiStrings } {
  const lang = useGame((s) => s.lang)
  return { lang, t: STRINGS[lang] }
}
