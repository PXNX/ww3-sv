/*
 * AGI Foundry: a top-down settlement defence. The player runs a lab in the middle of a grid,
 * walks out to pick up GPU crates (delivered by Nvidia), carries them home, and spends them on
 * walls, turrets and datacenters. Datacenters make compute, compute trains the AGI, and every AGI
 * level makes the lab worth more. Saboteurs spawn at the edges every wave and walk toward the lab:
 * walls slow them down (they chew through them), turrets shoot them, and whatever reaches the lab
 * costs integrity and steals GPUs.
 *
 * Everything here is pure: functions take a state and return a new one, and all randomness comes
 * from a seeded Random so a run is reproducible in tests.
 */
import { pickWeighted, randomInt, type Random } from '#lib/game/random.js';

/** The arena is SIZE by SIZE tiles; x is the column, y the row (0 at the top) */
export const SIZE = 9;
export const LAB = { x0: 3, y0: 7, x1: 5, y1: 8 } as const;
export const START_INTEGRITY = 100;
export const START_GPUS = 10;
export const PLAYER_SPEED = 3.4; // tiles per second
export const PLAYER_RADIUS = 0.3;
export const CARRY_CAP = 8;
export const GPUS_PER_CRATE = 2;
export const MAX_CRATES = 4;
export const CRATE_RESPAWN_MS = 3500;
export const WAVE_BREAK_MS = 4000;

export const COSTS = { wall: 2, turret: 6, datacenter: 8 } as const;
/** The player's own swing: short reach, a short cooldown and less damage than a turret */
export const MELEE_RANGE = 1.7;
export const MELEE_DAMAGE = 8;
export const MELEE_COOLDOWN_MS = 380;
export type BuildKind = keyof typeof COSTS;

export const TURRET_RANGE = 3.2;
export const TURRET_COOLDOWN_MS = 650;
export const TURRET_DAMAGE = 6;
export const DATACENTER_COMPUTE = 2; // compute per second
export const AGI_BASE_COST = 40;
export const AGI_COST_GROWTH = 1.7;
export const AGI_RESEARCH_RATE = 5; // compute per second while training
export const DATACENTER_HP = 40;
export const TURRET_HP = 40;
export const WALL_HP = 60;

export const ENEMY_BASE_HP = 12;
export const ENEMY_HP_PER_WAVE = 4;
export const ENEMY_SPEED = 0.85; // tiles per second
export const ENEMY_ATTACK = 7; // damage per second to buildings
export const ENEMY_LAB_DAMAGE = 8;
export const ENEMY_GPU_STEAL = 4;
export const SPAWN_INTERVAL_MS = 1300;
export const FIRST_WAVE_MS = 15000;

export interface Point {
	x: number;
	y: number;
}

export interface Crate extends Point {
	id: number;
}

export type BuildingKind = 'wall' | 'turret' | 'datacenter';

export interface Building extends Point {
	id: number;
	kind: BuildingKind;
	hp: number;
	/** Turrets: time until the next shot */
	cooldownMs: number;
}

export type EnemyKind = 'saboteur' | 'runner' | 'brute' | 'regulator';

/** How each kind of intruder differs: speed, staying power and how hard it hits */
export const ENEMY_KINDS: Record<
	EnemyKind,
	{ hp: number; speed: number; attack: number; radius: number }
> = {
	saboteur: { hp: 1, speed: 1, attack: 1, radius: 0.34 },
	// Fast and fragile: it slips past a slow line and reaches the lab sooner
	runner: { hp: 0.6, speed: 1.55, attack: 0.7, radius: 0.28 },
	// Slow and stubborn: it eats walls and turrets
	brute: { hp: 2.4, speed: 0.62, attack: 1.9, radius: 0.46 },
	// The boss of every fifth wave: a wall of a bureaucrat with a briefcase full of fines
	regulator: { hp: 9, speed: 0.42, attack: 3, radius: 0.62 }
};

