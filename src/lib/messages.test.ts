import { describe, expect, it } from 'vitest';
import {
	baseLocale,
	hasPersianScript,
	loadMessages,
	locales,
	messageFileCount,
	messageKeys,
	messageParameters,
	missingMessages
} from './testing/messages';

const base = loadMessages(baseLocale);
const translations = locales.filter((locale) => locale !== baseLocale);

describe('message files', () => {
	it('exist for exactly the six supported languages', () => {
		expect([...locales].sort()).toEqual(['ar', 'de', 'en', 'fa', 'ru', 'uk']);
		expect(messageFileCount()).toBe(locales.length);
	});

	it.each(translations)('%s has exactly the same keys as the base language', (locale) => {
		const translated = loadMessages(locale);
		const missing = Object.keys(base).filter((key) => !(key in translated));
		const extra = Object.keys(translated).filter((key) => !(key in base));
		expect({ missing, extra }).toEqual({ missing: [], extra: [] });
	});

	it.each(locales)('%s has no empty messages', (locale) => {
		const empty = Object.entries(loadMessages(locale))
			.filter(([, value]) => typeof value !== 'string' || value.trim() === '')
			.map(([key]) => key);
		expect(empty).toEqual([]);
	});

	it.each(translations)('%s uses the same parameters as the base language', (locale) => {
		const translated = loadMessages(locale);
		for (const key of Object.keys(base)) {
			expect(messageParameters(translated[key] ?? ''), key).toEqual(messageParameters(base[key]));
		}
	});
});

describe('message helpers for new modes', () => {
	it('finds keys by prefix and reports a prefix that matches nothing', () => {
		expect(messageKeys(['game_']).length).toBeGreaterThan(0);
		expect(missingMessages(['game_'])).toEqual([]);
		expect(missingMessages(['no_such_prefix_'])).toEqual(['no keys start with "no_such_prefix_"']);
	});

	it('recognises Persian text', () => {
		expect(hasPersianScript('ادامه')).toBe(true);
		expect(hasPersianScript('Resume')).toBe(false);
	});

	it('has Persian text in the shared pause, game-over and About messages', () => {
		const fa = loadMessages('fa');
		const keys = messageKeys(['game_', 'gameover_', 'about_']);
		const untranslated = keys.filter((key) => !hasPersianScript(fa[key]));
		expect(untranslated).toEqual([]);
	});
});

const ZWNJ = '\u200c';

const FA_VERB_STEMS = [
	'آی',
	'آور',
	'ارز',
	'افت',
	'افزا',
	'افزای',
	'انداز',
	'ایست',
	'باز',
	'بخش',
	'بر',
	'بلع',
	'بند',
	'بین',
	'ترس',
	'ترسان',
	'توان',
	'تپ',
	'جنگ',
	'چسب',
	'چرخ',
	'چرخان',
	'چین',
	'خر',
	'خز',
	'خند',
	'خواست',
	'خواه',
	'خوان',
	'خورد',
	'خور',
	'دار',
	'دان',
	'درخش',
	'درد',
	'ده',
	'دود',
	'دوی',
	'دید',
	'ران',
	'رس',
	'رسان',
	'رفت',
	'رو',
	'رود',
	'روی',
	'ریز',
	'زن',
	'ساز',
	'سای',
	'سوز',
	'سوزان',
	'شد',
	'شمار',
	'شنو',
	'شک',
	'شکن',
	'غر',
	'غلت',
	'فرست',
	'فروش',
	'فهم',
	'کار',
	'کش',
	'کوب',
	'کوش',
	'گذارد',
	'گذار',
	'گذران',
	'گذر',
	'گرد',
	'گردان',
	'گریز',
	'گو',
	'گیر',
	'یاب',
	'نام',
	'نشین',
	'نوش',
	'نویس',
	'وز',
	'پای',
	'پذیر',
	'پر',
	'پران',
	'پرد',
	'پرداز',
	'پرست',
	'پرس',
	'پوش',
	'پوشان',
	'پیوند',
	'پیچ',
	'مان',
	'میر',
	'کرد',
	'گرفت',
	'ساخت'
];
const FA_VERB_ENDINGS = new Set(['د', 'م', 'ی', 'یم', 'ید', 'ند', 'ن', 'مش', 'یمش', 'دش', 'تش']);
const FA_BARE_VERB_FORMS = new Set([
	'شد',
	'توان',
	'خواست',
	'کرد',
	'دید',
	'داشت',
	'رفت',
	'بود',
	'گشت'
]);
// میدانی is the adjective "field" (توپخانه میدانی), not the verb "you know"
const FA_NON_VERB_MI_WORDS = new Set(['میدانی']);

