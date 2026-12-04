import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	BASE_HP,
	BATCH_SIZE,
	MAX_READY,
	applyGate,
	createState,
	LANES,
	makeGates,
	send,
	tick,
	waveTotal
} from './engine.js';

const r = () => createRandom(7);

describe('meatgrinder engine', () => {
	it('creates a playing state with gates and base hp', () => {
		const s = createState(r());
		expect(s.status).toBe('playing');
		expect(s.baseHp).toBe(BASE_HP);
		expect(s.gates).toHaveLength(LANES);
		expect(s.ready).toBeGreaterThan(0);
		expect(s.wave).toBe(1);
	});

	it('always has at least one positive gate', () => {
		for (let seed = 0; seed < 50; seed++) {
			const gates = makeGates(3, createRandom(seed));
			expect(gates.some((g) => g.kind === 'add' || g.kind === 'multiply')).toBe(true);
		}
	});

	it('applyGate modifies count and clamps', () => {
		expect(applyGate(10, { lane: 0, kind: 'add', amount: 5 })).toBe(15);
		expect(applyGate(10, { lane: 0, kind: 'subtract', amount: 3 })).toBe(7);
		expect(applyGate(10, { lane: 0, kind: 'multiply', amount: 2 })).toBe(20);
		expect(applyGate(10, { lane: 0, kind: 'divide', amount: 2 })).toBe(5);
		expect(applyGate(2, { lane: 0, kind: 'subtract', amount: 10 })).toBe(0);
	});

	it('send moves ready soldiers into a lane and clears ready', () => {
		const s = createState(r());
		const ready = s.ready;
		const next = send(s, 1);
		expect(next.ready).toBe(0);
		expect(next.units.some((u) => u.side === 'friendly' && u.lane === 1 && u.hp === ready)).toBe(true);
	});

	it('ignores send when not playing or lane invalid or no ready', () => {
		const s = createState(r());
		expect(send({ ...s, status: 'over' }, 0)).toEqual({ ...s, status: 'over' });
		expect(send(s, -1)).toBe(s);
		expect(send(s, 99)).toBe(s);
		expect(send({ ...s, ready: 0 }, 0).units.length).toBe(s.units.length);
	});

	it('tick moves soviets down and can damage base', () => {
		let s = createState(r());
		s = { ...s, units: [{ id: 1, lane: 0, y: 95, hp: 1, side: 'soviet', gated: true }], baseHp: 2 };
		const next = tick(s, 500, r());
		expect(next.baseHp).toBe(1);
	});

	it('friendly and soviet collide and deal 1-for-1 damage', () => {
		let s = createState(r());
		s = {
			...s,
			units: [
				{ id: 1, lane: 1, y: 50, hp: 3, side: 'friendly', gated: true },
				{ id: 2, lane: 1, y: 50, hp: 2, side: 'soviet', gated: true }
			]
		};
		const next = tick(s, 16, r());
		const f = next.units.find((u) => u.id === 1);
		const sv = next.units.find((u) => u.id === 2);
		expect(f?.hp ?? 0).toBe(1);
		expect(sv).toBeUndefined(); // dead removed
		expect(next.kills).toBe(2);
		expect(next.score).toBeGreaterThan(0);
	});

	it('game ends when base hp reaches 0', () => {
		let s = createState(r());
		s = { ...s, baseHp: 1, units: [{ id: 1, lane: 0, y: 95.5, hp: 1, side: 'soviet', gated: true }] };
		const next = tick(s, 200, r());
		expect(next.status).toBe('over');
		expect(next.baseHp).toBe(0);
	});

	it('wave total grows with wave number', () => {
		expect(waveTotal(2)).toBeGreaterThan(waveTotal(1));
	});

	it('grants bonus ready soldiers on wave clear', () => {
		let s = createState(r());
		s = {
			...s,
			wave: 1,
			waveSpawned: s.waveTotal,
			waveTotal: s.waveTotal,
			ready: 0,
			spawnCooldownMs: 99999,
			nextSpawnMs: 99999,
			units: [] // no soviets alive
		};
		const next = tick(s, 16, r());
		expect(next.wave).toBe(2);
		expect(next.ready).toBe(Math.min(MAX_READY, BATCH_SIZE));
	});
});