/** Every fifth wave sends one Regulator along with the rest */
export const BOSS_EVERY = 5;
/** What killing the Regulator pays, straight into the lab */
export const BOSS_GPU = 15;
export const BOSS_SCORE = 300;

export interface Enemy extends Point {
	id: number;
	kind: EnemyKind;
	hp: number;
	maxHp: number;
	/** The building it is chewing on right now, if one blocks the way */
	attacking: number | null;
}

export type FoundryEvent =
	| { kind: 'collect'; amount: number }
	| { kind: 'deliver'; amount: number }
	| { kind: 'build'; building: BuildingKind }
	| { kind: 'crate' }
	| { kind: 'shot'; from: Point; to: Point }
	| { kind: 'kill'; x: number; y: number }
	| { kind: 'wall-hit' }
	| { kind: 'wall-broken' }
	| { kind: 'agi'; level: number }
	| { kind: 'wave'; wave: number }
	| { kind: 'hurt'; amount: number }
	| { kind: 'swing'; x: number; y: number }
	| { kind: 'miss' }
	| { kind: 'boss'; x: number; y: number }
	| { kind: 'boss-down' };

export interface FoundryState {
	timeMs: number;
	player: Point & { carrying: number; hurtMs: number; swingMs: number };
	/** Where a tap wants the player to go; null while a key steers */
	target: Point | null;
	/** Direction held on the keyboard, -1, 0 or 1 on each axis */
	input: Point;
	crates: Crate[];
	buildings: Building[];
	enemies: Enemy[];
	/** GPUs delivered to the lab and not yet spent */
	gpu: number;
	compute: number;
	agi: { level: number; progress: number };
	/** Whether compute is going into the AGI right now */
	training: boolean;
	integrity: number;
	wave: number;
	/** Enemies of this wave still to come */
	waveLeft: number;
	nextSpawnMs: number;
	nextWaveMs: number;
	nextCrateMs: number;
	score: number;
	delivered: number;
	kills: number;
	status: 'playing' | 'over';
	nextId: number;
	/** What happened during the last tick, for the view's sounds and effects */
	events: FoundryEvent[];
}

export function createFoundry(random: Random): FoundryState {
	const state: FoundryState = {
		timeMs: 0,
		player: {
			x: (LAB.x0 + LAB.x1 + 1) / 2,
			y: (LAB.y0 + LAB.y1 + 1) / 2,
			carrying: 0,
			hurtMs: 0,
			swingMs: 0
		},
		target: null,
		input: { x: 0, y: 0 },
		crates: [],
		buildings: [],
		enemies: [],
		gpu: START_GPUS,
		compute: 0,
		agi: { level: 0, progress: 0 },
		training: false,
		integrity: START_INTEGRITY,
		wave: 0,
		waveLeft: 0,
		nextSpawnMs: 0,
		nextWaveMs: FIRST_WAVE_MS,
		nextCrateMs: 0,
		score: 0,
		delivered: 0,
		kills: 0,
		status: 'playing',
		nextId: 1,
		events: []
	};
	// A couple of crates are already out there, so the first seconds have something to do
	for (let i = 0; i < 2; i++) {
		const crate = spawnCrate(state, random);
		if (crate) state.crates.push(crate);
	}
	return state;
}

export function insideLab(point: Point): boolean {
	return point.x >= LAB.x0 && point.x <= LAB.x1 + 1 && point.y >= LAB.y0 && point.y <= LAB.y1 + 1;
}

export function tileOf(point: Point): Point {
	return { x: Math.floor(point.x), y: Math.floor(point.y) };
}

function inBounds(tile: Point): boolean {
	return tile.x >= 0 && tile.y >= 0 && tile.x < SIZE && tile.y < SIZE;
}

export function buildingAt(state: FoundryState, tile: Point): Building | undefined {
	return state.buildings.find((building) => building.x === tile.x && building.y === tile.y);
}

function crateAt(state: FoundryState, tile: Point): Crate | undefined {
	return state.crates.find((crate) => crate.x === tile.x && crate.y === tile.y);
}