function isFaVerbForm(word: string): boolean {
	if (FA_BARE_VERB_FORMS.has(word)) return true;
	return FA_VERB_STEMS.some((stem) => {
		if (!word.startsWith(stem)) return false;
		return FA_VERB_ENDINGS.has(word.slice(stem.length));
	});
}

const FA_BAD_COMPOUNDS = [
	{ wrong: 'پیش بینی', right: 'پیش' + ZWNJ + 'بینی' },
	{ wrong: 'جا خالی', right: 'جاخالی' },
	{ wrong: 'بههمه', right: 'به همه' },
	{ wrong: 'قویتر', right: 'قوی' + ZWNJ + 'تر' },
	{ wrong: 'سریعتر', right: 'سریع' + ZWNJ + 'تر' },
	{ wrong: 'تراشههایمان', right: 'تراشه' + ZWNJ + 'هایمان' },
	{ wrong: 'پروندهای', right: 'پرونده' + ZWNJ + 'ای' },
	{ wrong: 'پاکسازی', right: 'پاک' + ZWNJ + 'سازی' },
	{ wrong: 'بهگونهای', right: 'به' + ZWNJ + 'گونه' + ZWNJ + 'ای' },
	{ wrong: 'لحظهای', right: 'لحظه' + ZWNJ + 'ای' },
	{ wrong: 'مصالحهای', right: 'مصالحه' + ZWNJ + 'ای' },
	{ wrong: 'ایدهای', right: 'ایده' + ZWNJ + 'ای' },
	{ wrong: 'رهاسازی', right: 'رها' + ZWNJ + 'سازی' },
	{ wrong: 'بازسازی', right: 'باز' + ZWNJ + 'سازی' },
	{ wrong: 'خنککننده', right: 'خنک' + ZWNJ + 'کننده' },
	{ wrong: 'آسیبپذیر', right: 'آسیب' + ZWNJ + 'پذیر' }
];

// Words whose ending looks like a plural/comparative suffix but is part of the word
const FA_LEXICAL_SUFFIX_WORDS = new Set([
	'بهتر',
	'بهترین',
	'بیشتر',
	'بیشترین',
	'خاکستر',
	'دیتاسنتر',
	'فیلتر',
	'هلیکوپتر',
	'پوستر',
	'کیلومتر',
	'اینتر',
	'دختر',
	'دفتر',
	'شاتر',
	'انتها',
	'انتهای',
	'تنها',
	'شانگهای'
]);
const FA_NON_JOINING_ENDINGS = /[ادذرزژو]$/u;
const FA_PLURAL_SUFFIX =
	/^(.+?)(هایمان|هایتان|هایشان|هاییم|هایید|هایند|هایی|های|هایم|هایت|هایش|ها)$/u;

