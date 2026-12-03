/*
 * Meat Grinder: a 3-lane defense. Soviet soldiers march down from the top, the player sends their
 * own soldiers up through gates that modify the batch (+N, xN, -N, /N). Soldiers fight 1-for-1 on
 * contact. If a soviet reaches the base line, the base takes damage. Survive waves, rack up kills.
 *
 * Pure rules, no DOM/Svelte, deterministic with Random.
 */
import { pickWeighted, randomInt, type Random } from '#lib/game/random.js';

export const LANES = 3;
export const BASE_HP = 5;
export const FIELD_HEIGHT = 100; // logical units, 0 = top spawn, 100 = player base
export const GATE_Y = 55; // gates sit in the middle
export const SPAWN_Y = -4;
export const BASE_Y = 96;
export const SOLDIER_SPEED = 18; // units per second, upward for friendly
export const SOVIET_SPEED = 10; // units per second, downward
export const COLLIDE_DIST = 3.5;
export const SPAWN_INTERVAL_MS = 1400; // friendly batch regen
export const BATCH_SIZE = 4; // soldiers ready per spawn
export const MAX_READY = 24;

export type GateKind = 'add' | 'subtract' | 'multiply' | 'divide';

export interface Gate {
	lane: number;
	kind: GateKind;
	amount: number;
}

export interface Unit {
	id: number;
	lane: number;
	y: number;
	hp: number; // 1 soldier = 1 hp; batches merged into one unit with hp=count
	side: 'friendly' | 'soviet';
	gated: boolean; // friendly has passed gate
}

export interface MeatGrinderState {
	timeMs: number;
	baseHp: number;
	score: number;
	kills: number;
	wave: number;
	waveSpawned: number;
	waveTotal: number;
	spawnCooldownMs: number;
	nextSpawnMs: number;
	ready: number; // soldiers waiting at base
	gates: Gate[];
	units: Unit[];
	nextId: number;
	status: 'playing' | 'over';
	overReason: 'base' | null;
}

interface GateSpec {
	kind: GateKind;
	amount: number;
	weight: number;
}

function gateSpecs(wave: number): GateSpec[] {
	return [
		{ kind: 'add', amount: randomIntRange(3, 8 + Math.floor(wave / 2)), weight: 4 },
		{ kind: 'multiply', amount: 2, weight: 3 },
		{ kind: 'add', amount: randomIntRange(6, 12), weight: 2 },
		{ kind: 'subtract', amount: randomIntRange(2, 5), weight: 2 },
		{ kind: 'divide', amount: 2, weight: 1 }
	];
}

// deterministic helper using a passed random for range
function randomIntRange(min: number, max: number): number {
	return min + Math.floor((max - min + 1) * 0.5); // placeholder, replaced below
}

function rollAmount(kind: GateKind, wave: number, random: Random): number {
	if (kind === 'add') return randomInt(random, 3, 8 + Math.floor(wave / 2));
	if (kind === 'subtract') return randomInt(random, 2, Math.max(3, 4 + Math.floor(wave / 3)));
	if (kind === 'multiply') return random() < 0.75 ? 2 : 3;
	return 2;
}

function rollKind(random: Random): GateKind {
	return pickWeighted(random, [
		{ item: 'add' as const, weight: 4 },
		{ item: 'multiply' as const, weight: 3 },
		{ item: 'subtract' as const, weight: 2 },
		{ item: 'divide' as const, weight: 1 }
	]);
}

export function makeGate(lane: number, wave: number, random: Random): Gate {
	const kind = rollKind(random);
	return { lane, kind, amount: rollAmount(kind, wave, random) };
}

export function makeGates(wave: number, random: Random): Gate[] {
	const gates = Array.from({ length: LANES }, (_, lane) => makeGate(lane, wave, random));
	// ensure at least one positive gate
	if (!gates.some((g) => g.kind === 'add' || g.kind === 'multiply')) {
		const lane = randomInt(random, 0, LANES);
		gates[lane] = { lane, kind: 'add', amount: randomInt(random, 4, 8) };
	}
	return gates;
}

export function waveTotal(wave: number): number {
	return 8 + wave * 4 + Math.floor(wave * wave * 0.3);
}

export function createState(random: Random): MeatGrinderState {
	return {
		timeMs: 0,
		baseHp: BASE_HP,
		score: 0,
		kills: 0,
		wave: 1,
		waveSpawned: 0,
		waveTotal: waveTotal(1),
		spawnCooldownMs: 0,
		nextSpawnMs: 0,
		ready: BATCH_SIZE,
		gates: makeGates(1, random),
		units: [],
		nextId: 1,
		status: 'playing',
		overReason: null
	};
}

export function isPositiveGate(gate: Gate): boolean {
	return gate.kind === 'add' || gate.kind === 'multiply';
}

