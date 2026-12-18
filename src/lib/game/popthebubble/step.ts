/*
 * Pop the Bubble rules: one growing player bubble, a board of RAM and GPU chips, and rival AI
 * bubbles that hunt the smaller and flee the bigger ones. Everything is plain data over a seeded
 * Random, so a run replays exactly in a test. stepGame mutates the state and returns events.
 */
import type { Random } from '#lib/game/random.js';
import {
	AI_MAX,
	AI_SIZE,
	AI_SPEED,
	AI_SPAWN_MS,
	AI_THREAT_RANGE,
	BASE_SPEED,
	BOOST_COOLDOWN_MS,
	BOOST_COST_SHARE,
	BOOST_FLOOR,
	BOOST_MS,
	BOOST_SPEED,
	COMBO_MS,
	EAT_GAIN,
	EAT_OVERLAP,
	EAT_RATIO,
	GPU_AREA,
	GPU_COUNT,
	GPU_RADIUS,
	GPU_SCORE,
	MAGNET_REACH,
	MAGNET_SPEED,
	MAX_RADIUS,
	MIN_RADIUS,
	RAM_AREA,
	RAM_COUNT,
	RAM_RADIUS,
	RAM_SCORE,
	START_RADIUS,
	WALL,
	WORLD_SIZE,
	aiSpawnInterval
} from './config';

const TAU = Math.PI * 2;

export type PelletKind = 'ram' | 'gpu';

export interface Pellet {
	id: number;
	kind: PelletKind;
	x: number;
	y: number;
}

export interface Bubble {
	id: number;
	x: number;
	y: number;
	radius: number;
}

export interface AiBubble extends Bubble {
	/** Current wandering heading, when there is nothing to chase */
	wanderAngle: number;
	wanderMs: number;
}

export interface PlayerBubble extends Bubble {
	/** Time left of the current boost */
	boostMs: number;
	boostCooldownMs: number;
}

export interface BubbleState {
	timeMs: number;
	player: PlayerBubble;
	ais: AiBubble[];
	pellets: Pellet[];
	nextId: number;
	spawnTimerMs: number;
	score: number;
	kills: number;
	/** Score multiplier for swallows in quick succession */
	combo: number;
	comboMs: number;
	status: 'playing' | 'over';
}

export interface BubbleInput {
	/** Steering direction, length 0 to 1 */
	dirX: number;
	dirY: number;
	/** Held down: boosts whenever the cooldown allows */
	boost: boolean;
}

export const NO_INPUT: BubbleInput = { dirX: 0, dirY: 0, boost: false };

export type BubbleEvent =
	| { type: 'eat'; kind: PelletKind; x: number; y: number; score: number }
	| {
			type: 'swallow';
			x: number;
			y: number;
			radius: number;
			byPlayer: boolean;
			combo: number;
			score: number;
	  }
	| { type: 'boost'; x: number; y: number }
	| { type: 'spawn'; x: number; y: number; radius: number }
	| { type: 'player-died'; x: number; y: number };

// -- Helpers -----------------------------------------------------------------------------------

export function clamp(value: number, min: number, max: number): number {
	return value < min ? min : value > max ? max : value;
}

export function distance(ax: number, ay: number, bx: number, by: number): number {
	return Math.hypot(ax - bx, ay - by);
}

/** Speed falls off with size, Agar-style; a boost multiplies it for a moment */
export function speedFor(radius: number, boostMs = 0): number {
	const base = BASE_SPEED * Math.pow(MIN_RADIUS / Math.max(MIN_RADIUS, radius), 0.32);
	return boostMs > 0 ? base * BOOST_SPEED : base;
}

/** The radius after adding an area */
export function grow(radius: number, area: number): number {
	return Math.min(MAX_RADIUS, Math.sqrt(radius * radius + area));
}

/** Whether `eater` is big enough to swallow `victim` */
export function canEat(eater: { radius: number }, victim: { radius: number }): boolean {
	return eater.radius > victim.radius * EAT_RATIO;
}

