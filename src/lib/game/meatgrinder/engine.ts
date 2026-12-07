/*
 * Meat Grinder: a 3-lane war of attrition. Soviet armies march down from the top in their
 * thousands; the player sends their own divisions up through gates that change their size
 * (+N, xN, -N, /N). Where the two sides meet they grind: every soldier has a rate of fire and a
 * toughness, so casualties pile up second by second instead of two blobs trading one for one.
 * Masses are kept as one crowd per unit (a count, not a sprite per soldier), which keeps the
 * rules cheap while the field draws a capped formation of them.
 *
 * Survive waves, rack up kills, charge an airstrike with the carnage, keep the base standing.
 *
 * Pure rules, no DOM/Svelte, deterministic with Random.
 */
import { pickWeighted, randomInt, type Random } from '#lib/game/random.js';

export const LANES = 3;
export const BASE_HP = 100;
export const FIELD_HEIGHT = 100; // logical units, 0 = top spawn, 100 = player base
export const GATE_Y = 55; // gates sit in the middle
export const SPAWN_Y = -4;
export const BASE_Y = 96;
export const FRIENDLY_SPEED = 16; // units per second, upward
export const SOVIET_SPEED = 8; // units per second, downward
/** Crowds within this distance of an enemy in their lane stop and fight */
export const CONTACT_DIST = 4;
export const SPAWN_INTERVAL_MS = 900; // friendly reserves regen
export const BATCH_SIZE = 12; // soldiers ready per regen tick
export const MAX_READY = 240;
/** The most soldiers one crowd can hold; a bigger batch is split into several crowds */
export const MAX_COUNT = 1200;
/** Kills needed to charge one airstrike */
export const STRIKE_COST = 600;
/** Share of a crowd's soldiers an airstrike kills */
export const STRIKE_SHARE = 0.45;

export type GateKind = 'add' | 'subtract' | 'multiply' | 'divide';

export interface Gate {
	lane: number;
	kind: GateKind;
	amount: number;
}

export type Side = 'friendly' | 'soviet';
export type UnitKind = 'rifle' | 'mg' | 'armor' | 'conscript' | 'infantry' | 'elite' | 'tank';

export interface CrowdStats {
	/** Damage a soldier deals per second */
	power: number;
	/** Damage a soldier takes before dying: 2 means every death needs two damage */
	toughness: number;
	speed: number;
}

export const UNIT_STATS: Record<UnitKind, CrowdStats> = {
	// The player's line
	rifle: { power: 6, toughness: 1, speed: FRIENDLY_SPEED },
	mg: { power: 11, toughness: 1.2, speed: FRIENDLY_SPEED * 0.9 },
	armor: { power: 22, toughness: 3.5, speed: FRIENDLY_SPEED * 0.7 },
	// The Soviet waves
	conscript: { power: 2.5, toughness: 1, speed: SOVIET_SPEED * 0.9 },
	infantry: { power: 4.5, toughness: 1, speed: SOVIET_SPEED },
	elite: { power: 8, toughness: 1.5, speed: SOVIET_SPEED * 1.15 },
	tank: { power: 18, toughness: 4, speed: SOVIET_SPEED * 0.6 }
};

export interface Unit {
	id: number;
	lane: number;
	y: number;
	/** Soldiers still standing */
	count: number;
	side: Side;
	kind: UnitKind;
	gated: boolean;
	/** Damage taken that has not killed anyone yet, so fractions are not lost each tick */
	wounds: number;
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
	/** Airstrike charge, 0 to STRIKE_COST */
	strike: number;
	/** Combo heat, 0 to 1: kills keep it up, a quiet field lets it cool */
	heat: number;
	status: 'playing' | 'over';
	overReason: 'base' | null;
}

function randomIntRange(min: number, max: number): number {
	return min + Math.floor((max - min + 1) * 0.5);
}

function rollAmount(kind: GateKind, wave: number, random: Random): number {
	if (kind === 'add') return randomInt(random, 6 + wave * 2, 12 + wave * 4);
	if (kind === 'subtract') return randomInt(random, 3, Math.max(4, 6 + Math.floor(wave / 2)));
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
		gates[lane] = { lane, kind: 'add', amount: randomInt(random, 8, 16) };
	}
	return gates;
}

