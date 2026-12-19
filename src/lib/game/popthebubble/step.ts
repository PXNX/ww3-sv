/*
 * Pop the Bubble rules: a growing player bubble (which can split in two and throw chips),
 * a board of RAM and GPU chips, and rival AI bubbles that hunt the smaller and flee the bigger
 * ones. Everything is plain data over a seeded Random, so a run replays exactly in a test.
 * stepGame mutates the state and returns events.
 */
import type { Random } from '#lib/game/random.js';
import {
	AI_MAX,
	AI_SIZE,
	AI_SPEED,
	AI_SPAWN_MS,
	AI_THREAT_RANGE,
	BASE_SPEED,
	COMBO_MS,
	EAT_GAIN,
	EAT_OVERLAP,
	EAT_RATIO,
	EJECT_DRAG,
	EJECT_SPEED,
	FEED_KEEP,
	FEED_MIN_RADIUS,
	FEED_SHARE,
	GPU_AREA,
	GPU_COUNT,
	GPU_RADIUS,
	GPU_SCORE,
	MAX_RADIUS,
	MERGE_MS,
	MIN_RADIUS,
	RAM_AREA,
	RAM_COUNT,
	RAM_RADIUS,
	RAM_SCORE,
	RIVAL_BEHAVIOR,
	RIVAL_PERSONALITIES,
	SPLIT_MIN_RADIUS,
	START_RADIUS,
	WALL,
	WORLD_SIZE,
	aiSpawnInterval,
	type RivalPersonality
} from './config';

const TAU = Math.PI * 2;

export type PelletKind = 'ram' | 'gpu';

export interface Pellet {
	id: number;
	kind: PelletKind;
	x: number;
	y: number;
	/** Drift while a thrown chip flies; zero for chips lying on the board */
	vx: number;
	vy: number;
	/** Area it pays when eaten: the kind's own area, or what a feed threw */
	area: number;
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
	/** How this model behaves */
	personality: RivalPersonality;
	/** Where it is heading until it looks at the field again */
	intentAngle: number;
	/** Countdown to the next look */
	thinkMs: number;
}

export interface PlayerBubble extends Bubble {
	/** The halves can merge again when this reaches zero */
	mergeMs: number;
}

export interface BubbleState {
	timeMs: number;
	player: PlayerBubble;
	/** The second half of a split, until it merges back or is eaten */
	shard: PlayerBubble | null;
	/** Where the last steering pointed, for splitting and feeding */
	aimAngle: number;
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
}

export const NO_INPUT: BubbleInput = { dirX: 0, dirY: 0 };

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
	| { type: 'merge'; x: number; y: number; radius: number }
	| { type: 'spawn'; x: number; y: number; radius: number }
	| { type: 'player-died'; x: number; y: number };

// -- Helpers -----------------------------------------------------------------------------------

export function clamp(value: number, min: number, max: number): number {
	return value < min ? min : value > max ? max : value;
}

export function distance(ax: number, ay: number, bx: number, by: number): number {
	return Math.hypot(ax - bx, ay - by);
}

