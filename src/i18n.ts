import en from './locales/en.json' with { type: 'json' }
import hans from './locales/zh-Hans.json' with { type: 'json' }
import hant from './locales/zh-Hant.json' with { type: 'json' }
import ja from './locales/ja.json' with { type: 'json' }
import ko from './locales/ko.json' with { type: 'json' }
import es from './locales/es.json' with { type: 'json' }

export const languages = {
  en: 'English',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
}
export type Locale = keyof typeof languages
export type Key = keyof typeof en
export const messages: Record<Locale, Partial<typeof en>> = {
  en,
  'zh-Hans': hans,
  'zh-Hant': hant,
  ja,
  ko,
  es,
}

export function detect(preferences: readonly string[], fallback?: string, saved?: string | null): Locale {
  if (saved && Object.hasOwn(languages, saved)) return saved as Locale
  for (const tag of [...preferences, fallback]) {
    if (!tag) continue
    try {
      const { language, region, script } = new Intl.Locale(tag.replaceAll('_', '-'))
      if (language === 'zh') {
        if (script === 'Hans' || script === 'Hant') return `zh-${script}`
        return ['TW', 'HK', 'MO'].includes(region ?? '') ? 'zh-Hant' : 'zh-Hans'
      }
      if (Object.hasOwn(languages, language)) return language as Locale
    } catch {
      /* A malformed preference must not hide later matches. */
    }
  }
  return 'en'
}

export let locale: Locale = 'en'
export function setLocale(next: Locale) {
  locale = next
}
export function t(key: Key, values: Record<string, string | number> = {}) {
  return (messages[locale][key]?.trim() || en[key]).replace(/\{(\w+)\}/g, (token, name) =>
    String(values[name] ?? token),
  )
}
export function fmt(n: number, digits = 3) {
  const raw = String(+n.toFixed(digits)).replace('-', '−')
  return locale === 'es' ? raw.replace('.', ',') : raw
}

export function formatSlope(value: number | null, markRounding = true) {
  if (value === null) return t('undefined')
  // At x = 0 on the cubic, a small nonzero h can give a slope below 0.0005.
  const tiny = value !== 0 && Math.abs(value) < 0.0005
  const digits = tiny ? 6 : 3
  const rounded = Math.abs(Number(value.toFixed(digits)) - value) > 1e-10
  return (rounded && (tiny || markRounding) ? '≈ ' : '') + fmt(value, digits)
}