/** How many Soviets a wave sends: it grows fast, so later waves really are armies */
export function waveTotal(wave: number): number {
	return 40 + wave * 30 + wave * wave * 6;
}

/** The player's troops improve as the war goes on: rifles, then machine guns, then armor */
export function friendlyKind(wave: number): UnitKind {
	return wave >= 8 ? 'armor' : wave >= 4 ? 'mg' : 'rifle';
}

/** Soviet composition: conscripts at first, then infantry, elites and tanks as waves climb */
export function sovietKind(wave: number, random: Random): UnitKind {
	const kinds: { item: UnitKind; weight: number }[] = [
		{ item: 'conscript', weight: Math.max(2, 8 - wave) },
		{ item: 'infantry', weight: 4 }
	];
	if (wave >= 3) kinds.push({ item: 'elite', weight: Math.min(5, wave - 1) });
	if (wave >= 5) kinds.push({ item: 'tank', weight: Math.min(4, wave - 3) });
	return pickWeighted(random, kinds);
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
		ready: BATCH_SIZE * 2,
		gates: makeGates(1, random),
		units: [],
		nextId: 1,
		strike: 0,
		heat: 0,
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
	return Math.max(0, Math.min(MAX_COUNT, result));
}

/** The score multiplier the current heat earns: 1x cold, up to 2x in a full grind */
export function heatMultiplier(heat: number): number {
	return 1 + Math.max(0, Math.min(1, heat));
}

/** Sends every ready soldier up one lane as a crowd (split when it is bigger than MAX_COUNT). */
export function send(state: MeatGrinderState, lane: number): MeatGrinderState {
	if (state.status !== 'playing') return state;
	if (lane < 0 || lane >= LANES) return state;
	if (state.ready <= 0) return state;
	const kind = friendlyKind(state.wave);
	let left = state.ready;
	let nextId = state.nextId;
	const units = [...state.units];
	let index = 0;
	while (left > 0) {
		const count = Math.min(MAX_COUNT, left);
		units.push({
			id: nextId++,
			lane,
			// Staggered a little so a huge batch reads as a column, not a single blob
			y: BASE_Y - 2 - index * 1.5,
			count,
			side: 'friendly',
			kind,
			gated: false,
			wounds: 0
		});
		left -= count;
		index += 1;
	}
	return { ...state, ready: 0, nextId, units };
}

/** Uses the airstrike if it is charged; it hits every Soviet crowd on the field */
export function strike(state: MeatGrinderState): MeatGrinderState {
	if (state.status !== 'playing' || state.strike < STRIKE_COST) return state;
	const units = state.units.map((unit) => ({ ...unit }));
	let kills = 0;
	for (const unit of units) {
		if (unit.side !== 'soviet' || unit.count <= 0) continue;
		const hit = Math.min(unit.count, Math.max(1, Math.ceil(unit.count * STRIKE_SHARE)));
		unit.count -= hit;
		kills += hit;
	}
	return {
		...state,
		units,
		kills: state.kills + kills,
		score: state.score + Math.round(kills * 10 * heatMultiplier(state.heat)),
		strike: 0,
		heat: Math.min(1, state.heat + 0.25)
	};
}

function spawnSoviet(state: MeatGrinderState, random: Random): MeatGrinderState {
	if (state.waveSpawned >= state.waveTotal) return state;
	const lane = randomInt(random, 0, LANES);
	const remaining = state.waveTotal - state.waveSpawned;
	const size = Math.min(remaining, randomInt(random, 2, 6 + state.wave * 2));
	const kind = sovietKind(state.wave, random);
	const unit: Unit = {
		id: state.nextId,
		lane,
		y: SPAWN_Y,
		count: size,
		side: 'soviet',
		kind,
		gated: true,
		wounds: 0
	};
	return {
		...state,
		nextId: state.nextId + 1,
		waveSpawned: state.waveSpawned + size,
		units: [...state.units, unit]
	};
}

/** Whether an enemy crowd stands close enough in this lane to stop the unit and fight */
function enemyInContact(state: MeatGrinderState, unit: Unit): boolean {
	return state.units.some(
		(other) =>
			other.side !== unit.side &&
			other.lane === unit.lane &&
			other.count > 0 &&
			Math.abs(other.y - unit.y) <= CONTACT_DIST
	);
}

