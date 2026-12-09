import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	BOSS_GPU,
	DATACENTER_COMPUTE,
	ENEMY_KINDS,
	ENEMY_LAB_DAMAGE,
	MELEE_COOLDOWN_MS,
	MELEE_DAMAGE,
	agiCost,
	attack,
	build,
	canBuild,
	createFoundry,
	enemyHp,
	insideLab,
	LAB,
	press,
	release,
	tick,
	toggleTraining,
	waveEnemies,
	type FoundryState
} from './foundry.js';

const r = () => createRandom(7);

/** A field with nothing spawning, for one focused check */
function quiet(overrides: Partial<FoundryState> = {}): FoundryState {
	const base = createFoundry(createRandom(1));
	return {
		...base,
		crates: [],
		enemies: [],
		buildings: [],
		waveLeft: 0,
		nextWaveMs: 1e9,
		nextCrateMs: 1e9,
		nextSpawnMs: 1e9,
		...overrides
	};
}

describe('agi foundry', () => {
	it('starts with a lab, a handful of GPUs and some crates to fetch', () => {
		const state = createFoundry(r());
		expect(state.status).toBe('playing');
		expect(state.integrity).toBe(100);
		expect(state.gpu).toBeGreaterThan(0);
		expect(state.crates.length).toBeGreaterThan(0);
		expect(insideLab(state.player)).toBe(true);
		for (const crate of state.crates) expect(insideLab(crate)).toBe(false);
	});

	it('walks the player with the keyboard and stops at walls', () => {
		const state = quiet({
			player: { x: 4.5, y: 4.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			buildings: [{ id: 1, kind: 'wall', x: 4, y: 3, hp: 60, cooldownMs: 0 }]
		});
		let moved = press(state, 0, -1);
		for (let i = 0; i < 100; i++) moved = tick(moved, 16, r());
		expect(moved.player.y).toBeLessThan(4.5);
		// The wall is in the way: the player never enters its tile
		expect(moved.player.y).toBeGreaterThan(4);
		moved = release(moved);
		const still = tick(moved, 16, r());
		expect(still.player.y).toBeCloseTo(moved.player.y, 9);
	});

	it('walks toward a tapped point and stops there', () => {
		let state = quiet({ player: { x: 1.5, y: 1.5, carrying: 0, hurtMs: 0, swingMs: 0 } });
		state = { ...state, target: { x: 5.5, y: 1.5 } };
		for (let i = 0; i < 200; i++) state = tick(state, 16, r());
		expect(state.player.x).toBeCloseTo(5.5, 1);
		expect(state.target).toBeNull();
	});

	it('picks up crates and banks them at the lab', () => {
		let state = quiet({
			player: { x: 2.5, y: 2.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			crates: [{ id: 50, x: 2, y: 2 }]
		});
		state = tick(state, 16, r());
		expect(state.player.carrying).toBeGreaterThan(0);
		expect(state.crates).toHaveLength(0);
		const carrying = state.player.carrying;
		const gpu = state.gpu;
		state = {
			...state,
			player: { ...state.player, x: (LAB.x0 + LAB.x1 + 1) / 2, y: (LAB.y0 + LAB.y1 + 1) / 2 }
		};
		state = tick(state, 16, r());
		expect(state.player.carrying).toBe(0);
		expect(state.gpu).toBe(gpu + carrying);
		expect(state.delivered).toBe(carrying);
	});

	it('builds walls, turrets and datacenters for GPUs, only on free tiles', () => {
		const state = quiet({ gpu: 20 });
		const wall = build(state, 'wall', { x: 0, y: 0 });
		expect(wall.buildings).toHaveLength(1);
		expect(wall.gpu).toBe(18);
		const turret = build(wall, 'turret', { x: 1, y: 0 });
		expect(turret.gpu).toBe(12);
		// No stacking, no building on the lab or on the player
		expect(build(turret, 'wall', { x: 0, y: 0 })).toBe(turret);
		expect(build(turret, 'wall', { x: 4, y: 7 })).toBe(turret);
		expect(canBuild(turret, 'wall', { x: 0, y: 0 })).toBe(false);
		// Not enough GPUs for the next datacenter
		const broke = { ...turret, gpu: 1 };
		expect(build(broke, 'datacenter', { x: 2, y: 0 })).toBe(broke);
	});

	it('never builds on a tile the player overlaps, so a wall cannot trap them', () => {
		// The player stands in tile (4, 4) but reaches into tile (5, 4)
		const state = quiet({
			gpu: 20,
			player: { x: 4.85, y: 4.5, carrying: 0, hurtMs: 0, swingMs: 0 }
		});
		expect(canBuild(state, 'wall', { x: 5, y: 4 })).toBe(false);
		expect(canBuild(state, 'wall', { x: 6, y: 4 })).toBe(true);
	});

	it('datacenters make compute, and training turns it into AGI levels', () => {
		let state = quiet({
			buildings: [{ id: 1, kind: 'datacenter', x: 0, y: 0, hp: 40, cooldownMs: 0 }],
			compute: 0
		});
		state = tick(state, 1000, r());
		expect(state.compute).toBeCloseTo(DATACENTER_COMPUTE, 6);
		state = {
			...state,
			compute: 100,
			agi: { level: 0, progress: agiCost(0) - 0.1 },
			training: true
		};
		state = toggleTraining(state); // was already true: this turns it off
		state = toggleTraining(state); // ...and back on
		state = tick(state, 1000, r());
		expect(state.agi.level).toBe(1);
		expect(state.score).toBeGreaterThan(0);
	});

	it('turrets shoot the nearest saboteur in range and count the kill', () => {
		let state = quiet({
			buildings: [{ id: 1, kind: 'turret', x: 4, y: 4, hp: 40, cooldownMs: 0 }],
			enemies: [{ id: 2, kind: 'saboteur', x: 4.5, y: 6, hp: 8, maxHp: 8, attacking: null }]
		});
		state = tick(state, 100, r());
		expect(state.enemies[0]!.hp).toBe(2);
		expect(state.events.some((event) => event.kind === 'shot')).toBe(true);
		state = tick(state, 700, r());
		expect(state.enemies).toHaveLength(0);
		expect(state.kills).toBe(1);
	});

	it('leaves enemies out of range alone', () => {
		const state = quiet({
			buildings: [{ id: 1, kind: 'turret', x: 0, y: 0, hp: 40, cooldownMs: 0 }],
			enemies: [{ id: 2, kind: 'saboteur', x: 8.5, y: 8.5, hp: 8, maxHp: 8, attacking: null }]
		});
		const next = tick(state, 100, r());
		expect(next.enemies[0]!.hp).toBe(8);
	});

	it('saboteurs chew through a wall in their way', () => {
		let state = quiet({
			buildings: [{ id: 1, kind: 'wall', x: 4, y: 5, hp: 5, cooldownMs: 0 }],
			enemies: [{ id: 2, kind: 'saboteur', x: 4.5, y: 4.0, hp: 100, maxHp: 100, attacking: null }]
		});
		for (let i = 0; i < 400; i++) state = tick(state, 16, r());
		expect(state.buildings).toHaveLength(0);
		expect(state.events.length + 1).toBeGreaterThan(0);
	});

	it('a breach costs integrity and GPUs, and an empty lab ends the run', () => {
		const hit = tick(
			quiet({
				gpu: 10,
				integrity: 50,
				enemies: [{ id: 2, kind: 'saboteur', x: 4.5, y: 8, hp: 100, maxHp: 100, attacking: null }]
			}),
			16,
			r()
		);
		expect(hit.integrity).toBeLessThan(50);
		expect(hit.gpu).toBeLessThan(10);
		const over = tick(
			quiet({
				integrity: 5,
				enemies: [{ id: 2, kind: 'saboteur', x: 4.5, y: 8, hp: 100, maxHp: 100, attacking: null }]
			}),
			16,
			r()
		);
		expect(over.status).toBe('over');
		expect(over.integrity).toBe(0);
	});

	it('a breaching brute hits the lab harder than a saboteur', () => {
		const breach = (kind: 'saboteur' | 'brute') =>
			tick(
				quiet({
					integrity: 100,
					enemies: [{ id: 2, kind, x: 4.5, y: 8, hp: 100, maxHp: 100, attacking: null }]
				}),
				16,
				r()
			);
		expect(breach('saboteur').integrity).toBe(100 - ENEMY_LAB_DAMAGE);
		expect(breach('brute').integrity).toBe(
			100 - Math.round(ENEMY_LAB_DAMAGE * ENEMY_KINDS.brute.attack)
		);
	});

	it('sends a growing wave after the opening break', () => {
		let state = quiet({ nextWaveMs: 0 });
		state = tick(state, 16, r());
		expect(state.wave).toBe(1);
		expect(state.waveLeft).toBe(waveEnemies(1) - 1);
		expect(state.enemies).toHaveLength(1);
		expect(waveEnemies(5)).toBeGreaterThan(waveEnemies(1));
		expect(enemyHp(5)).toBeGreaterThan(enemyHp(1));
	});
});

describe('the player swing', () => {
	const saboteur = (id: number, x: number, y: number, hp = 20) => ({
		id,
		kind: 'saboteur' as const,
		x,
		y,
		hp,
		maxHp: hp,
		attacking: null
	});

	it('hits the nearest saboteur in reach and starts the cooldown', () => {
		const state = quiet({
			player: { x: 4.5, y: 4.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			enemies: [saboteur(1, 5.5, 4.5)]
		});
		const swung = attack(state);
		expect(swung.enemies[0]!.hp).toBe(state.enemies[0]!.hp - MELEE_DAMAGE);
		expect(swung.player.swingMs).toBe(MELEE_COOLDOWN_MS);
		expect(swung.events[0]!.kind).toBe('swing');
		// Cooling down: the next swing changes nothing
		expect(attack(swung)).toBe(swung);
	});

	it('kills a weakened saboteur and scores it', () => {
		const state = quiet({
			player: { x: 4.5, y: 4.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			enemies: [saboteur(1, 4.8, 4.5, 3)]
		});
		const swung = attack(state);
		expect(swung.enemies).toHaveLength(0);
		expect(swung.kills).toBe(1);
		expect(swung.score).toBeGreaterThan(0);
	});

	it('misses when nobody is close', () => {
		const state = quiet({
			player: { x: 0.5, y: 0.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			enemies: [saboteur(1, 7.5, 7.5)]
		});
		const swung = attack(state);
		expect(swung.enemies[0]!.hp).toBe(20);
		expect(swung.events[0]!.kind).toBe('miss');
	});
});

describe('the Regulator boss', () => {
	it('arrives with every fifth wave', () => {
		let state = quiet({ wave: 4, waveLeft: 0, nextWaveMs: 0 });
		state = tick(state, 16, r());
		expect(state.wave).toBe(5);
		const boss = state.enemies.find((enemy) => enemy.kind === 'regulator');
		expect(boss).toBeDefined();
		expect(boss!.hp).toBeGreaterThan(enemyHp(5));
		expect(state.events.some((event) => event.kind === 'boss')).toBe(true);
	});

	it('pays a GPU and score bounty when it goes down', () => {
		const turret = { id: 1, kind: 'turret' as const, x: 4, y: 4, hp: 40, cooldownMs: 0 };
		const gpu = 3;
		const boss = {
			id: 2,
			kind: 'regulator' as const,
			x: 4.5,
			y: 5,
			hp: 1,
			maxHp: 1,
			attacking: null
		};
		const state = quiet({ gpu, buildings: [turret], enemies: [boss] });
		const next = tick(state, 100, r());
		expect(next.enemies).toHaveLength(0);
		expect(next.gpu).toBe(gpu + BOSS_GPU);
		expect(next.events.some((event) => event.kind === 'boss-down')).toBe(true);
	});

	it('pays the same bounty when the player finishes it by hand', () => {
		const boss = {
			id: 2,
			kind: 'regulator' as const,
			x: 5,
			y: 4.5,
			hp: 1,
			maxHp: 1,
			attacking: null
		};
		const state = quiet({
			gpu: 3,
			player: { x: 4.5, y: 4.5, carrying: 0, hurtMs: 0, swingMs: 0 },
			enemies: [boss]
		});
		const next = attack(state);
		expect(next.enemies).toHaveLength(0);
		expect(next.gpu).toBe(3 + BOSS_GPU);
		expect(next.events.some((event) => event.kind === 'boss-down')).toBe(true);
	});
});
