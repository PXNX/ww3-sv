import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import {
	CARDS,
	CARD_KINDS,
	MUTATIONS,
	RARITIES,
	RARITY_SPECS,
	REGIONS,
	VRAM_GROW_MS,
	VRAM_MAX_MULTIPLIER,
	cardById,
	cardsOf,
	rarityBoost,
	rollCard,
	rollMutation,
	vramAt
} from './cards.js';

describe('the card catalogue', () => {
	it('has unique card ids', () => {
		const ids = cardsOf('valley').map((card) => card.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every region its own cards', () => {
		for (const region of REGIONS) expect(cardsOf(region.id).length).toBeGreaterThanOrEqual(4);
	});

	it('grows every kind of hardware, mixing kinds in every region', () => {
		for (const kind of CARD_KINDS) expect(CARDS.some((card) => card.kind === kind)).toBe(true);
		for (const region of REGIONS) {
			const kinds = new Set(cardsOf(region.id).map((card) => card.kind));
			expect(kinds.size).toBeGreaterThanOrEqual(3);
		}
	});

	it('orders rarities from common to mythic and prices them upwards', () => {
		expect(RARITIES[0]).toBe('common');
		expect(RARITIES.at(-1)).toBe('mythic');
		for (let i = 1; i < RARITIES.length; i++) {
			expect(RARITY_SPECS[RARITIES[i]].value).toBeGreaterThan(RARITY_SPECS[RARITIES[i - 1]].value);
		}
	});

	it('only rolls cards of the region it was asked for', () => {
		for (const region of REGIONS) {
			const random = createRandom(9);
			for (let i = 0; i < 80; i++) {
				expect(cardById(rollCard(region.id, 'clear', 'day', random)).region).toBe(region.id);
			}
		}
	});

	it('raises the odds of what the weather and the hour are known for', () => {
		expect(rarityBoost('legendary', 'clear', 'day')).toBe(1);
		expect(rarityBoost('legendary', 'clear', 'night')).toBeGreaterThan(1);
		expect(rarityBoost('epic', 'fog', 'day')).toBeGreaterThan(1);
		expect(rarityBoost('rare', 'rain', 'day')).toBeGreaterThan(1);
		expect(rarityBoost('mythic', 'fog', 'night')).toBeGreaterThan(1);
	});

	it('makes the rarer kinds rarer', () => {
		const random = createRandom(17);
		const counts = new Map<string, number>();
		for (let i = 0; i < 4000; i++) {
			const rarity = cardById(rollCard('groom', 'clear', 'day', random)).rarity;
			counts.set(rarity, (counts.get(rarity) ?? 0) + 1);
		}
		expect(counts.get('mythic') ?? 0).toBeLessThan(counts.get('legendary') ?? 0);
		expect(counts.get('legendary') ?? 0).toBeLessThan(counts.get('epic') ?? 0);
	});

	it('keeps weather mutations in their weather and the luminous one at night', () => {
		// The chance always passes and the weighted pick lands on the last of the pool
		const last = () => 0.999;
		expect(rollMutation(last, 'rain', 'day', 1)).toBe('soaked');
		expect(rollMutation(last, 'fog', 'day', 1)).toBe('misty');
		expect(rollMutation(last, 'clear', 'night', 1)).toBe('luminous');
		expect(rollMutation(last, 'clear', 'day', 1)).toBe('prismatic');
		expect(rollMutation(last, 'clear', 'day', 0)).toBeNull();
		expect(MUTATIONS.every((mutation) => mutation.multiplier > 1)).toBe(true);
	});
});

describe('growing VRAM', () => {
	it('starts at the rarity base and gains memory the longer it grows', () => {
		const card = cardsOf('valley')[0].id;
		const base = RARITY_SPECS[cardById(card).rarity].vram;
		expect(vramAt(card, 0)).toBe(base);
		expect(vramAt(card, VRAM_GROW_MS - 1)).toBe(base);
		expect(vramAt(card, VRAM_GROW_MS)).toBe(base + 1);
		expect(vramAt(card, VRAM_GROW_MS * 2)).toBe(base + 2);
	});

	it('tops out at the maximum multiple, never past it', () => {
		const card = cardsOf('strait')[0].id;
		const base = RARITY_SPECS[cardById(card).rarity].vram;
		expect(vramAt(card, VRAM_GROW_MS * 1000)).toBe(base * VRAM_MAX_MULTIPLIER);
		// Garbage ages never take memory away
		expect(vramAt(card, -500)).toBe(base);
	});
});