/** Speed falls off with size, Agar-style: a smaller cell is always the faster one */
export function speedFor(radius: number): number {
	return BASE_SPEED * Math.pow(MIN_RADIUS / Math.max(MIN_RADIUS, radius), 0.32);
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

/** Both halves of the player, the main bubble first */
export function playerCells(state: BubbleState): PlayerBubble[] {
	return state.shard ? [state.player, state.shard] : [state.player];
}

/** One radius for the whole player, as if the halves were one bubble */
export function totalRadius(state: BubbleState): number {
	return Math.sqrt(playerCells(state).reduce((sum, cell) => sum + cell.radius * cell.radius, 0));
}

/** Where the camera should sit: the middle of the player, weighted by area */
export function playerCenter(state: BubbleState): { x: number; y: number } {
	const cells = playerCells(state);
	const weight = cells.reduce((sum, cell) => sum + cell.radius * cell.radius, 0) || 1;
	return {
		x: cells.reduce((sum, cell) => sum + cell.x * cell.radius * cell.radius, 0) / weight,
		y: cells.reduce((sum, cell) => sum + cell.y * cell.radius * cell.radius, 0) / weight
	};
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
	state.pellets.push({
		id: state.nextId++,
		kind,
		x,
		y,
		vx: 0,
		vy: 0,
		area: kind === 'ram' ? RAM_AREA : GPU_AREA
	});
}

function spawnAi(state: BubbleState, random: Random): BubbleEvent {
	const [low, high] = AI_SIZE;
	const radius = clamp(
		state.player.radius * (low + random() * (high - low)),
		MIN_RADIUS,
		MAX_RADIUS
	);
	const { x, y } = randomPoint(random, radius, state.player);
	const personality = RIVAL_PERSONALITIES[Math.floor(random() * RIVAL_PERSONALITIES.length)];
	const wanderAngle = random() * TAU;
	state.ais.push({
		id: state.nextId++,
		x,
		y,
		radius,
		wanderAngle,
		wanderMs: 400 + random() * 900,
		personality,
		intentAngle: wanderAngle,
		thinkMs: RIVAL_BEHAVIOR[personality].reaction * random()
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
			mergeMs: 0
		},
		shard: null,
		aimAngle: 0,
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

// -- Splitting and feeding ---------------------------------------------------------------------

/** Halves the main bubble into two, both faster for being smaller; false when not possible */
export function splitPlayer(state: BubbleState): boolean {
	const player = state.player;
	if (state.shard || player.radius < SPLIT_MIN_RADIUS) return false;
	const radius = Math.sqrt((player.radius * player.radius) / 2);
	player.radius = radius;
	player.mergeMs = MERGE_MS;
	const ahead = clampPoint(
		player.x + Math.cos(state.aimAngle) * radius * 1.5,
		player.y + Math.sin(state.aimAngle) * radius * 1.5,
		radius
	);
	state.shard = { id: state.nextId++, x: ahead.x, y: ahead.y, radius, mergeMs: MERGE_MS };
	return true;
}

/** Throws a chip ahead, shrinking the thrower; false when it is too small */
export function feedPlayer(state: BubbleState): boolean {
	const source =
		state.shard && state.shard.radius > state.player.radius ? state.shard : state.player;
	if (source.radius < FEED_MIN_RADIUS) return false;
	const lost = source.radius * source.radius * FEED_SHARE;
	source.radius = Math.sqrt(source.radius * source.radius - lost);
	const angle = state.aimAngle;
	const start = clampPoint(
		source.x + Math.cos(angle) * (source.radius + 10),
		source.y + Math.sin(angle) * (source.radius + 10),
		6
	);
	state.pellets.push({
		id: state.nextId++,
		kind: 'gpu',
		x: start.x,
		y: start.y,
		vx: Math.cos(angle) * EJECT_SPEED,
		vy: Math.sin(angle) * EJECT_SPEED,
		area: lost * FEED_KEEP
	});
	return true;
}

function mergeShard(state: BubbleState, events: BubbleEvent[]): void {
	const shard = state.shard;
	if (!shard) return;
	state.player.radius = grow(state.player.radius, shard.radius * shard.radius);
	state.shard = null;
	events.push({ type: 'merge', x: shard.x, y: shard.y, radius: shard.radius });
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
	bubble.radius = grow(bubble.radius, pellet.area);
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
	const reach = bubble.radius + 30;
	for (const pellet of state.pellets) {
		// A chip still flying from a feed is not pulled back into the thrower
		if (pellet.vx !== 0 || pellet.vy !== 0) continue;
		const d = distance(bubble.x, bubble.y, pellet.x, pellet.y);
		if (d >= reach || d < 1) continue;
		const pull = Math.min(d, 170 * dt);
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
	// Backwards: eating removes the current chip, which leaves the lower indices intact
	for (let index = state.pellets.length - 1; index >= 0; index--) {
		const pellet = state.pellets[index];
		const reach = bubble.radius - (pellet.kind === 'ram' ? RAM_RADIUS : GPU_RADIUS) * 0.4;
		if (distance(bubble.x, bubble.y, pellet.x, pellet.y) > reach) continue;
		eatPellet(state, pellet, bubble, byPlayer, events);
	}
}

// -- One fixed step ----------------------------------------------------------------------------

function moveCell(
	cell: PlayerBubble,
	dirX: number,
	dirY: number,
	length: number,
	dt: number
): void {
	if (length <= 0.001) return;
	const scale = 1 / Math.max(1, length);
	const speed = speedFor(cell.radius);
	const next = clampPoint(
		cell.x + dirX * scale * speed * dt,
		cell.y + dirY * scale * speed * dt,
		cell.radius
	);
	cell.x = next.x;
	cell.y = next.y;
}

function stepPlayer(
	state: BubbleState,
	input: BubbleInput,
	dtMs: number,
	events: BubbleEvent[]
): void {
	const dt = dtMs / 1000;
	const length = Math.hypot(input.dirX, input.dirY);
	if (length > 0.001) state.aimAngle = Math.atan2(input.dirY, input.dirX);

	state.player.mergeMs = Math.max(0, state.player.mergeMs - dtMs);
	moveCell(state.player, input.dirX, input.dirY, length, dt);
	if (state.shard) {
		state.shard.mergeMs = Math.max(0, state.shard.mergeMs - dtMs);
		moveCell(state.shard, input.dirX, input.dirY, length, dt);
		if (
			state.shard.mergeMs <= 0 &&
			state.player.mergeMs <= 0 &&
			distance(state.shard.x, state.shard.y, state.player.x, state.player.y) <
				Math.max(state.player.radius, state.shard.radius)
		) {
			mergeShard(state, events);
		}
	}

	for (const cell of playerCells(state)) {
		magnetPellets(state, cell, dtMs);
		eatPellets(state, cell, true, events);
		// Swallow the smaller models (backwards, since eating removes from the array)
		for (let index = state.ais.length - 1; index >= 0; index--) {
			const ai = state.ais[index];
			if (!canEat(cell, ai) || !inMouth(cell, ai)) continue;
			state.ais = state.ais.filter((other) => other.id !== ai.id);
			eatBubble(state, cell, ai, true, events);
		}
	}
}

function nearestThreat(state: BubbleState, ai: AiBubble, range: number): Bubble | null {
	let best: Bubble | null = null;
	let bestDistance = range;
	const consider = (other: Bubble) => {
		if (other.id === ai.id || !canEat(other, ai)) return;
		const d = distance(other.x, other.y, ai.x, ai.y);
		if (d < bestDistance) {
			bestDistance = d;
			best = other;
		}
	};
	for (const cell of playerCells(state)) consider(cell);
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
	for (const cell of playerCells(state)) consider(cell);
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

		const behavior = RIVAL_BEHAVIOR[ai.personality];
		ai.thinkMs -= dtMs;
		if (ai.thinkMs <= 0) {
			// A look at the field: the slow personalities keep their old heading longer
			ai.thinkMs = behavior.reaction;
			const threat = nearestThreat(state, ai, AI_THREAT_RANGE * behavior.threat);
			const prey = threat ? null : nearestPrey(state, ai);
			const chip = threat || prey ? null : nearestPellet(state, ai);
			if (threat) ai.intentAngle = Math.atan2(ai.y - threat.y, ai.x - threat.x);
			else if (prey) ai.intentAngle = Math.atan2(prey.y - ai.y, prey.x - ai.x);
			else if (chip) ai.intentAngle = Math.atan2(chip.y - ai.y, chip.x - ai.x);
			else ai.intentAngle = ai.wanderAngle;
		}

		const speed = speedFor(ai.radius) * AI_SPEED * behavior.speed;
		const next = clampPoint(
			ai.x + Math.cos(ai.intentAngle) * speed * dt,
			ai.y + Math.sin(ai.intentAngle) * speed * dt,
			ai.radius
		);
		ai.x = next.x;
		ai.y = next.y;

		eatPellets(state, ai, false, events);

		// The rival can swallow the player...
		if (canEat(ai, state.player) && inMouth(ai, state.player)) {
			state.status = 'over';
			events.push({ type: 'player-died', x: state.player.x, y: state.player.y });
			return;
		}
		// ...or the split-off half
		if (state.shard && canEat(ai, state.shard) && inMouth(ai, state.shard)) {
			const shard = state.shard;
			state.shard = null;
			eatBubble(state, ai, shard, false, events);
		}
		// ...and other rivals
		for (const other of [...state.ais]) {
			if (other.id === ai.id || !canEat(ai, other) || !inMouth(ai, other)) continue;
			state.ais = state.ais.filter((candidate) => candidate.id !== other.id);
			eatBubble(state, ai, other, false, events);
		}
	}
}

/** Thrown chips fly for a moment, then rest among the others */
function stepChips(state: BubbleState, dtMs: number): void {
	const dt = dtMs / 1000;
	const decay = Math.pow(EJECT_DRAG, dt);
	for (const pellet of state.pellets) {
		if (pellet.vx === 0 && pellet.vy === 0) continue;
		const next = clampPoint(pellet.x + pellet.vx * dt, pellet.y + pellet.vy * dt, 6);
		pellet.x = next.x;
		pellet.y = next.y;
		pellet.vx *= decay;
		pellet.vy *= decay;
		if (Math.hypot(pellet.vx, pellet.vy) < 8) {
			pellet.vx = 0;
			pellet.vy = 0;
		}
	}
}

function refill(state: BubbleState, random: Random): void {
	let ram = 0;
	let gpu = 0;
	for (const pellet of state.pellets) {
		if (pellet.kind === 'ram') ram += 1;
		else gpu += 1;
	}
	if (ram < RAM_COUNT) spawnPellet(state, 'ram', random);
	if (gpu < GPU_COUNT) spawnPellet(state, 'gpu', random);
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
	stepChips(state, dtMs);
	refill(state, random);

	state.spawnTimerMs -= dtMs;
	if (state.spawnTimerMs <= 0) {
		state.spawnTimerMs = aiSpawnInterval(totalRadius(state));
		if (state.ais.length < AI_MAX) events.push(spawnAi(state, random));
	}
	return events;
}
