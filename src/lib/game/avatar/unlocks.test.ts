import { describe, expect, it } from 'vitest';
import {
	DEFAULT_LOOK,
	isAvatarLook,
	LOOK_PARTS,
	LOOK_PRESETS,
	randomLook,
	type LookPart
} from './look';
import {
	GIFT_LOOKS,
	LOOK_UNLOCKS,
	PAID_LOOKS,
	giftCodeFor,
	giftLookFor,
	isPaid,
	paidLookFor,
	firstLockedPart,
	isUnlocked,
	nextUnlock,
	requirementMet,
	requirementShare,
	unlockFor,
	unlockProgress,
	unlockableValues,
	unlockedCount,
	type UnlockProgress
} from './unlocks';
import { newCareer } from '#lib/game/career/profile.js';
import { MODES } from '#lib/modes/registry.js';

/** Every game played, so game-locked looks open instead of failing unrelated assertions */
const ALL_MODES = Object.fromEntries(MODES.map((mode) => [mode.id, {}]));
import type { GameProgress } from './gameProgress';
import {
	loadMessages,
	locales,
	messageFileCount,
	messageKeys,
	messageParameters,
	missingMessages
} from '#lib/testing/messages.js';

/** What the other games have recorded for a player who has done nothing in them */
const NOTHING: GameProgress = {
	furyWon: 0,
	furyTotal: 15,
	venezuelaWon: 0,
	venezuelaTotal: 6,
	purrSolved: false,
	petrobrasStreak: 0,
	blocksBest: 0,
	beachheadAchievements: [],
	hackersNetwork: 0
};

/** ...and for one who has done everything */
const FINISHED: GameProgress = {
	...NOTHING,
	furyWon: 15,
	venezuelaWon: 6,
	purrSolved: true,
	petrobrasStreak: 10,
	blocksBest: 9001,
	hackersNetwork: 6,
	beachheadAchievements: [
		'first-landing',
		'archipelago',
		'armada',
		'veteran',
		'no-support',
		'heroic',
		'top-hq',
		'all-stars',
		'fortress'
	]
};

/** Every progress mode with a best score high enough for the score-locked looks */
const SCORES = { dronewall: { best: 2000 }, whack: { best: 3000 } };

/** A player with nothing earned yet, plus whatever the test cares about */
const progress = (overrides: Partial<UnlockProgress> = {}): UnlockProgress => ({
	level: 1,
	bestStreak: 0,
	modes: {},
	...overrides
});

