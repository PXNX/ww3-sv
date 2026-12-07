import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	BATCH_SIZE,
	BASE_HP,
	MAX_COUNT,
	MAX_READY,
	STRIKE_COST,
	applyGate,
	createState,
	friendlyKind,
	heatMultiplier,
	LANES,
	makeGates,
	send,
	strike,
	tick,
	waveTotal,
	type MeatGrinderState,
	type Unit
} from './engine.js';

const r = () => createRandom(7);

/** A state with the spawner held back, so a test only sees what it put on the field */
function quiet(units: Unit[] = [], overrides: Partial<MeatGrinderState> = {}): MeatGrinderState {
	return {
		...createState(r()),
		units,
		nextSpawnMs: 1e9,
		spawnCooldownMs: 1e9,
		waveSpawned: 0,
		waveTotal: 1e9,
		...overrides
	};
}

const crowd = (
	id: number,
	side: Unit['side'],
	count: number,
	overrides: Partial<Unit> = {}
): Unit => ({
	id,
	lane: 1,
	y: 50,
	count,
	side,
	kind: side === 'friendly' ? 'rifle' : 'conscript',
	gated: true,
	wounds: 0,
	...overrides
});

describe('meatgrinder engine', () => {
	it('creates a playing state with gates, reserves and a fortified base', () => {
		const s = createState(r());
		expect(s.status).toBe('playing');
		expect(s.baseHp).toBe(BASE_HP);
		expect(s.gates).toHaveLength(LANES);
		expect(s.ready).toBeGreaterThan(0);
		expect(s.wave).toBe(1);
		expect(s.strike).toBe(0);
		expect(s.heat).toBe(0);
	});

	it('always has at least one positive gate', () => {
		for (let seed = 0; seed < 50; seed++) {
			const gates = makeGates(3, createRandom(seed));
			expect(gates.some((g) => g.kind === 'add' || g.kind === 'multiply')).toBe(true);
		}
	});

	it('applyGate modifies count and clamps to the crowd maximum', () => {
		expect(applyGate(10, { lane: 0, kind: 'add', amount: 5 })).toBe(15);
		expect(applyGate(10, { lane: 0, kind: 'subtract', amount: 3 })).toBe(7);
		expect(applyGate(10, { lane: 0, kind: 'multiply', amount: 2 })).toBe(20);
		expect(applyGate(10, { lane: 0, kind: 'divide', amount: 2 })).toBe(5);
		expect(applyGate(2, { lane: 0, kind: 'subtract', amount: 10 })).toBe(0);
		expect(applyGate(MAX_COUNT, { lane: 0, kind: 'multiply', amount: 3 })).toBe(MAX_COUNT);
	});

	it('send moves the ready soldiers into a lane and clears ready', () => {
		const s = createState(r());
		const ready = s.ready;
		const next = send(s, 1);
		expect(next.ready).toBe(0);
		const sent = next.units.find((u) => u.side === 'friendly' && u.lane === 1);
		expect(sent?.count).toBe(ready);
		expect(sent?.kind).toBe(friendlyKind(s.wave));
	});

	it('ignores send when not playing, for an invalid lane or with no ready soldiers', () => {
		const s = createGameState();
		expect(send({ ...s, status: 'over' }, 0)).toEqual({ ...s, status: 'over' });
		expect(send(s, -1)).toBe(s);
		expect(send(s, 99)).toBe(s);
		expect(send({ ...s, ready: 0 }, 0).units.length).toBe(s.units.length);
	});

	it('moves soviets down and lets a breach damage the base', () => {
		const s = quiet([crowd(1, 'soviet', 8, { y: 95 })], { baseHp: BASE_HP });
		const next = tick(s, 500, r());
		expect(next.baseHp).toBeLessThan(BASE_HP);
		expect(next.units.some((u) => u.id === 1)).toBe(false);
	});

	it('grinds: contacted crowds exchange fire and lose soldiers over time', () => {
		const s = quiet([crowd(1, 'friendly', 100), crowd(2, 'soviet', 100)]);
		const next = tick(s, 50, r());
		const f = next.units.find((u) => u.id === 1);
		const sv = next.units.find((u) => u.id === 2);
		// Both sides took damage, but neither was wiped out in one frame
		expect(f!.count).toBeLessThan(100);
		expect(sv!.count).toBeLessThan(100);
		expect(next.kills).toBeGreaterThan(0);
		expect(next.score).toBeGreaterThan(0);
		expect(next.heat).toBeGreaterThan(0);
	});

	it('holds the line instead of walking through an enemy in contact', () => {
		const s = quiet([crowd(1, 'friendly', 10, { y: 50 }), crowd(2, 'soviet', 10, { y: 51 })]);
		const next = tick(s, 100, r());
		const f = next.units.find((u) => u.id === 1)!;
		expect(f.y).toBe(50);
	});

	it('counts every dead Soviet as a kill and charges the airstrike', () => {
		const s = quiet([crowd(1, 'friendly', 200), crowd(2, 'soviet', 50)], { strike: 0 });
		const next = tick(s, 500, r());
		expect(next.kills).toBeGreaterThanOrEqual(50);
		expect(next.strike).toBe(Math.min(STRIKE_COST, next.kills));
	});

	it('an airstrike hits every Soviet crowd and spends the charge', () => {
		const s = quiet([crowd(1, 'soviet', 100, { lane: 0 }), crowd(2, 'soviet', 40, { lane: 2 })], {
			strike: STRIKE_COST
		});
		const next = strike(s);
		expect(next.strike).toBe(0);
		expect(next.units.find((u) => u.id === 1)!.count).toBe(55);
		expect(next.units.find((u) => u.id === 2)!.count).toBe(22);
		expect(next.kills).toBe(63);
	});

	it('refuses an airstrike that is not charged', () => {
		const s = quiet([], { strike: 10 });
		expect(strike(s)).toBe(s);
	});

	it('the heat multiplier rewards a sustained grind', () => {
		expect(heatMultiplier(0)).toBe(1);
		expect(heatMultiplier(0.5)).toBe(1.5);
		expect(heatMultiplier(1)).toBe(2);
	});

	it('game ends when base hp reaches 0', () => {
		const s = quiet([crowd(1, 'soviet', 80, { y: 95.5 })], { baseHp: 1 });
		const next = tick(s, 200, r());
		expect(next.status).toBe('over');
		expect(next.baseHp).toBe(0);
		expect(next.overReason).toBe('base');
	});

	it('wave total grows with wave number', () => {
		expect(waveTotal(2)).toBeGreaterThan(waveTotal(1));
		expect(waveTotal(10)).toBeGreaterThan(waveTotal(5) * 2);
	});

	it('grants bonus ready soldiers on wave clear', () => {
		const s = quiet([], { ready: 0, waveSpawned: waveTotal(1), waveTotal: waveTotal(1) });
		const next = tick(s, 16, r());
		expect(next.wave).toBe(2);
		expect(next.ready).toBe(Math.min(MAX_READY, BATCH_SIZE * 2));
	});
});

function createGameState(): MeatGrinderState {
	return createState(r());
}