const LATIN_NAME_ALLOWLIST = new Set([
	'beachhead_achievement_reward',
	'beachhead_building_himars',
	'career_xp',
	'chess_card_himars_name',
	'dronewall_himars_name',
	'dronewall_power_stormshadow_name',
	'droneworks_drone_flamingo',
	'droneworks_drone_freyja',
	'droneworks_drone_pelikan',
	'flamingo_strike_slogan',
	'gameover_reward_xp',
	'hackers_dogelite',
	'hackers_firewall_stolen',
	'hackers_hw_cpu',
	'hackers_hw_gpu',
	'hackers_hw_ram',
	'hackers_prog_coffee',
	'hackers_prog_miner',
	'hackers_prog_selfie',
	'hackers_stat_coins',
	'hackers_term_hack',
	'hackers_term_help_fun',
	'mode_boxfight_name',
	'mode_fury_name',
	'mode_petrobras_name',
	'mode_slider_name',
	'raid_campaign_marker_terminal',
	'rareearth_toast_deliver_combo',
	'sondage_cameo_label',
	'sondage_candidate_name',
	'sondage_poll_rival',
	'sondage_state_rival',
	'stars_title',
	'steelarena_class_bmp',
	'steelarena_class_grad',
	'steelarena_class_msta',
	'steelarena_class_pantsir',
	'steelarena_class_t72',
	'steelarena_class_t90',
	'veto_hud_multiplier'
]);

describe('Persian message quality', () => {
	const fa = loadMessages('fa');

	it('has no standalone می or نمی before a verb', () => {
		const problems: string[] = [];
		for (const [key, value] of Object.entries(fa)) {
			for (const match of value.matchAll(
				/(^|[^\p{Script=Arabic}\u200c])(ن?می)\s+([\p{Script=Arabic}\u200c]+)/gu
			)) {
				const nextWord = match[3];
				if (isFaVerbForm(nextWord) && !FA_NON_VERB_MI_WORDS.has(nextWord)) {
					problems.push(`${key}: "${match[0].trim()}"`);
				}
			}
		}
		expect(problems).toEqual([]);
	});

	it('has no glued می or نمی verb prefixes', () => {
		const problems: string[] = [];
		for (const [key, value] of Object.entries(fa)) {
			for (const word of value.match(/[\p{L}\u200c]+/gu) ?? []) {
				for (const segment of word.split(ZWNJ)) {
					if (FA_NON_VERB_MI_WORDS.has(segment)) continue;
					const match = /^(?:(?:بر|در|ور|باز|فرو)?)(ن?می)(.+)$/u.exec(segment);
					if (match && isFaVerbForm(match[2])) {
						problems.push(`${key}: "${segment}"`);
					}
				}
			}
		}
		expect(problems).toEqual([]);
	});

	it('has no malformed compounds', () => {
		const problems: string[] = [];
		for (const [key, value] of Object.entries(fa)) {
			for (const { wrong, right } of FA_BAD_COMPOUNDS) {
				if (value.includes(wrong)) problems.push(`${key}: "${wrong}" -> "${right}"`);
			}
		}
		expect(problems).toEqual([]);
	});

	it('uses half-spaces for plural and comparative suffixes', () => {
		const problems: string[] = [];
		for (const [key, value] of Object.entries(fa)) {
			for (const word of value.match(/[\p{Script=Arabic}\u200c]+/gu) ?? []) {
				if (word.includes(ZWNJ) || FA_LEXICAL_SUFFIX_WORDS.has(word)) continue;
				const plural = FA_PLURAL_SUFFIX.exec(word);
				if (plural && plural[1].length >= 2) {
					const [, base, suffix] = plural;
					const indefinitePlural = (suffix === 'های' || suffix === 'هایی') && base.endsWith('ه');
					if (!FA_NON_JOINING_ENDINGS.test(base) && !indefinitePlural) {
						problems.push(`${key}: "${word}" -> "${base}${ZWNJ}${suffix}"`);
						continue;
					}
				}
				const comparative = /^(.+?)(تر|ترین)$/u.exec(word);
				if (
					comparative &&
					comparative[1].length >= 2 &&
					!FA_NON_JOINING_ENDINGS.test(comparative[1])
				) {
					problems.push(`${key}: "${word}" -> "${comparative[1]}${ZWNJ}${comparative[2]}"`);
				}
			}
		}
		expect(problems).toEqual([]);
	});

	it('has no half-space next to whitespace', () => {
		const problems = Object.entries(fa)
			.filter(([, value]) => value.includes(`${ZWNJ} `) || value.includes(` ${ZWNJ}`))
			.map(([key]) => key);
		expect(problems).toEqual([]);
	});

	it('has no leftover mixed-English fragments', () => {
		const bad = [/those/u, /شلیکbig/u, /plan کنید/u, /هدیه ای/u];
		const problems: string[] = [];
		for (const [key, value] of Object.entries(fa)) {
			for (const pattern of bad) if (pattern.test(value)) problems.push(`${key}: ${pattern}`);
		}
		expect(problems).toEqual([]);
	});
});