export function tick(state: MeatGrinderState, dtMs: number, random: Random): MeatGrinderState {
	if (state.status !== 'playing') return state;
	const dt = dtMs / 1000;
	let s: MeatGrinderState = {
		...state,
		timeMs: state.timeMs + dtMs,
		units: state.units.map((u) => ({ ...u }))
	};

	// regen ready soldiers
	s.spawnCooldownMs -= dtMs;
	while (s.spawnCooldownMs <= 0) {
		s.ready = Math.min(MAX_READY, s.ready + BATCH_SIZE);
		s.spawnCooldownMs += SPAWN_INTERVAL_MS;
	}

	// spawn soviets
	s.nextSpawnMs -= dtMs;
	const spawnEvery = Math.max(200, 800 - s.wave * 30);
	while (s.nextSpawnMs <= 0 && s.waveSpawned < s.waveTotal) {
		s = spawnSoviet(s, random);
		s.nextSpawnMs += spawnEvery;
	}

	// move crowds: a crowd holds its ground while an enemy is in contact
	for (const u of s.units) {
		if (u.count <= 0) continue;
		const stats = UNIT_STATS[u.kind];
		if (enemyInContact(s, u)) continue;
		u.y += (u.side === 'friendly' ? -stats.speed : stats.speed) * dt;
	}

	// apply gates to friendly crowds crossing the gate line
	for (const u of s.units) {
		if (u.side === 'friendly' && !u.gated && u.y <= GATE_Y) {
			const gate = s.gates[u.lane];
			if (gate) u.count = applyGate(u.count, gate);
			u.gated = true;
		}
	}

	// grinding: every crowd in contact with an enemy deals its fire into that enemy
	const damage: Map<number, number> = new Map();
	const byId = new Map(s.units.map((u) => [u.id, u]));
	for (const u of s.units) {
		if (u.count <= 0) continue;
		const stats = UNIT_STATS[u.kind];
		for (const other of s.units) {
			if (other.count <= 0 || other.side === u.side || other.lane !== u.lane) continue;
			if (Math.abs(other.y - u.y) > CONTACT_DIST) continue;
			damage.set(other.id, (damage.get(other.id) ?? 0) + u.count * stats.power * dt);
		}
	}
	let freshKills = 0;
	for (const [id, dealt] of damage) {
		const unit = byId.get(id);
		if (!unit || unit.count <= 0) continue;
		unit.wounds += dealt / UNIT_STATS[unit.kind].toughness;
		const dead = Math.min(unit.count, Math.floor(unit.wounds));
		if (dead <= 0) continue;
		unit.wounds -= dead;
		unit.count -= dead;
		if (unit.side === 'soviet') freshKills += dead;
	}
	if (freshKills > 0) {
		s.kills += freshKills;
		s.strike = Math.min(STRIKE_COST, s.strike + freshKills);
		s.heat = Math.min(1, s.heat + freshKills / 250);
		s.score += Math.round(freshKills * 10 * heatMultiplier(s.heat));
	} else {
		s.heat = Math.max(0, s.heat - dt * 0.025);
	}

	// soviets reaching the base: the base takes damage in proportion to the horde
	for (const u of s.units) {
		if (u.side === 'soviet' && u.count > 0 && u.y >= BASE_Y) {
			s.baseHp = Math.max(0, s.baseHp - Math.min(20, Math.max(2, Math.ceil(u.count / 8))));
			u.count = 0;
		}
	}

	// remove dead/offscreen
	s.units = s.units.filter((u) => {
		if (u.count <= 0) return false;
		if (u.side === 'friendly' && u.y < -10) return false;
		if (u.side === 'soviet' && u.y > FIELD_HEIGHT + 10) return false;
		return true;
	});

	// wave clear
	if (s.waveSpawned >= s.waveTotal && !s.units.some((u) => u.side === 'soviet' && u.count > 0)) {
		s.wave += 1;
		s.waveSpawned = 0;
		s.waveTotal = waveTotal(s.wave);
		s.gates = makeGates(s.wave, random);
		s.score += Math.round(s.wave * 50 * heatMultiplier(s.heat));
		s.ready = Math.min(MAX_READY, s.ready + BATCH_SIZE * 2); // breather bonus
		s.nextSpawnMs = 1200; // brief breather
	}

	if (s.baseHp <= 0) {
		s.baseHp = 0;
		s.status = 'over';
		s.overReason = 'base';
	}

	return s;
}