describe('the extra looks', () => {
	it('names a real option of a real part for every unlock', () => {
		for (const unlock of LOOK_UNLOCKS) {
			expect(LOOK_PARTS[unlock.part]).toContain(unlock.value);
		}
		expect(unlockableValues('hat')).toContain('beret');
	});

	it('sells looks for Stars apart from the collection, open only once owned', () => {
		for (const look of PAID_LOOKS) {
			expect(LOOK_PARTS[look.part]).toContain(look.value);
			expect(
				LOOK_UNLOCKS.some((unlock) => unlock.part === look.part && unlock.value === look.value)
			).toBe(false);
			expect(isPaid(look)).toBe(true);
			expect(isUnlocked(look.part, look.value, progress({ level: 99 }))).toBe(false);
			const sku = look.requirement.kind === 'stars' ? look.requirement.sku : '';
			expect(paidLookFor(sku)).toBe(look);
			expect(isUnlocked(look.part, look.value, progress({ owned: [sku] }))).toBe(true);
		}
		// Buying never counts towards the collection that is earned by playing
		const owned = PAID_LOOKS.map((look) =>
			look.requirement.kind === 'stars' ? look.requirement.sku : ''
		);
		expect(unlockedCount(progress({ owned }))).toBe(0);
	});

	it('never lists the same part value or id twice', () => {
		const ids = LOOK_UNLOCKS.map((unlock) => unlock.id);
		const values = LOOK_UNLOCKS.map((unlock) => `${unlock.part}:${unlock.value}`);
		expect(new Set(ids).size).toBe(ids.length);
		expect(new Set(values).size).toBe(values.length);
	});

	it('leaves most options free and opens the extra ones only through progress', () => {
		const start = progress();
		for (const part of Object.keys(LOOK_PARTS) as LookPart[]) {
			for (const value of LOOK_PARTS[part]) {
				const guarded = unlockFor(part, value) !== undefined;
				expect(isUnlocked(part, value, start)).toBe(!guarded);
			}
		}
		expect(unlockedCount(start)).toBe(0);
		expect(
			unlockedCount(
				progress({
					level: 30,
					bestStreak: 7,
					modes: { ...ALL_MODES, ...SCORES },
					tycoon: ['maxed_all', 'tycoon_king'],
					games: FINISHED,
					referralCount: 30
				})
			)
		).toBe(LOOK_UNLOCKS.length);
	});

	it('opens a level look at the level, not before', () => {
		const purple = LOOK_UNLOCKS.find((unlock) => unlock.id === 'purple-shirt')!;
		expect(requirementMet(purple.requirement, progress({ level: 2 }))).toBe(false);
		expect(requirementMet(purple.requirement, progress({ level: 3 }))).toBe(true);
		expect(isUnlocked('shirtColor', '#b45cd6', progress({ level: 2 }))).toBe(false);
		expect(isUnlocked('shirtColor', '#b45cd6', progress({ level: 3 }))).toBe(true);
	});

	it('opens a streak look from the best streak ever, not the current one', () => {
		expect(isUnlocked('hat', 'ushanka', progress({ bestStreak: 2 }))).toBe(false);
		expect(isUnlocked('hat', 'ushanka', progress({ bestStreak: 3 }))).toBe(true);
		expect(isUnlocked('shirt', 'tank', progress({ bestStreak: 6 }))).toBe(false);
		expect(isUnlocked('shirt', 'tank', progress({ bestStreak: 7 }))).toBe(true);
	});

	it('opens a game look once that game has been played', () => {
		expect(isUnlocked('eyes', 'shades', progress())).toBe(false);
		expect(isUnlocked('eyes', 'shades', progress({ modes: { petrobras: {} } }))).toBe(true);
		// A different game does not count
		expect(isUnlocked('eyes', 'shades', progress({ modes: { redsquare: {} } }))).toBe(false);
	});

	it('never closes a look again when the player moves on', () => {
		const partly = progress({ level: 10, bestStreak: 7, modes: { redsquare: {} } });
		const later = progress({ level: 30, bestStreak: 30, modes: { redsquare: {}, petrobras: {} } });
		for (const unlock of LOOK_UNLOCKS) {
			if (requirementMet(unlock.requirement, partly)) {
				expect(requirementMet(unlock.requirement, later)).toBe(true);
				expect(isUnlocked(unlock.part, unlock.value, later)).toBe(true);
			}
		}
	});

	it('counts what is collected and points at the closest goal', () => {
		expect(unlockedCount(progress({ level: 10, modes: ALL_MODES }))).toBeGreaterThanOrEqual(3);
		const close = nextUnlock(progress({ level: 4, bestStreak: 2 }));
		expect(close?.id).toBe('helmet');
		expect(requirementShare(close!.requirement, progress({ level: 4 }))).toBeCloseTo(0.8);
		expect(
			nextUnlock(
				progress({
					level: 30,
					bestStreak: 7,
					modes: { ...ALL_MODES, ...SCORES },
					tycoon: ['maxed_all', 'tycoon_king'],
					games: FINISHED,
					referralCount: 30
				})
			)
		).toBeNull();
	});

	it('measures how far a requirement is done, between zero and one', () => {
		expect(requirementShare({ kind: 'level', level: 10 }, progress({ level: 0 }))).toBe(0);
		expect(requirementShare({ kind: 'level', level: 10 }, progress({ level: 5 }))).toBe(0.5);
		expect(requirementShare({ kind: 'level', level: 10 }, progress({ level: 20 }))).toBe(1);
		expect(requirementShare({ kind: 'streak', days: 7 }, progress({ bestStreak: 14 }))).toBe(1);
		expect(requirementShare({ kind: 'mode', mode: 'redsquare' }, progress())).toBe(0);
		expect(
			requirementShare({ kind: 'mode', mode: 'redsquare' }, progress({ modes: { redsquare: {} } }))
		).toBe(1);
	});

	it('reads the progress out of a career profile', () => {
		const profile = { ...newCareer(new Date(2026, 9, 27, 12)), bestStreak: 4 };
		expect(unlockProgress(profile, 7)).toEqual({
			level: 7,
			bestStreak: 4,
			modes: profile.modes,
			tycoon: [],
			games: undefined,
			referralCount: undefined,
			owned: [],
			giftCodes: []
		});
	});

	it('opens the monocle for maxing every producer and the cylinder for 25 restarts', () => {
		const monocle = unlockFor('hat', 'monocle')!;
		const cylinder = unlockFor('hat', 'cylinder')!;
		expect(monocle.requirement).toEqual({ kind: 'tycoon', achievement: 'maxed_all' });
		expect(cylinder.requirement).toEqual({ kind: 'tycoon', achievement: 'tycoon_king' });
		expect(requirementMet(monocle.requirement, progress())).toBe(false);
		expect(requirementMet(monocle.requirement, progress({ tycoon: ['tycoon_king'] }))).toBe(false);
		expect(requirementMet(monocle.requirement, progress({ tycoon: ['maxed_all'] }))).toBe(true);
		expect(requirementMet(cylinder.requirement, progress({ tycoon: ['tycoon_king'] }))).toBe(true);
		expect(requirementShare(cylinder.requirement, progress())).toBe(0);
	});

	it('opens the pelican beak for winning every Magyar level and the mustache for every El Presidente level', () => {
		const beak = unlockFor('nose', 'beak')!;
		const mustache = unlockFor('facial', 'mustache')!;
		expect(beak.requirement.kind).toBe('fury');
		expect(mustache.requirement.kind).toBe('venezuela');
		expect(requirementMet(beak.requirement, progress())).toBe(false);
		const almost = { ...NOTHING, furyWon: 14, furyTotal: 15, venezuelaWon: 5, venezuelaTotal: 6 };
		expect(requirementMet(beak.requirement, progress({ games: almost }))).toBe(false);
		expect(requirementShare(beak.requirement, progress({ games: almost }))).toBeCloseTo(14 / 15);
		expect(requirementMet(mustache.requirement, progress({ games: almost }))).toBe(false);
		expect(requirementMet(beak.requirement, progress({ games: FINISHED }))).toBe(true);
		expect(requirementMet(mustache.requirement, progress({ games: FINISHED }))).toBe(true);
	});

	it('opens the cat ears once the Purr Pentagram is solved', () => {
		const ears = unlockFor('hat', 'cat-ears')!;
		expect(requirementMet(ears.requirement, progress())).toBe(false);
		expect(requirementMet(ears.requirement, progress({ games: NOTHING }))).toBe(false);
		expect(
			requirementMet(ears.requirement, progress({ games: { ...NOTHING, purrSolved: true } }))
		).toBe(true);
	});

	it('opens the Lula hat with a streak of ten in Petrobras', () => {
		const lula = unlockFor('hat', 'lula')!;
		expect(lula.requirement).toEqual({ kind: 'petrobras', streak: 10 });
		expect(
			requirementMet(lula.requirement, progress({ games: { ...NOTHING, petrobrasStreak: 9 } }))
		).toBe(false);
		expect(
			requirementMet(lula.requirement, progress({ games: { ...NOTHING, petrobrasStreak: 10 } }))
		).toBe(true);
		expect(
			requirementShare(lula.requirement, progress({ games: { ...NOTHING, petrobrasStreak: 5 } }))
		).toBe(0.5);
	});

	it('opens the Trump suit for a Block Puzzle score over 9000', () => {
		const suit = unlockFor('shirt', 'trump-suit')!;
		expect(
			requirementMet(suit.requirement, progress({ games: { ...NOTHING, blocksBest: 9000 } }))
		).toBe(false);
		expect(
			requirementMet(suit.requirement, progress({ games: { ...NOTHING, blocksBest: 9001 } }))
		).toBe(true);
	});

	it('leaves locked options out of a surprise look', () => {
		const start = progress();
		const allowed = (part: LookPart, value: string) => isUnlocked(part, value, start);
		for (let seed = 1; seed <= 300; seed++) {
			const look = randomLook(seed, allowed);
			expect(isAvatarLook(look)).toBe(true);
			for (const [part, value] of Object.entries(look)) {
				if (part === 'version') continue;
				expect(isUnlocked(part as LookPart, value as string, start)).toBe(true);
			}
		}
	});

	it('still draws a valid look when every option of a part would be locked', () => {
		const nothingAllowed = () => false;
		expect(isAvatarLook(randomLook(9, nothingAllowed))).toBe(true);
		expect(randomLook(9, nothingAllowed)).toEqual(DEFAULT_LOOK);
	});

	it('opens the Beachhead cap and ogre ears with the hardest achievements', () => {
		const cap = unlockFor('hat', 'cap')!;
		const ears = unlockFor('hat', 'ogre-ears')!;
		expect(requirementMet(cap.requirement, progress())).toBe(false);
		expect(requirementMet(ears.requirement, progress())).toBe(false);
		const stars = { ...NOTHING, beachheadAchievements: ['all-stars'] };
		const fortress = { ...NOTHING, beachheadAchievements: ['fortress'] };
		expect(requirementMet(cap.requirement, progress({ games: stars }))).toBe(true);
		expect(requirementMet(ears.requirement, progress({ games: stars }))).toBe(false);
		expect(requirementMet(cap.requirement, progress({ games: fortress }))).toBe(false);
		expect(requirementMet(ears.requirement, progress({ games: fortress }))).toBe(true);
		expect(requirementShare(ears.requirement, progress({ games: stars }))).toBe(0);
		expect(requirementShare(ears.requirement, progress({ games: fortress }))).toBe(1);
	});

	it('names the first locked part of a ready-made look', () => {
		const hitman = LOOK_PRESETS.find((preset) => preset.id === 'agent-47')!;
		const ogre = LOOK_PRESETS.find((preset) => preset.id === 'ogre')!;
		expect(firstLockedPart(hitman.look, progress())?.unlock.id).toBe('suit');
		expect(firstLockedPart(hitman.look, progress({ level: 10, modes: ALL_MODES }))).toBeNull();
		expect(firstLockedPart(ogre.look, progress({ level: 10, modes: ALL_MODES }))?.unlock.id).toBe(
			'alien-skin'
		);
		const beachhead = {
			...NOTHING,
			beachheadAchievements: ['all-stars', 'fortress']
		};
		expect(
			firstLockedPart(ogre.look, progress({ level: 30, games: beachhead, modes: ALL_MODES }))
		).toBeNull();
	});
});

