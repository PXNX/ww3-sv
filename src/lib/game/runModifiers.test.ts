import { describe, expect, it } from 'vitest';
import { RUN_MODIFIERS, dailyModifier, twistOf, type RunModifierId } from './runModifiers';

const ids = (modifier: { id: RunModifierId }) => modifier.id;

describe('dailyModifier', () => {
	it('gives the same twist for the same mode and day', () => {
		const date = new Date('2026-12-07T09:00:00Z');
		const later = new Date('2026-12-07T23:59:00Z');
		expect(ids(dailyModifier('dragonstack', date))).toBe(ids(dailyModifier('dragonstack', later)));
	});

	it('changes over the days and between modes', () => {
		const days = new Set<string>();
		for (let day = 0; day < 30; day++) {
			const date = new Date(Date.UTC(2026, 11, day + 1));
			days.add(ids(dailyModifier('dragonstack', date)));
		}
		expect(days.size).toBeGreaterThan(1);
		const date = new Date('2026-12-07T12:00:00Z');
		const modes = new Set(
			['dragonstack', 'blocks', 'merge', 'convoy'].map((mode) => ids(dailyModifier(mode, date)))
		);
		expect(modes.size).toBeGreaterThan(1);
	});

	it('always picks one of the listed twists', () => {
		for (let day = 0; day < 60; day++) {
			const modifier = dailyModifier('dragonstack', new Date(Date.UTC(2026, 0, day + 1)));
			expect(RUN_MODIFIERS).toContain(modifier);
		}
	});
});

describe('twistOf', () => {
	it('is neutral without a modifier', () => {
		expect(twistOf(null, 3)).toEqual({ speed: 1, tolerance: 1, tries: 3, reward: 1, fog: false });
	});

	it('passes the modifier multipliers through', () => {
		const rush = RUN_MODIFIERS.find((modifier) => modifier.id === 'rush-hour')!;
		expect(twistOf(rush, 3)).toMatchObject({ speed: 1.25, tries: 3, reward: 1, fog: false });
	});

	it('never leaves a run without a try', () => {
		const one = RUN_MODIFIERS.find((modifier) => modifier.id === 'one-crane')!;
		expect(twistOf(one, 3).tries).toBe(1);
		expect(twistOf(one, 1).tries).toBe(1);
		expect(twistOf(null, 0).tries).toBe(1);
	});

	it('marks the foggy twist and pays the golden one more', () => {
		const fog = RUN_MODIFIERS.find((modifier) => modifier.id === 'night-fog')!;
		const gold = RUN_MODIFIERS.find((modifier) => modifier.id === 'golden-cargo')!;
		expect(twistOf(fog, 3).fog).toBe(true);
		expect(twistOf(gold, 3).reward).toBe(2);
	});
});
