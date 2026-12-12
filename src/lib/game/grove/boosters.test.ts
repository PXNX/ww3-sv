import { describe, expect, it } from 'vitest';
import {
	BOOSTERS,
	BOOSTER_MS,
	BOOSTER_RECIPES,
	active,
	canCraft,
	craftBooster,
	harvestMultiplier,
	luckBonus,
	parseBoosters,
	recipeProgress,
	spawnMultiplier,
	steadyHands,
	tickBoosters,
	type ActiveBoosters
} from './boosters.js';
import { newSave, type HarvestRecord } from './state.js';

/** A carried find of a card, cheap enough to be spent first */
const find = (card: string): HarvestRecord => ({
	card,
	mutation: null,
	grade: 'good',
	coins: 10
});

describe('the booster recipes', () => {
	it('has a recipe for every booster', () => {
		expect(BOOSTER_RECIPES.map((recipe) => recipe.id).sort()).toEqual(
			BOOSTERS.map((booster) => booster.id).sort()
		);
	});

	it('crafts only when the rack pays the recipe, and eats the cards', () => {
		const save = newSave();
		expect(canCraft(save, 'magnetize')).toBe(false);
		// Magnetize takes one stick of RAM and one drive
		save.carry.push(find('640k-ram'), find('rust-drive'), find('voodoo'));
		expect(canCraft(save, 'magnetize')).toBe(true);
		expect(craftBooster(save, 'magnetize')).toBe(true);
		expect(save.carry.map((record) => record.card)).toEqual(['voodoo']);
		expect(save.boosters.magnetize).toBe(BOOSTER_MS);
	});

	it('spends the cheapest fitting cards first', () => {
		const save = newSave();
		save.carry.push(
			{ ...find('h100-export'), coins: 900 },
			{ ...find('vega-supernova'), coins: 20 }
		);
		// Steady hands takes a CPU and a board, so neither GPU is touched
		save.carry.push(find('pentagon-cpu'), find('lucky-board'));
		expect(craftBooster(save, 'steady-hands')).toBe(true);
		expect(save.carry.map((record) => record.card)).toEqual(['h100-export', 'vega-supernova']);
	});

	it('counts a card for one line only', () => {
		const save = newSave();
		// Overclock wants two GPUs and one rare card; one rare GPU cannot pay both lines
		save.carry.push(find('h100-export'));
		const progress = recipeProgress(save, BOOSTER_RECIPES[0]!);
		expect(progress.reduce((sum, line) => sum + line.have, 0)).toBe(1);
		expect(canCraft(save, 'overclock')).toBe(false);
	});

	it('refreshes a running booster instead of shortening it', () => {
		const save = newSave();
		save.boosters.magnetize = 1000;
		save.carry.push(find('640k-ram'), find('rust-drive'));
		expect(craftBooster(save, 'magnetize')).toBe(true);
		expect(save.boosters.magnetize).toBe(BOOSTER_MS);
	});
});

describe('what the boosters do', () => {
	it('changes nothing while none is running', () => {
		const none: ActiveBoosters = {};
		expect(harvestMultiplier(none)).toBe(1);
		expect(luckBonus(none)).toBe(0);
		expect(steadyHands(none)).toBe(1);
		expect(spawnMultiplier(none)).toBe(1);
	});

	it('pays double, pulls rare cards, steadies the cut and grows faster while running', () => {
		const all: ActiveBoosters = {
			overclock: 1000,
			magnetize: 1000,
			'steady-hands': 1000,
			'quick-grow': 1000
		};
		expect(harvestMultiplier(all)).toBe(2);
		expect(luckBonus(all)).toBeGreaterThan(0);
		expect(steadyHands(all)).toBeGreaterThan(1);
		expect(spawnMultiplier(all)).toBeLessThan(1);
	});

	it('counts down and drops what ran out', () => {
		const boosters: ActiveBoosters = { overclock: 2000 };
		expect(tickBoosters(boosters, 1000)).toBe(false);
		expect(boosters.overclock).toBe(1000);
		expect(tickBoosters(boosters, 1000)).toBe(true);
		expect(active(boosters, 'overclock')).toBe(false);
		expect(boosters.overclock).toBeUndefined();
	});

	it('reads stored boosters back and drops garbage', () => {
		expect(parseBoosters({ overclock: 1500, magnetize: -4, nope: 5 })).toEqual({
			overclock: 1500
		});
		expect(parseBoosters({ overclock: 99_999_999 }).overclock).toBe(BOOSTER_MS);
		expect(parseBoosters(null)).toEqual({});
	});
});
