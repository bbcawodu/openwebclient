import { DEFAULT_LOCALES } from './locales.js';

const RTL_LOCALES = new Set(['ar', 'he', 'fa', 'ur']);

export function createI18n({
  locale = 'en-US',
  dictionaries = DEFAULT_LOCALES,
  eventBus = null,
} = {}) {
  let activeLocale = locale;
  const dicts = { ...DEFAULT_LOCALES, ...dictionaries };

  function getDirection(loc = activeLocale) {
    const lang = String(loc || 'en').split('-')[0].toLowerCase();
    return RTL_LOCALES.has(lang) ? 'rtl' : 'ltr';
  }

  function setLocale(nextLocale) {
    activeLocale = nextLocale;
    const dir = getDirection(nextLocale);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = dir;
    }
    if (eventBus) {
      eventBus.emit('i18n:change', { locale: activeLocale, dir });
    }
    return { locale: activeLocale, dir };
  }

  function registerDictionary(loc, entries) {
    dicts[loc] = { ...(dicts[loc] || {}), ...entries };
  }

  function t(key, vars = {}) {
    const langPrefix = activeLocale.split('-')[0];
    const table = dicts[activeLocale] || dicts[langPrefix] || dicts['en-US'] || {};
    const template = table[key] ?? dicts['en-US']?.[key] ?? key;
    return String(template).replace(/\{\{(\w+)\}\}/g, (_, k) =>
      vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`,
    );
  }

  function tPlural(baseKey, count, vars = {}) {
    const suffix = Number(count) === 1 ? 'one' : 'other';
    return t(`${baseKey}.${suffix}`, { count, ...vars });
  }

  return Object.freeze({
    getLocale: () => activeLocale,
    getSupportedLocales: () => Object.keys(dicts),
    getDirection,
    setLocale,
    registerDictionary,
    t,
    tPlural,
  });
}