/** Whether the victim's center is far enough inside the eater */
export function inMouth(eater: Bubble, victim: Bubble): boolean {
	return (
		distance(eater.x, eater.y, victim.x, victim.y) < eater.radius - victim.radius * EAT_OVERLAP
	);
}

function margin(radius: number): number {
	return WALL + radius;
}

function clampPoint(x: number, y: number, radius: number): { x: number; y: number } {
	return {
		x: clamp(x, margin(radius), WORLD_SIZE - margin(radius)),
		y: clamp(y, margin(radius), WORLD_SIZE - margin(radius))
	};
}

function randomPoint(
	random: Random,
	radius: number,
	awayFrom?: { x: number; y: number }
): { x: number; y: number } {
	for (let attempt = 0; attempt < 16; attempt++) {
		const x = margin(radius) + random() * (WORLD_SIZE - margin(radius) * 2);
		const y = margin(radius) + random() * (WORLD_SIZE - margin(radius) * 2);
		if (!awayFrom || distance(x, y, awayFrom.x, awayFrom.y) > 420) return { x, y };
	}
	return { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };
}

// -- Creation ----------------------------------------------------------------------------------

function spawnPellet(state: BubbleState, kind: PelletKind, random: Random): void {
	const radius = kind === 'ram' ? RAM_RADIUS : GPU_RADIUS;
	const { x, y } = randomPoint(random, radius, state.player);
	state.pellets.push({ id: state.nextId++, kind, x, y });
}

function spawnAi(state: BubbleState, random: Random): BubbleEvent {
	const [low, high] = AI_SIZE;
	const radius = clamp(
		state.player.radius * (low + random() * (high - low)),
		MIN_RADIUS,
		MAX_RADIUS
	);
	const { x, y } = randomPoint(random, radius, state.player);
	state.ais.push({
		id: state.nextId++,
		x,
		y,
		radius,
		wanderAngle: random() * TAU,
		wanderMs: 400 + random() * 900
	});
	return { type: 'spawn', x, y, radius };
}

export function createGame(random: Random): BubbleState {
	const state: BubbleState = {
		timeMs: 0,
		player: {
			id: 0,
			x: WORLD_SIZE / 2,
			y: WORLD_SIZE / 2,
			radius: START_RADIUS,
			boostMs: 0,
			boostCooldownMs: 0
		},
		ais: [],
		pellets: [],
		nextId: 1,
		spawnTimerMs: AI_SPAWN_MS,
		score: 0,
		kills: 0,
		combo: 1,
		comboMs: 0,
		status: 'playing'
	};
	for (let i = 0; i < RAM_COUNT; i++) spawnPellet(state, 'ram', random);
	for (let i = 0; i < GPU_COUNT; i++) spawnPellet(state, 'gpu', random);
	for (let i = 0; i < 5; i++) spawnAi(state, random);
	return state;
}

// -- Eating ------------------------------------------------------------------------------------

function eatPellet(
	state: BubbleState,
	pellet: Pellet,
	bubble: Bubble,
	byPlayer: boolean,
	events: BubbleEvent[]
): void {
	state.pellets = state.pellets.filter((other) => other.id !== pellet.id);
	const area = pellet.kind === 'ram' ? RAM_AREA : GPU_AREA;
	bubble.radius = grow(bubble.radius, area);
	if (byPlayer) {
		const score = pellet.kind === 'ram' ? RAM_SCORE : GPU_SCORE;
		state.score += score;
		events.push({ type: 'eat', kind: pellet.kind, x: pellet.x, y: pellet.y, score });
	}
}