/** A free tile for a crate: inside the arena, not on the lab, a building or another crate */
function freeTile(state: FoundryState, random: Random, tries = 30): Point | null {
	for (let i = 0; i < tries; i++) {
		const tile = { x: randomInt(random, 0, SIZE), y: randomInt(random, 0, SIZE) };
		if (!inBounds(tile) || insideLab(tile)) continue;
		if (buildingAt(state, tile) || crateAt(state, tile)) continue;
		if (tileOf(state.player).x === tile.x && tileOf(state.player).y === tile.y) continue;
		return tile;
	}
	return null;
}

function spawnCrate(state: FoundryState, random: Random): Crate | null {
	const tile = freeTile(state, random);
	return tile ? { id: state.nextId++, ...tile } : null;
}

export function press(state: FoundryState, dx: number, dy: number): FoundryState {
	return { ...state, input: { x: Math.sign(dx), y: Math.sign(dy) }, target: null };
}

export function release(state: FoundryState): FoundryState {
	return { ...state, input: { x: 0, y: 0 } };
}

export function pointAt(state: FoundryState, x: number, y: number): FoundryState {
	return {
		...state,
		target: { x: Math.min(SIZE - 0.01, Math.max(0, x)), y: Math.min(SIZE - 0.01, Math.max(0, y)) },
		input: { x: 0, y: 0 }
	};
}

/** A circle of the given radius may stand at this point: in bounds and not inside a wall */
function walkable(state: FoundryState, point: Point, radius: number, wallsOnly: boolean): boolean {
	for (const corner of [
		{ x: point.x - radius, y: point.y - radius },
		{ x: point.x + radius, y: point.y - radius },
		{ x: point.x - radius, y: point.y + radius },
		{ x: point.x + radius, y: point.y + radius }
	]) {
		const tile = tileOf(corner);
		if (!inBounds(tile)) return false;
		const building = buildingAt(state, tile);
		if (building && (!wallsOnly || building.kind === 'wall')) return false;
	}
	return true;
}

function moveAxis(
	state: FoundryState,
	delta: number,
	axis: 'x' | 'y',
	radius: number,
	wallsOnly: boolean
): Point {
	if (delta === 0) return state.player;
	const next = { ...state.player, [axis]: state.player[axis] + delta };
	return walkable(state, next, radius, wallsOnly) ? next : state.player;
}

export function canBuild(state: FoundryState, kind: BuildKind, tile: Point): boolean {
	if (state.status !== 'playing') return false;
	if (!inBounds(tile) || insideLab(tile)) return false;
	if (buildingAt(state, tile) || crateAt(state, tile)) return false;
	// Not on any tile the player's body overlaps, or a wall would trap them where they stand
	const { x, y } = state.player;
	if (
		x + PLAYER_RADIUS > tile.x &&
		x - PLAYER_RADIUS < tile.x + 1 &&
		y + PLAYER_RADIUS > tile.y &&
		y - PLAYER_RADIUS < tile.y + 1
	)
		return false;
	return state.gpu >= COSTS[kind];
}

/** Spends GPUs on one building at the tile; returns the state unchanged when that is not allowed */
export function build(state: FoundryState, kind: BuildKind, tile: Point): FoundryState {
	if (!canBuild(state, kind, tile)) return state;
	const hp = kind === 'wall' ? WALL_HP : kind === 'turret' ? TURRET_HP : DATACENTER_HP;
	const building: Building = { id: state.nextId, kind, x: tile.x, y: tile.y, hp, cooldownMs: 0 };
	return {
		...state,
		gpu: state.gpu - COSTS[kind],
		buildings: [...state.buildings, building],
		nextId: state.nextId + 1,
		// Only this action's event, like attack(): the store replays these for sounds
		events: [{ kind: 'build', building: kind }]
	};
}

export function toggleTraining(state: FoundryState): FoundryState {
	return { ...state, training: !state.training };
}

/** Compute the next AGI level needs */
export function agiCost(level: number): number {
	return Math.round(AGI_BASE_COST * AGI_COST_GROWTH ** level);
}