describe('the extra look messages', () => {
	it('exist in every language', () => {
		expect(messageFileCount()).toBe(locales.length);
		expect(missingMessages(['avatar_'])).toEqual([]);
	});

	it('name the same parameters in every language', () => {
		const keys = messageKeys(['avatar_']);
		expect(keys).toContain('avatar_unlocked_progress');
		for (const locale of locales) {
			const messages = loadMessages(locale);
			for (const key of keys) {
				expect(messageParameters(messages[key])).toEqual(
					messageParameters(loadMessages('en')[key])
				);
			}
		}
	});

	it('unlocks the Matrix coat once the whole hacker network is found', () => {
		const coat = unlockFor('shirt', 'matrix-coat')!;
		expect(
			requirementMet(coat.requirement, progress({ games: { ...NOTHING, hackersNetwork: 5 } }))
		).toBe(false);
		expect(
			requirementMet(coat.requirement, progress({ games: { ...NOTHING, hackersNetwork: 6 } }))
		).toBe(true);
	});
});

describe('the wider cosmetic catalogue', () => {
	it('keeps only a small starter set free from the beginning', () => {
		const free = (Object.keys(LOOK_PARTS) as LookPart[]).flatMap((part) =>
			LOOK_PARTS[part]
				.filter((value) => unlockFor(part, value) === undefined)
				.map((value) => `${part}:${value}`)
		);
		expect(free.length).toBeLessThanOrEqual(20);
	});

	it('gives every game at least one unlockable look', () => {
		for (const mode of MODES) {
			const covers = LOOK_UNLOCKS.some((unlock) =>
				JSON.stringify(unlock.requirement).includes(`"${mode.id}"`)
			);
			expect(covers, mode.id).toBe(true);
		}
	});

	it('opens every game look once that game was played, career reward or not', () => {
		const profile = newCareer(new Date(2026, 9, 27, 12));
		for (const mode of MODES) {
			// The career rewards only some modes; the rest count through what was played locally
			const progress = unlockProgress(profile, 1, [], undefined, undefined, [], [], [mode.id]);
			const playBased = LOOK_UNLOCKS.filter(
				(unlock) =>
					(unlock.requirement.kind === 'mode' || unlock.requirement.kind === 'game') &&
					JSON.stringify(unlock.requirement).includes(`"${mode.id}"`)
			);
			// A game whose look needs a score or an achievement has its own way in
			if (playBased.length === 0) continue;
			expect(
				playBased.some((unlock) => requirementMet(unlock.requirement, progress)),
				mode.id
			).toBe(true);
		}
	});

	it('opens the four free gift looks only after their codes are redeemed', () => {
		expect(GIFT_LOOKS).toHaveLength(4);
		for (const look of GIFT_LOOKS) {
			if (look.requirement.kind !== 'gift') continue;
			expect(isUnlocked(look.part, look.value, progress())).toBe(false);
			expect(
				isUnlocked(look.part, look.value, progress({ giftCodes: [look.requirement.code] }))
			).toBe(true);
		}
	});

	it('maps claimed gift part values to their local gift codes and back', () => {
		for (const look of GIFT_LOOKS) {
			if (look.requirement.kind !== 'gift') continue;
			expect(giftCodeFor(look.part, look.value)).toBe(look.requirement.code);
			expect(giftLookFor(look.part, look.value)).toBe(look);
		}
		expect(giftCodeFor('hat', 'tinfoil')).toBeNull();
		expect(giftCodeFor('shirt', 'tee')).toBeNull();
		expect(giftLookFor('shirtColor', '#00a8ff')).toBe(
			GIFT_LOOKS.find((look) => look.requirement.kind === 'gift' && look.requirement.code === 'SKY')
		);
	});
});
