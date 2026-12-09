import { m } from '#lib/paraglide/messages.js';
import type { Locale } from '#lib/paraglide/runtime.js';

const RIGHT_TO_LEFT_LOCALES: readonly Locale[] = ['fa', 'ar'];

// Each language is listed under its own name, so these labels are intentionally not translated
export const LOCALE_NAMES: Record<Locale, string> = {
	en: 'English',
	de: 'Deutsch',
	fa: 'فارسی',
	ar: 'العربية',
	uk: 'Українська',
	ru: 'Русский'
};

export function textDirection(locale: Locale): 'ltr' | 'rtl' {
	return RIGHT_TO_LEFT_LOCALES.includes(locale) ? 'rtl' : 'ltr';
}

/**
 * Resolves a message by its key when it is shown rather than when it is stored, so text kept in
 * game state follows a language change instead of freezing in the language of the run's start.
 */
export function message(key: string): string {
	const fn = (m as Record<string, unknown>)[key];
	return typeof fn === 'function' ? (fn as () => string)() : key;
}