/** Enemies a wave sends: it keeps growing, so the pressure never stops */
export function waveEnemies(wave: number): number {
	return 2 + wave;
}

export function enemyHp(wave: number): number {
	return ENEMY_BASE_HP + (wave - 1) * ENEMY_HP_PER_WAVE;
}

/** Which kinds a wave can send: runners join from wave two, brutes from wave four */
export function enemyKindAt(wave: number, random: Random): EnemyKind {
	const kinds: { item: EnemyKind; weight: number }[] = [{ item: 'saboteur', weight: 6 }];
	if (wave >= 2) kinds.push({ item: 'runner', weight: Math.min(4, wave - 1) });
	if (wave >= 4) kinds.push({ item: 'brute', weight: Math.min(4, wave - 3) });
	return pickWeighted(random, kinds);
}

/**
 * The player swings at the closest saboteur within reach. Returns the same state when the swing
 * is cooling down or nobody is close enough.
 */
export function attack(state: FoundryState): FoundryState {
	if (state.status !== 'playing' || state.player.swingMs > 0) return state;
	let target: Enemy | null = null;
	let best = MELEE_RANGE;
	for (const enemy of state.enemies) {
		const distance = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
		if (distance <= best) {
			best = distance;
			target = enemy;
		}
	}
	if (!target)
		return { ...state, player: { ...state.player, swingMs: 120 }, events: [{ kind: 'miss' }] };
	const hit = { ...target, hp: target.hp - MELEE_DAMAGE };
	const swingEvent: FoundryEvent = { kind: 'swing', x: target.x, y: target.y };
	const player = { ...state.player, swingMs: MELEE_COOLDOWN_MS };
	if (hit.hp > 0) {
		return {
			...state,
			enemies: state.enemies.map((enemy) => (enemy.id === hit.id ? hit : enemy)),
			player,
			events: [swingEvent]
		};
	}
	// A kill by hand pays like a turret kill, the Regulator's bounty included
	const boss = hit.kind === 'regulator';
	const events: FoundryEvent[] = [swingEvent, { kind: 'kill', x: hit.x, y: hit.y }];
	if (boss) events.push({ kind: 'boss-down' });
	return {
		...state,
		enemies: state.enemies.filter((enemy) => enemy.id !== hit.id),
		kills: state.kills + 1,
		score: state.score + 20 + (boss ? BOSS_SCORE : 0),
		gpu: state.gpu + (boss ? BOSS_GPU : 0),
		player,
		events
	};
}