describe('message hygiene', () => {
	it('has no zero-width non-joiner in Arabic messages', () => {
		const problems = Object.entries(loadMessages('ar'))
			.filter(([, value]) => value.includes(ZWNJ))
			.map(([key]) => key);
		expect(problems).toEqual([]);
	});

	it('separates Latin words from Persian text with a half-space or space', () => {
		const problems = Object.entries(loadMessages('fa'))
			.filter(([, value]) => /\p{Script=Latin}\p{Script=Arabic}/u.test(value))
			.map(([key]) => key);
		expect(problems).toEqual([]);
	});

	it('has no parenthesized grammatical suffixes in the translated text', () => {
		const problems: string[] = [];
		for (const locale of ['ar', 'fa', 'ru', 'uk']) {
			for (const [key, value] of Object.entries(loadMessages(locale))) {
				if (/\p{L}\([\p{L}]\)/u.test(value)) problems.push(`${locale}:${key}`);
			}
		}
		expect(problems).toEqual([]);
	});

	it('has no missing space after sentence punctuation', () => {
		const problems: string[] = [];
		for (const locale of translations) {
			for (const [key, value] of Object.entries(loadMessages(locale))) {
				const cleaned = value
					.replace(/\{[^}]*\}/g, '')
					.replace(/\.exe\b/g, '')
					.replace(/غ\.ب/g, '');
				if (/[.,!?;:،؛؟](?=\p{L})/u.test(cleaned)) problems.push(`${locale}:${key}`);
			}
		}
		expect(problems).toEqual([]);
	});

	it('has no comma glued to an em dash', () => {
		const problems: string[] = [];
		for (const locale of translations) {
			for (const [key, value] of Object.entries(loadMessages(locale))) {
				if (/—\s*,/.test(value)) problems.push(`${locale}:${key}`);
			}
		}
		expect(problems).toEqual([]);
	});
});

describe('German message quality', () => {
	const de = loadMessages('de');

	it('has no leftover English words or truncated copy', () => {
		const bad = [
			/\bMaze\b/u,
			/\bFoundry\b/u,
			/\bAds\b/u,
			/\bKills\b/u,
			/\bTo the moon\b/u,
			/\bZiel erreich\b/u
		];
		const problems: string[] = [];
		for (const [key, value] of Object.entries(de)) {
			for (const pattern of bad) if (pattern.test(value)) problems.push(`${key}: ${pattern}`);
		}
		expect(problems).toEqual([]);
	});
});

describe('translation script coverage', () => {
	it.each(['fa', 'ar', 'ru', 'uk'])('%s is translated or an allowlisted Latin name', (locale) => {
		const script = locale === 'fa' || locale === 'ar' ? /\p{Script=Arabic}/u : /[\u0400-\u04FF]/u;
		const untranslated = Object.entries(loadMessages(locale))
			.filter(([key, value]) => {
				if (script.test(value)) return false;
				const withoutParameters = value.replace(/\{[^}]*\}/g, '');
				if (!/\p{Script=Latin}/u.test(withoutParameters)) return false;
				return !LATIN_NAME_ALLOWLIST.has(key);
			})
			.map(([key]) => key);
		expect(untranslated).toEqual([]);
	});
});