export function applyGate(count: number, gate: Gate): number {
	const result =
		gate.kind === 'add'
			? count + gate.amount
			: gate.kind === 'subtract'
				? count - gate.amount
				: gate.kind === 'multiply'
					? count * gate.amount
					: Math.floor(count / gate.amount);
	return Math.max(0, Math.min(99, result));
}

/** Send ready soldiers up through a gate lane. */
export function send(state: MeatGrinderState, lane: number): MeatGrinderState {
	if (state.status !== 'playing') return state;
	if (lane < 0 || lane >= LANES) return state;
	if (state.ready <= 0) return state;
	const count = state.ready;
	const unit: Unit = {
		id: state.nextId,
		lane,
		y: BASE_Y - 2,
		hp: count,
		side: 'friendly',
		gated: false
	};
	return { ...state, ready: 0, nextId: state.nextId + 1, units: [...state.units, unit] };
}

function spawnSoviet(state: MeatGrinderState, random: Random): MeatGrinderState {
	if (state.waveSpawned >= state.waveTotal) return state;
	const lane = randomInt(random, 0, LANES);
	// spawn in small groups
	const remaining = state.waveTotal - state.waveSpawned;
	const size = Math.min(remaining, randomInt(random, 1, 3 + Math.min(3, Math.floor(state.wave / 2))));
	const unit: Unit = {
		id: state.nextId,
		lane,
		y: SPAWN_Y,
		hp: size,
		side: 'soviet',
		gated: true
	};
	return {
		...state,
		nextId: state.nextId + 1,
		waveSpawned: state.waveSpawned + size,
		units: [...state.units, unit]
	};
}

export function tick(state: MeatGrinderState, dtMs: number, random: Random): MeatGrinderState {
	if (state.status !== 'playing') return state;
	let s: MeatGrinderState = { ...state, timeMs: state.timeMs + dtMs, units: state.units.map((u) => ({ ...u })) };
	const dt = dtMs / 1000;

	// regen ready soldiers
	s.spawnCooldownMs -= dtMs;
	while (s.spawnCooldownMs <= 0) {
		s.ready = Math.min(MAX_READY, s.ready + BATCH_SIZE);
		s.spawnCooldownMs += SPAWN_INTERVAL_MS;
	}

	// spawn soviets
	s.nextSpawnMs -= dtMs;
	const spawnEvery = Math.max(350, 1100 - s.wave * 40);
	while (s.nextSpawnMs <= 0 && s.waveSpawned < s.waveTotal) {
		s = spawnSoviet(s, random);
		s.nextSpawnMs += spawnEvery;
	}

	// move units
	for (const u of s.units) {
		if (u.side === 'friendly') u.y -= SOLDIER_SPEED * dt;
		else u.y += SOVIET_SPEED * dt;
	}

	// apply gates to friendly units crossing gate line
	for (const u of s.units) {
		if (u.side === 'friendly' && !u.gated && u.y <= GATE_Y) {
			const gate = s.gates[u.lane];
			if (gate) u.hp = applyGate(u.hp, gate);
			u.gated = true;
		}
	}

	// collisions per lane
	for (let lane = 0; lane < LANES; lane++) {
		const friendlies = s.units.filter((u) => u.side === 'friendly' && u.lane === lane && u.hp > 0);
		const soviets = s.units.filter((u) => u.side === 'soviet' && u.lane === lane && u.hp > 0);
		for (const f of friendlies) {
			for (const sv of soviets) {
				if (f.hp <= 0 || sv.hp <= 0) continue;
				if (Math.abs(f.y - sv.y) <= COLLIDE_DIST) {
					const fight = Math.min(f.hp, sv.hp);
					f.hp -= fight;
					sv.hp -= fight;
					s.score += fight * 10;
					s.kills += fight;
				}
			}
		}
	}

	// soviets reaching base
	for (const u of s.units) {
		if (u.side === 'soviet' && u.hp > 0 && u.y >= BASE_Y) {
			s.baseHp -= 1;
			u.hp = 0;
		}
	}

	// remove dead/offscreen
	s.units = s.units.filter((u) => {
		if (u.hp <= 0) return false;
		if (u.side === 'friendly' && u.y < -10) return false;
		if (u.side === 'soviet' && u.y > FIELD_HEIGHT + 10) return false;
		return true;
	});

	// wave clear
	if (s.waveSpawned >= s.waveTotal && !s.units.some((u) => u.side === 'soviet' && u.hp > 0)) {
		s.wave += 1;
		s.waveSpawned = 0;
		s.waveTotal = waveTotal(s.wave);
		s.gates = makeGates(s.wave, random);
		s.score += s.wave * 50;
		s.ready = Math.min(MAX_READY, s.ready + BATCH_SIZE); // breather bonus
		s.nextSpawnMs = 1200; // brief breather
	}

	if (s.baseHp <= 0) {
		s.baseHp = 0;
		s.status = 'over';
		s.overReason = 'base';
	}

	return s;
}