function eatBubble(
	state: BubbleState,
	eater: Bubble,
	victim: Bubble,
	byPlayer: boolean,
	events: BubbleEvent[]
): void {
	eater.radius = grow(eater.radius, victim.radius * victim.radius * EAT_GAIN);
	let combo = 1;
	let score = 0;
	if (byPlayer) {
		// Swallowing again before the window closes multiplies the points
		combo = state.comboMs > 0 ? state.combo + 1 : 1;
		state.combo = combo;
		state.comboMs = COMBO_MS;
		score = Math.round(victim.radius) * combo;
		state.score += score;
		state.kills += 1;
	}
	events.push({
		type: 'swallow',
		x: victim.x,
		y: victim.y,
		radius: victim.radius,
		byPlayer,
		combo,
		score
	});
}

/** Chips near the rim drift in, so collecting feels like a vacuum rather than a pixel-perfect fit */
function magnetPellets(state: BubbleState, bubble: Bubble, dtMs: number): void {
	const dt = dtMs / 1000;
	const reach = bubble.radius + MAGNET_REACH;
	for (const pellet of state.pellets) {
		const d = distance(bubble.x, bubble.y, pellet.x, pellet.y);
		if (d >= reach || d < 1) continue;
		const pull = Math.min(d, MAGNET_SPEED * dt);
		pellet.x += ((bubble.x - pellet.x) / d) * pull;
		pellet.y += ((bubble.y - pellet.y) / d) * pull;
	}
}

/** A bubble sweeps up every chip it covers */
function eatPellets(
	state: BubbleState,
	bubble: Bubble,
	byPlayer: boolean,
	events: BubbleEvent[]
): void {
	for (const pellet of [...state.pellets]) {
		const reach = bubble.radius - (pellet.kind === 'ram' ? RAM_RADIUS : GPU_RADIUS) * 0.4;
		if (distance(bubble.x, bubble.y, pellet.x, pellet.y) > reach) continue;
		eatPellet(state, pellet, bubble, byPlayer, events);
	}
}

// -- One fixed step ----------------------------------------------------------------------------

function stepPlayer(
	state: BubbleState,
	input: BubbleInput,
	dtMs: number,
	events: BubbleEvent[]
): void {
	const player = state.player;
	const dt = dtMs / 1000;
	player.boostMs = Math.max(0, player.boostMs - dtMs);
	player.boostCooldownMs = Math.max(0, player.boostCooldownMs - dtMs);

	if (
		input.boost &&
		player.boostCooldownMs <= 0 &&
		player.radius * Math.sqrt(1 - BOOST_COST_SHARE) >= BOOST_FLOOR
	) {
		player.radius = Math.sqrt(player.radius * player.radius * (1 - BOOST_COST_SHARE));
		player.boostMs = BOOST_MS;
		player.boostCooldownMs = BOOST_COOLDOWN_MS;
		events.push({ type: 'boost', x: player.x, y: player.y });
	}

	const length = Math.hypot(input.dirX, input.dirY);
	if (length > 0.001) {
		const scale = 1 / Math.max(1, length);
		const speed = speedFor(player.radius, player.boostMs);
		const next = clampPoint(
			player.x + input.dirX * scale * speed * dt,
			player.y + input.dirY * scale * speed * dt,
			player.radius
		);
		player.x = next.x;
		player.y = next.y;
	}

	magnetPellets(state, player, dtMs);
	eatPellets(state, player, true, events);

	// Swallow the smaller models
	for (const ai of [...state.ais]) {
		if (!canEat(player, ai) || !inMouth(player, ai)) continue;
		state.ais = state.ais.filter((other) => other.id !== ai.id);
		eatBubble(state, player, ai, true, events);
	}
}

function nearestThreat(state: BubbleState, ai: AiBubble): Bubble | null {
	let best: Bubble | null = null;
	let bestDistance = AI_THREAT_RANGE;
	const consider = (other: Bubble) => {
		if (other.id === ai.id || !canEat(other, ai)) return;
		const d = distance(other.x, other.y, ai.x, ai.y);
		if (d < bestDistance) {
			bestDistance = d;
			best = other;
		}
	};
	consider(state.player);
	for (const other of state.ais) consider(other);
	return best;
}