export function tick(state: FoundryState, dtMs: number, random: Random): FoundryState {
	if (state.status !== 'playing') return state;
	const dt = dtMs / 1000;
	let s: FoundryState = {
		...state,
		timeMs: state.timeMs + dtMs,
		events: [],
		player: {
			...state.player,
			hurtMs: Math.max(0, state.player.hurtMs - dtMs),
			swingMs: Math.max(0, state.player.swingMs - dtMs)
		},
		buildings: state.buildings.map((building) => ({ ...building })),
		enemies: state.enemies.map((enemy) => ({ ...enemy }))
	};

	// --- the player: keyboard input wins over a tap target ---
	if (s.input.x !== 0 || s.input.y !== 0) {
		const step = PLAYER_SPEED * dt;
		const length = Math.hypot(s.input.x, s.input.y) || 1;
		const moved = moveAxis(s, (s.input.x / length) * step, 'x', PLAYER_RADIUS, true);
		s = { ...s, player: { ...s.player, ...moved } };
		const movedY = moveAxis(s, (s.input.y / length) * step, 'y', PLAYER_RADIUS, true);
		s = { ...s, player: { ...s.player, ...movedY } };
	} else if (s.target) {
		const dx = s.target.x - s.player.x;
		const dy = s.target.y - s.player.y;
		const distance = Math.hypot(dx, dy);
		if (distance < 0.08) {
			s.target = null;
		} else {
			const step = Math.min(distance, PLAYER_SPEED * dt);
			const movedX = moveAxis(s, (dx / distance) * step, 'x', PLAYER_RADIUS, true);
			s = { ...s, player: { ...s.player, ...movedX } };
			const movedY = moveAxis(s, (dy / distance) * step, 'y', PLAYER_RADIUS, true);
			s = { ...s, player: { ...s.player, ...movedY } };
		}
	}

	// --- pick up a crate under the player, deliver at the lab ---
	const under = crateAt(s, tileOf(s.player));
	if (under && s.player.carrying < CARRY_CAP) {
		const room = CARRY_CAP - s.player.carrying;
		const amount = Math.min(GPUS_PER_CRATE, room);
		s.player.carrying += amount;
		s.crates = s.crates.filter((crate) => crate.id !== under.id);
		s.events.push({ kind: 'collect', amount });
	}
	if (s.player.carrying > 0 && insideLab(s.player)) {
		s.gpu += s.player.carrying;
		s.delivered += s.player.carrying;
		s.score += s.player.carrying * 5;
		s.events.push({ kind: 'deliver', amount: s.player.carrying });
		s.player.carrying = 0;
	}

	// --- crates keep coming from Nvidia ---
	s.nextCrateMs -= dtMs;
	if (s.nextCrateMs <= 0 && s.crates.length < MAX_CRATES) {
		const crate = spawnCrate(s, random);
		if (crate) {
			s.crates = [...s.crates, crate];
			s.events.push({ kind: 'crate' });
		}
		s.nextCrateMs = CRATE_RESPAWN_MS;
	}

	// --- datacenters make compute, compute trains the AGI ---
	const datacenters = s.buildings.filter((building) => building.kind === 'datacenter').length;
	s.compute += datacenters * DATACENTER_COMPUTE * dt;
	if (s.training) {
		const spend = Math.min(s.compute, AGI_RESEARCH_RATE * dt);
		s.compute -= spend;
		s.agi = { ...s.agi, progress: s.agi.progress + spend };
		while (s.agi.progress >= agiCost(s.agi.level)) {
			s.agi = { level: s.agi.level + 1, progress: s.agi.progress - agiCost(s.agi.level) };
			s.score += 500 * s.agi.level;
			s.events.push({ kind: 'agi', level: s.agi.level });
		}
	}

	// --- waves of saboteurs ---
	if (s.waveLeft === 0 && s.enemies.length === 0) {
		s.nextWaveMs -= dtMs;
		if (s.nextWaveMs <= 0) {
			s.wave += 1;
			s.waveLeft = waveEnemies(s.wave);
			s.nextSpawnMs = 0;
			s.nextWaveMs = WAVE_BREAK_MS;
			s.events.push({ kind: 'wave', wave: s.wave });
			if (s.wave % BOSS_EVERY === 0) {
				const hp = Math.round(enemyHp(s.wave) * ENEMY_KINDS.regulator.hp);
				s.enemies = [
					...s.enemies,
					{
						id: s.nextId++,
						kind: 'regulator',
						x: SIZE / 2,
						y: 0.5,
						hp,
						maxHp: hp,
						attacking: null
					}
				];
				s.events.push({ kind: 'boss', x: SIZE / 2, y: 0.5 });
			}
		}
	}
	if (s.waveLeft > 0) {
		s.nextSpawnMs -= dtMs;
		if (s.nextSpawnMs <= 0) {
			const edge = randomInt(random, 0, 4);
			const along = randomInt(random, 0, SIZE);
			const at = {
				x: edge === 0 ? 0.5 : edge === 1 ? SIZE - 0.5 : along + 0.5,
				y: edge === 2 ? 0.5 : edge === 3 ? SIZE - 0.5 : along + 0.5
			};
			const kind = enemyKindAt(s.wave, random);
			const spec = ENEMY_KINDS[kind];
			const hp = Math.round(enemyHp(s.wave) * spec.hp);
			s.enemies = [...s.enemies, { id: s.nextId++, kind, ...at, hp, maxHp: hp, attacking: null }];
			s.waveLeft -= 1;
			s.nextSpawnMs = SPAWN_INTERVAL_MS;
		}
	}

	// --- enemies march on the lab, chewing through whatever blocks the way ---
	const labCenter = { x: (LAB.x0 + LAB.x1 + 1) / 2, y: (LAB.y0 + LAB.y1 + 1) / 2 };
	const reached: Enemy[] = [];
	for (const enemy of s.enemies) {
		const dx = labCenter.x - enemy.x;
		const dy = labCenter.y - enemy.y;
		const distance = Math.hypot(dx, dy) || 1;
		const spec = ENEMY_KINDS[enemy.kind];
		const step = ENEMY_SPEED * spec.speed * dt;
		const next = { x: enemy.x + (dx / distance) * step, y: enemy.y + (dy / distance) * step };
		const blocker = s.buildings.find(
			(building) =>
				Math.abs(building.x + 0.5 - next.x) < 0.6 && Math.abs(building.y + 0.5 - next.y) < 0.6
		);
		if (blocker) {
			enemy.attacking = blocker.id;
			blocker.hp -= ENEMY_ATTACK * spec.attack * dt;
			if (blocker.hp <= 0) {
				s.buildings = s.buildings.filter((building) => building.id !== blocker.id);
				s.events.push({ kind: 'wall-broken' });
			} else {
				s.events.push({ kind: 'wall-hit' });
			}
		} else {
			enemy.attacking = null;
			enemy.x = next.x;
			enemy.y = next.y;
		}
		if (insideLab(enemy)) reached.push(enemy);
	}
	if (reached.length > 0) {
		s.enemies = s.enemies.filter((enemy) => !reached.includes(enemy));
		for (const breach of reached) {
			// Each intruder hits as hard as its kind: a brute or the Regulator costs more
			const damage = Math.round(ENEMY_LAB_DAMAGE * ENEMY_KINDS[breach.kind].attack);
			s.integrity = Math.max(0, s.integrity - damage);
			s.gpu = Math.max(0, s.gpu - ENEMY_GPU_STEAL);
			s.player.hurtMs = 500;
			s.events.push({ kind: 'hurt', amount: damage });
		}
	}

	// --- turrets shoot the nearest saboteur in range ---
	const killed = new Set<number>();
	for (const turret of s.buildings) {
		if (turret.kind !== 'turret') continue;
		turret.cooldownMs -= dtMs;
		if (turret.cooldownMs > 0) continue;
		let target: Enemy | null = null;
		let best = TURRET_RANGE;
		for (const enemy of s.enemies) {
			// Skip the ones another turret already finished this tick
			if (enemy.hp <= 0) continue;
			const distance = Math.hypot(enemy.x - (turret.x + 0.5), enemy.y - (turret.y + 0.5));
			if (distance <= best) {
				best = distance;
				target = enemy;
			}
		}
		if (!target) continue;
		turret.cooldownMs = TURRET_COOLDOWN_MS;
		target.hp -= TURRET_DAMAGE;
		s.events.push({
			kind: 'shot',
			from: { x: turret.x + 0.5, y: turret.y + 0.5 },
			to: { x: target.x, y: target.y }
		});
		if (target.hp <= 0) killed.add(target.id);
	}
	if (killed.size > 0) {
		let bossDown = false;
		for (const enemy of s.enemies) {
			if (!killed.has(enemy.id)) continue;
			if (enemy.kind === 'regulator') bossDown = true;
			s.events.push({ kind: 'kill', x: enemy.x, y: enemy.y });
		}
		s.enemies = s.enemies.filter((enemy) => !killed.has(enemy.id));
		s.kills += killed.size;
		s.score += killed.size * 20;
		if (bossDown) {
			s.gpu += BOSS_GPU;
			s.score += BOSS_SCORE;
			s.events.push({ kind: 'boss-down' });
		}
	}

	if (s.integrity <= 0) {
		s.integrity = 0;
		s.status = 'over';
	}
	return s;
}
