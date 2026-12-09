import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import {
	CARDS,
	MUTATIONS,
	RARITIES,
	RARITY_SPECS,
	REGIONS,
	cardById,
	cardsOf,
	mutationById,
	regionById,
	rollMutation
} from './cards.js';
import {
	GRADE_MULTIPLIER,
	PLOT_BASE,
	UPGRADE_MAX,
	ZERO_UPGRADES,
	beginHarvest,
	buyUpgrade,
	collect,
	createTrip,
	cut,
	cutAccuracy,
	distinctCards,
	gradeOf,
	harvestCoins,
	harvestRecord,
	newSave,
	parseSave,
	plotsFor,
	regionUnlocked,
	stepHarvest,
	tripDone,
	tripHaul,
	unlockedRegions,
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

	it('opens later regions only as the collection grows', () => {
		const save = newSave();
		expect(unlockedRegions(save)).toEqual(['valley']);
		for (const card of CARDS.slice(0, 22)) save.collection[card.id] = { count: 1, best: 'good' };
		expect(regionUnlocked(save, 'groom')).toBe(true);
		expect(regionUnlocked(save, 'strait')).toBe(true);
		expect(distinctCards(save)).toBe(22);
	});
});

describe('a trip', () => {
	it('deals the base field plus what the scanner opens', () => {
		expect(plotsFor(ZERO_UPGRADES)).toBe(PLOT_BASE);
		expect(plotsFor({ ...ZERO_UPGRADES, scanner: 3 })).toBe(PLOT_BASE + 3);
		const trip = createTrip('valley', random(), ZERO_UPGRADES);
		expect(trip.plots).toHaveLength(PLOT_BASE);
	});

	it('only grows cards of its own region', () => {
		for (const region of REGIONS) {
			for (let seed = 1; seed <= 10; seed++) {
				const trip = createTrip(region.id, createRandom(seed), { ...ZERO_UPGRADES, scanner: 3 });
				for (const plot of trip.plots) {
					if (plot) expect(cardById(plot.card).region).toBe(region.id);
				}
			}
		}
	});

	it('takes the weather from the region', () => {
		for (const region of REGIONS) {
			for (let seed = 1; seed <= 8; seed++) {
				const trip = createTrip(region.id, createRandom(seed), ZERO_UPGRADES);
				expect(regionById(region.id).weathers).toContain(trip.weather);
			}
		}
	});

	it('keeps the weather mutations inside their weather', () => {
		for (const mutation of MUTATIONS) {
			if (!mutation.weather) continue;
			// The chance passes and the weighted pick lands on the last of the pool
			const always = () => 0;
			let calls = 0;
			const random = () => (calls++ === 0 ? always() : 0.999);
			const rolled = rollMutation(random, mutation.weather);
			expect(rolled).not.toBeNull();
			expect(mutationById(rolled!).weather).toBe(mutation.weather);
		}
	});

	it('is done once every plot is harvested', () => {
		const trip = createTrip('valley', random(), ZERO_UPGRADES);
		expect(tripDone(trip)).toBe(false);
		trip.plots = trip.plots.map(() => null);
		expect(tripDone(trip)).toBe(true);
		expect(tripHaul(trip)).toBe(0);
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

	it('lets the tweezers widen the zone and the lens slow the marker', () => {
		const plain = beginHarvest(spawn, random(), ZERO_UPGRADES);
		const helped = beginHarvest(spawn, random(), { lens: 3, tweezers: 3, scanner: 0 });
		expect(helped.speed).toBeLessThan(plain.speed);
		expect(helped.zone.end - helped.zone.start).toBeGreaterThan(plain.zone.end - plain.zone.start);
	});
});

describe('the save', () => {
	it('banks a harvest: coins, count, best grade and mutation', () => {
		const save = newSave();
		expect(collect(save, { card: 'voodoo', mutation: 'golden', grade: 'good', coins: 60 })).toBe(
			true
		);
		expect(collect(save, { card: 'voodoo', mutation: null, grade: 'rough', coins: 10 })).toBe(
			false
		);
		expect(save.collection.voodoo).toEqual({ count: 2, best: 'good' });
		expect(save.coins).toBe(70);
		expect(save.mutations).toEqual(['golden']);
		expect(save.harvested).toBe(2);
	});

	it('keeps the best grade when a worse cut comes later', () => {
		const save = newSave();
		collect(save, { card: 'voodoo', mutation: null, grade: 'perfect', coins: 100 });
		collect(save, { card: 'voodoo', mutation: null, grade: 'rough', coins: 5 });
		expect(save.collection.voodoo?.best).toBe('perfect');
	});

	it('buys an upgrade level by level, up to the top', () => {
		const save = newSave();
		expect(buyUpgrade(save, 'lens')).toBe(false);
		save.coins = 100_000;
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
		collect(save, { card: 'h100-export', mutation: 'crystal', grade: 'perfect', coins: 999 });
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
	});

	it('refuses a save from another version or plain garbage', () => {
		expect(parseSave(null)).toBeNull();
		expect(parseSave('nope')).toBeNull();
		expect(parseSave({ v: 2, coins: 5 })).toBeNull();
		expect(parseSave({ v: 1 })).toMatchObject({ coins: 0, collection: {} });
	});
});