function nearestPrey(state: BubbleState, ai: AiBubble): Bubble | null {
	let best: Bubble | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	const consider = (other: Bubble) => {
		if (other.id === ai.id || !canEat(ai, other)) return;
		const d = distance(other.x, other.y, ai.x, ai.y);
		if (d < bestDistance) {
			bestDistance = d;
			best = other;
		}
	};
	consider(state.player);
	for (const other of state.ais) consider(other);
	return best;
}

function nearestPellet(state: BubbleState, ai: AiBubble): Pellet | null {
	let best: Pellet | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	for (const pellet of state.pellets) {
		const d = distance(pellet.x, pellet.y, ai.x, ai.y);
		if (d < bestDistance) {
			bestDistance = d;
			best = pellet;
		}
	}
	return best;
}

function stepAi(state: BubbleState, random: Random, dtMs: number, events: BubbleEvent[]): void {
	const dt = dtMs / 1000;
	for (const ai of [...state.ais]) {
		if (!state.ais.some((other) => other.id === ai.id)) continue;
		ai.wanderMs -= dtMs;
		if (ai.wanderMs <= 0) {
			ai.wanderAngle = random() * TAU;
			ai.wanderMs = 400 + random() * 900;
		}

		const threat = nearestThreat(state, ai);
		const prey = threat ? null : nearestPrey(state, ai);
		const chip = threat || prey ? null : nearestPellet(state, ai);
		let angle: number;
		if (threat) angle = Math.atan2(ai.y - threat.y, ai.x - threat.x);
		else if (prey) angle = Math.atan2(prey.y - ai.y, prey.x - ai.x);
		else if (chip) angle = Math.atan2(chip.y - ai.y, chip.x - ai.x);
		else angle = ai.wanderAngle;

		const speed = speedFor(ai.radius) * AI_SPEED;
		const next = clampPoint(
			ai.x + Math.cos(angle) * speed * dt,
			ai.y + Math.sin(angle) * speed * dt,
			ai.radius
		);
		ai.x = next.x;
		ai.y = next.y;

		eatPellets(state, ai, false, events);

		// The rival can swallow the player
		if (canEat(ai, state.player) && inMouth(ai, state.player)) {
			state.status = 'over';
			events.push({ type: 'player-died', x: state.player.x, y: state.player.y });
			return;
		}
		// ...and other rivals
		for (const other of [...state.ais]) {
			if (other.id === ai.id || !canEat(ai, other) || !inMouth(ai, other)) continue;
			state.ais = state.ais.filter((candidate) => candidate.id !== other.id);
			eatBubble(state, ai, other, false, events);
		}
	}
}

function refill(state: BubbleState, random: Random): void {
	for (const [kind, count] of [
		['ram', RAM_COUNT],
		['gpu', GPU_COUNT]
	] as const) {
		const have = state.pellets.filter((pellet) => pellet.kind === kind).length;
		if (have < count) spawnPellet(state, kind, random);
	}
}

/** One fixed step; the state is changed in place and what happened is returned */
export function stepGame(
	state: BubbleState,
	input: BubbleInput,
	random: Random,
	dtMs = 1000 / 60
): BubbleEvent[] {
	const events: BubbleEvent[] = [];
	if (state.status !== 'playing') return events;
	state.timeMs += dtMs;
	state.comboMs = Math.max(0, state.comboMs - dtMs);
	if (state.comboMs === 0) state.combo = 1;

	stepPlayer(state, input, dtMs, events);
	if (state.status === 'playing') stepAi(state, random, dtMs, events);
	refill(state, random);

	state.spawnTimerMs -= dtMs;
	if (state.spawnTimerMs <= 0) {
		state.spawnTimerMs = aiSpawnInterval(state.player.radius);
		if (state.ais.length < AI_MAX) events.push(spawnAi(state, random));
	}
	return events;
}
