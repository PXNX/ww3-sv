import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { CARDS, RARITIES, RARITY_SPECS, REGIONS, cardById, cardsOf } from './cards.js';
import {
	GRADE_MULTIPLIER,
	UPGRADE_MAX,
	ZERO_UPGRADES,
	beginHarvest,
	buyUpgrade,
	carryCap,
	carryFind,
	claimRegionReward,
	cut,
	cutAccuracy,
	gradeOf,
	harvestCoins,
	harvestRecord,
	lightRadius,
	newSave,
	parseSave,
	recordFind,
	regionReward,
	sellAll,
	sellFind,
	stepHarvest,
	streakMultiplier,
	upgradeCost,
	type Harvest
} from './state.js';

const random = () => createRandom(11);

/** A harvest with the marker parked exactly in the middle of its zone */
function centred(harvest: Harvest): Harvest {
	const centre = (harvest.zone.start + harvest.zone.end) / 2;
	return { ...harvest, needle: centre };
}

/** A harvest with the marker at the edge of the bar, far from the zone */
function outside(harvest: Harvest): Harvest {
	const centre = (harvest.zone.start + harvest.zone.end) / 2;
	return { ...harvest, needle: centre > 0.5 ? 0 : 1 };
}

describe('the catalogue', () => {
	it('has unique card ids', () => {
		const ids = CARDS.map((card) => card.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every region its own cards', () => {
		for (const region of REGIONS) {
			expect(cardsOf(region.id).length).toBeGreaterThanOrEqual(4);
		}
	});

	it('orders rarities from common to mythic', () => {
		expect(RARITIES[0]).toBe('common');
		expect(RARITIES.at(-1)).toBe('mythic');
		for (const rarity of RARITIES) expect(RARITY_SPECS[rarity].value).toBeGreaterThan(0);
	});
});

describe('the cutting minigame', () => {
	const spawn = { card: 'gtx-480', mutation: null } as const;

	it('starts a marker that sweeps and bounces inside the bar', () => {
		let harvest = beginHarvest(spawn, random(), ZERO_UPGRADES);
		for (let i = 0; i < 400; i++) {
			harvest = stepHarvest(harvest, 16);
			expect(harvest.needle).toBeGreaterThanOrEqual(0);
			expect(harvest.needle).toBeLessThanOrEqual(1);
		}
	});

	it('scores a cut by how centred it is', () => {
		const harvest = beginHarvest(spawn, random(), ZERO_UPGRADES);
		expect(cutAccuracy(centred(harvest))).toBe(1);
		const edge = { ...harvest, needle: harvest.zone.start };
		expect(cutAccuracy(edge)).toBe(0);
		expect(cutAccuracy(outside(harvest))).toBe(0);
	});

	it('needs as many cuts as the rarity says, each harder than the last', () => {
		const harvest = beginHarvest(
			{ card: 'foundry-sample', mutation: null },
			random(),
			ZERO_UPGRADES
		);
		expect(harvest.cuts).toBe(2);
		const first = cut(centred(harvest), random(), ZERO_UPGRADES);
		expect(first.round).toBe(1);
		expect(first.zone.end - first.zone.start).toBeLessThan(harvest.zone.end - harvest.zone.start);
		expect(first.speed).toBeGreaterThan(harvest.speed);
		const second = cut(centred(first), random(), ZERO_UPGRADES);
		expect(second.round).toBe(2);
	});

	it('grades a clean cut better than a missed one', () => {
		const harvest = beginHarvest({ card: 'titan-garage', mutation: null }, random(), ZERO_UPGRADES);
		const clean = cut(centred(harvest), random(), ZERO_UPGRADES);
		expect(gradeOf(clean)).toBe('perfect');
		const missed = cut(outside(harvest), random(), ZERO_UPGRADES);
		expect(gradeOf(missed)).toBe('rough');
	});

	it('pays more for a better cut and a mutation', () => {
		const harvest = beginHarvest(spawn, random(), ZERO_UPGRADES);
		const plain = harvestCoins(cut(centred(harvest), random(), ZERO_UPGRADES));
		const mutated = harvestCoins(
			cut(centred({ ...harvest, mutation: 'prismatic' }), random(), ZERO_UPGRADES)
		);
		expect(mutated).toBeGreaterThan(plain * 5);
		expect(GRADE_MULTIPLIER.perfect).toBeGreaterThan(GRADE_MULTIPLIER.rough);
	});

	it('records what the harvest found', () => {
		const harvest = cut(
			centred(beginHarvest(spawn, random(), ZERO_UPGRADES)),
			random(),
			ZERO_UPGRADES
		);
		const record = harvestRecord(harvest);
		expect(record.card).toBe('gtx-480');
		expect(record.grade).toBe('perfect');
		expect(record.coins).toBe(harvestCoins(harvest));
	});

	it('lets the screwdriver widen the zone and the lens slow the marker', () => {
		const plain = beginHarvest(spawn, random(), ZERO_UPGRADES);
		const helped = beginHarvest(spawn, random(), {
			...ZERO_UPGRADES,
			lens: 3,
			screwdriver: 3
		});
		expect(helped.speed).toBeLessThan(plain.speed);
		expect(helped.zone.end - helped.zone.start).toBeGreaterThan(plain.zone.end - plain.zone.start);
	});
});

describe('the save', () => {
	it('records a find: count, best grade and mutation, but no coins yet', () => {
		const save = newSave();
		expect(recordFind(save, { card: 'voodoo', mutation: 'golden', grade: 'good', coins: 60 })).toBe(
			true
		);
		expect(recordFind(save, { card: 'voodoo', mutation: null, grade: 'rough', coins: 10 })).toBe(
			false
		);
		expect(save.collection.voodoo).toEqual({ count: 2, best: 'good' });
		expect(save.coins).toBe(0);
		expect(save.mutations).toEqual(['golden']);
		expect(save.harvested).toBe(2);
		// The biggest VRAM ever collected on one card is kept
		expect(save.bestVram).toBe(0);
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'good', coins: 90, vramGb: 18 });
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'good', coins: 40, vramGb: 9 });
		expect(save.bestVram).toBe(18);
	});

	it('keeps the best grade when a worse cut comes later', () => {
		const save = newSave();
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'perfect', coins: 100 });
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'rough', coins: 5 });
		expect(save.collection.voodoo?.best).toBe('perfect');
	});

	it('builds a find streak on good cuts, caps its bonus and breaks it on a rough one', () => {
		const save = newSave();
		expect(streakMultiplier(0)).toBe(1);
		for (let i = 0; i < 7; i++) {
			recordFind(save, { card: 'voodoo', mutation: null, grade: 'good', coins: 10 });
		}
		expect(save.streak).toBe(7);
		expect(save.bestStreak).toBe(7);
		// The bonus stops at the cap, however long the streak runs
		expect(streakMultiplier(save.streak)).toBe(streakMultiplier(5));
		expect(streakMultiplier(5)).toBeGreaterThan(1);
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'rough', coins: 10 });
		expect(save.streak).toBe(0);
		expect(save.bestStreak).toBe(7);
		// A perfect cut keeps it too
		recordFind(save, { card: 'voodoo', mutation: null, grade: 'perfect', coins: 10 });
		expect(save.streak).toBe(1);
	});

	it('reads the streak back from the save, clamped', () => {
		const save = newSave();
		save.streak = 4;
		save.bestStreak = 9;
		const stored = JSON.parse(JSON.stringify(save));
		const parsed = parseSave(stored)!;
		expect(parsed.streak).toBe(4);
		expect(parsed.bestStreak).toBe(9);
		const broken = parseSave({ ...stored, streak: -3, bestStreak: 'x' })!;
		expect(broken.streak).toBe(0);
		expect(broken.bestStreak).toBe(0);
	});

	it('pays a region index once it is complete, and only once', () => {
		const save = newSave();
		const cards = cardsOf('valley');
		const reward = regionReward('valley');
		expect(reward).toBeGreaterThan(0);
		recordFind(save, { card: cards[0]!.id, mutation: null, grade: 'good', coins: 10 });
		expect(claimRegionReward(save, cards[0]!.id)).toBe(0);
		for (const card of cards.slice(1)) {
			recordFind(save, { card: card.id, mutation: null, grade: 'good', coins: 10 });
		}
		expect(save.coins).toBe(0);
		expect(claimRegionReward(save, cards.at(-1)!.id)).toBe(reward);
		expect(save.coins).toBe(reward);
		expect(claimRegionReward(save, cards[0]!.id)).toBe(0);
		expect(save.coins).toBe(reward);
		// The paid region survives the save round trip
		const parsed = parseSave(JSON.parse(JSON.stringify(save)))!;
		expect(parsed.rewardedRegions).toContain('valley');
	});

	it('carries finds up to the backpack and sells them for coins', () => {
		const save = newSave();
		for (let i = 0; i < carryCap(save.upgrades); i++) {
			expect(carryFind(save, { card: 'voodoo', mutation: null, grade: 'good', coins: 20 })).toBe(
				true
			);
		}
		expect(carryFind(save, { card: 'voodoo', mutation: null, grade: 'good', coins: 20 })).toBe(
			false
		);
		const sold = sellFind(save, 0, 1.5)!;
		expect(sold.coins).toBe(30);
		expect(save.coins).toBe(30);
		expect(save.carry).toHaveLength(carryCap(save.upgrades) - 1);
		expect(save.bestSale).toBe(30);
	});

	it('a bigger backpack carries more', () => {
		const save = newSave();
		const before = carryCap(save.upgrades);
		save.upgrades.backpack = 2;
		expect(carryCap(save.upgrades)).toBe(before + 6);
	});

	it('sells everything a buyer takes and leaves the rest', () => {
		const save = newSave();
		carryFind(save, { card: 'gtx-480', mutation: null, grade: 'good', coins: 10 });
		carryFind(save, { card: 'h100-export', mutation: null, grade: 'perfect', coins: 100 });
		const paid = sellAll(save, 1.5, (record) => record.card === 'h100-export');
		expect(paid).toBe(150);
		expect(save.carry.map((record) => record.card)).toEqual(['gtx-480']);
		expect(save.coins).toBe(150);
	});

	it('buys an upgrade level by level, up to the top', () => {
		const save = newSave();
		expect(buyUpgrade(save, 'lens')).toBe(false);
		save.coins = 100_000;
		// The higher lens levels wait on Huang's quest
		save.quests['huang-perfect'] = { progress: 3, done: true };
		for (let level = 0; level < UPGRADE_MAX; level++) {
			expect(buyUpgrade(save, 'lens')).toBe(true);
			expect(save.upgrades.lens).toBe(level + 1);
		}
		expect(upgradeCost('lens', UPGRADE_MAX)).toBeNull();
		expect(buyUpgrade(save, 'lens')).toBe(false);
	});

	it('reads back a stored save and drops what is broken', () => {
		const save = newSave();
		save.coins = 321;
		save.upgrades.scanner = 2;
		recordFind(save, { card: 'h100-export', mutation: 'crystal', grade: 'perfect', coins: 999 });
		carryFind(save, { card: 'h100-export', mutation: 'crystal', grade: 'perfect', coins: 999 });
		const stored = JSON.parse(JSON.stringify(save));
		stored.collection['not-a-card'] = { count: 4, best: 'perfect' };
		stored.upgrades.lens = 99;
		stored.coins = -5;
		const parsed = parseSave(stored)!;
		expect(parsed.coins).toBe(0);
		expect(parsed.upgrades.lens).toBe(UPGRADE_MAX);
		expect(parsed.upgrades.scanner).toBe(2);
		expect(parsed.collection['not-a-card']).toBeUndefined();
		expect(parsed.collection['h100-export']).toEqual({ count: 1, best: 'perfect' });
		expect(parsed.mutations).toEqual(['crystal']);
		expect(parsed.carry).toEqual([
			{
				card: 'h100-export',
				mutation: 'crystal',
				grade: 'perfect',
				coins: 999,
				vramGb: RARITY_SPECS[cardById('h100-export').rarity].vram
			}
		]);
	});

	it('reads the boosters, the play clock and the home server back', () => {
		const save = newSave();
		save.playMs = 12_345;
		save.boosters.overclock = 60_000;
		save.carry.push({ card: 'gtx-480', mutation: null, grade: 'good', coins: 20 });
		save.homeServer[1] = { card: 'gtx-480', mutation: null, grade: 'good', coins: 20 };
		const parsed = parseSave(JSON.parse(JSON.stringify(save)))!;
		expect(parsed.playMs).toBe(12_345);
		expect(parsed.boosters).toEqual({ overclock: 60_000 });
		expect(parsed.homeServer[1]?.card).toBe('gtx-480');
		expect(parsed.homeServer[0]).toBeNull();
		// Garbage in a slot is dropped, the slot stays empty
		const broken = parseSave({ v: 1, homeServer: [{ card: 'not-a-card' }, null] })!;
		expect(broken.homeServer.every((record) => record === null)).toBe(true);
	});

	it('refuses a save from another version or plain garbage', () => {
		expect(parseSave(null)).toBeNull();
		expect(parseSave('nope')).toBeNull();
		expect(parseSave({ v: 2, coins: 5 })).toBeNull();
		expect(parseSave({ v: 1 })).toMatchObject({ coins: 0, collection: {} });
	});
});

describe('the lamp', () => {
	it('reaches farther with every level and stops at the last', () => {
		let previous = lightRadius(ZERO_UPGRADES);
		expect(previous).toBeGreaterThan(0);
		for (let level = 1; level < 6; level++) {
			const radius = lightRadius({ ...ZERO_UPGRADES, light: level });
			expect(radius).toBeGreaterThan(previous);
			previous = radius;
		}
		expect(lightRadius({ ...ZERO_UPGRADES, light: 99 })).toBe(previous);
	});
});
