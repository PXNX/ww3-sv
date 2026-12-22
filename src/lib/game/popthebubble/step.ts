/*
 * Pop the Bubble rules: a growing player bubble (which can split in two and throw chips),
 * a board of RAM and GPU chips, and rival AI bubbles that hunt the smaller and flee the bigger
 * ones. Everything is plain data over a seeded Random, so a run replays exactly in a test.
 * stepGame mutates the state and returns events.
 *
 * Squad mates share one world: the player who keeps it runs stepWorld with the mates' bubbles
 * (sent by their own devices) inside it, and everyone else runs stepMirror, which only moves their
 * own bubble and glides the rest of the world along until the next snapshot. What a mate eats or
 * loses on the keeper comes out as mate-* events, which the store turns into actions for that
 * mate; creditPellet, creditSwallow and loseCell apply them on the mate's side.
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
	DASH_COOLDOWN_MS,
	DASH_COST,
	DASH_MS,
	DASH_SPEED,
	EAT_GAIN,
	EAT_OVERLAP,
	EAT_RATIO,
	EJECT_DRAG,
	EJECT_SPEED,
	FEED_KEEP,
	FEED_MIN_RADIUS,
	FEED_SHARE,
	FIREWALL_CHIPS,
	FIREWALL_COST,
	FIREWALL_COUNT,
	FIREWALL_RADIUS,
	FIREWALL_SIGHT,
	GOLDEN_DISTANCE,
	GOLDEN_EVERY_MS,
	GOLDEN_FEAR,
	GOLDEN_FIRST_MS,
	GOLDEN_LIFE_MS,
	GOLDEN_MAX_RADIUS,
	GOLDEN_SCORE,
	GOLDEN_SIZE,
	GPU_AREA,
	GPU_COUNT,
	GPU_RADIUS,
	GPU_SCORE,
	LANDMARKS,
	LANDMARK_SHARE,
	MAGNET_POWER_PULL,
	MAGNET_POWER_REACH,
	MAGNET_REACH,
	MAGNET_SPEED,
	MAX_RADIUS,
	MERGE_MS,
	MIN_RADIUS,
	POWER_KINDS,
	POWER_MAX,
	POWER_MS,
	POWER_RADIUS,
	POWER_SPAWN_MS,
	POWER_START,
	RAM_AREA,
	RAM_COUNT,
	RAM_RADIUS,
	RAM_SCORE,
	RIVAL_BEHAVIOR,
	RIVAL_PERSONALITIES,
	SPAWN_SHIELD_MS,
	SPLIT_MIN_RADIUS,
	START_RADIUS,
	TURBO_SPEED,
	WALL,
	WORLD_SIZE,
	aiSpawnInterval,
	type PowerKind,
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
	/** Drawing offset that fades out, so a correction from the network glides instead of jumping */
	ox?: number;
	oy?: number;
}

/** A power-up waiting on the board */
export interface Power {
	id: number;
	kind: PowerKind;
	x: number;
	y: number;
}

/** A spiky node: bubbles bigger than it burst on it */
export interface Firewall {
	id: number;
	x: number;
	y: number;
}

/** What is running on the player's bubble, as time left */
export interface Boosts {
	magnet: number;
	shield: number;
	turbo: number;
	dash: number;
	dashCooldown: number;
}

/** A squad mate's bubble in the shared world: moved by the mate's own device, not by the rules */
export interface MateBubble {
	/** The mate's squad member id */
	owner: string;
	/** Their display name, drawn over the bubble */
	name: string;
	/** The main bubble first, then the split half; empty while the mate is out */
	cells: Bubble[];
	/** The mate's steering, length 0 to 1, to glide the bubble on between two of their frames */
	dirX: number;
	dirY: number;
	/** After a loss the mate is out of reach until their own device has heard of it */
	graceMs: number;
	/** What the grace is for: the whole mate (eaten) or only the split half */
	lost: 'all' | 'shard' | null;
	/** Power-ups running on them, as their own device reports it */
	shield?: boolean;
	magnet?: boolean;
	/** Turbo or a dash: glide them on faster */
	fast?: boolean;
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
	/** The golden model: runs from everyone, pays a jackpot */
	golden?: boolean;
	/** How long the golden model stays */
	lifeMs?: number;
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
	/** Squad mates in the same world; empty when playing alone */
	mates: MateBubble[];
	pellets: Pellet[];
	powers: Power[];
	firewalls: Firewall[];
	/** What is running on this player's own bubble */
	boosts: Boosts;
	powerTimerMs: number;
	goldenTimerMs: number;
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
			golden?: boolean;
	  }
	| { type: 'merge'; x: number; y: number; radius: number }
	| { type: 'spawn'; x: number; y: number; radius: number }
	| { type: 'player-died'; x: number; y: number }
	| { type: 'power'; kind: PowerKind; x: number; y: number }
	/** A bubble burst on a firewall */
	| { type: 'burst'; x: number; y: number; radius: number; byPlayer: boolean }
	| { type: 'golden'; x: number; y: number }
	| { type: 'mate-power'; owner: string; kind: PowerKind; x: number; y: number }
	| { type: 'mate-burst'; owner: string; cell: number; x: number; y: number }
	/** A mate's bubble ate a chip in the keeper's world: the area and score go to that mate */
	| {
			type: 'mate-eat';
			owner: string;
			cell: number;
			kind: PelletKind;
			area: number;
			x: number;
			y: number;
	  }
	/** A mate's bubble swallowed a rival in the keeper's world */
	| {
			type: 'mate-swallow';
			owner: string;
			cell: number;
			radius: number;
			x: number;
			y: number;
			golden?: boolean;
	  }
	/** A rival swallowed one of a mate's bubbles: cell 0 means the mate is out */
	| { type: 'mate-lost'; owner: string; cell: number; radius: number; x: number; y: number };

/** The split half of the player: a fixed id that can never collide with the keeper's ids */
export const PLAYER_SHARD_ID = -1;
/** How long a mate stays out of reach after a loss, while the news travels to them */
export const MATE_GRACE_MS = 1200;
/** A network correction fades out with this time constant, ms */
export const SMOOTH_MS = 120;
/** A correction larger than this is a jump (respawn, teleport): no gliding */
export const SMOOTH_MAX = 220;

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

/** The live mates' bubbles, each with its owner and index (0 the main bubble, 1 the split half) */
export function mateCells(state: BubbleState): { mate: MateBubble; cell: Bubble; index: number }[] {
	const cells: { mate: MateBubble; cell: Bubble; index: number }[] = [];
	for (const mate of state.mates) {
		mate.cells.forEach((cell, index) => cells.push({ mate, cell, index }));
	}
	return cells;
}

/**
 * The size new rivals are scaled to: the mean size of everyone playing, so a squad of a big and a
 * small player meets rivals in between. A fresh bubble's size when nobody is in.
 */
export function referenceRadius(state: BubbleState): number {
	const sizes: number[] = [];
	if (state.status === 'playing') sizes.push(totalRadius(state));
	for (const mate of state.mates) {
		if (mate.cells.length === 0) continue;
		sizes.push(Math.sqrt(mate.cells.reduce((sum, cell) => sum + cell.radius * cell.radius, 0)));
	}
	if (sizes.length === 0) return START_RADIUS;
	return sizes.reduce((sum, size) => sum + size, 0) / sizes.length;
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
	let { x, y } = randomPoint(random, radius, state.player);
	if (random() < LANDMARK_SHARE) {
		const spot = LANDMARKS[Math.floor(random() * LANDMARKS.length)];
		const at = clampPoint(
			spot.x + (random() - 0.5) * spot.w * 1.1,
			spot.y + (random() - 0.5) * spot.h * 1.1,
			radius
		);
		// Not under the player's nose: chips should be found, not appear
		if (distance(at.x, at.y, state.player.x, state.player.y) > state.player.radius + 260) {
			({ x, y } = at);
		}
	}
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
		referenceRadius(state) * (low + random() * (high - low)),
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

function spawnPower(state: BubbleState, random: Random): void {
	const { x, y } = randomPoint(random, POWER_RADIUS);
	const kind = POWER_KINDS[Math.floor(random() * POWER_KINDS.length)];
	state.powers.push({ id: state.nextId++, kind, x, y });
}

function spawnFirewall(state: BubbleState, random: Random): void {
	const { x, y } = randomPoint(random, FIREWALL_RADIUS, state.player);
	state.firewalls.push({ id: state.nextId++, x, y });
}

/** The golden model lands within reach of someone who is playing, so there is a chase */
export function spawnGolden(state: BubbleState, random: Random): BubbleEvent {
	const radius = clamp(referenceRadius(state) * GOLDEN_SIZE, MIN_RADIUS, GOLDEN_MAX_RADIUS);
	const cells: Bubble[] = state.status === 'playing' ? [state.player] : [];
	for (const mate of state.mates) if (mate.cells[0]) cells.push(mate.cells[0]);
	const near = cells[Math.floor(random() * cells.length)];
	const angle = random() * TAU;
	const reach = GOLDEN_DISTANCE + (near?.radius ?? 0);
	const { x, y } = near
		? clampPoint(near.x + Math.cos(angle) * reach, near.y + Math.sin(angle) * reach, radius)
		: randomPoint(random, radius);
	state.ais.push({
		id: state.nextId++,
		x,
		y,
		radius,
		wanderAngle: angle,
		wanderMs: 600,
		personality: 'cautious',
		intentAngle: angle,
		thinkMs: 0,
		golden: true,
		lifeMs: GOLDEN_LIFE_MS
	});
	return { type: 'golden', x, y };
}

const NO_BOOSTS: Boosts = { magnet: 0, shield: 0, turbo: 0, dash: 0, dashCooldown: 0 };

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
		mates: [],
		pellets: [],
		powers: [],
		firewalls: [],
		boosts: { ...NO_BOOSTS },
		powerTimerMs: POWER_SPAWN_MS,
		goldenTimerMs: GOLDEN_FIRST_MS,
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
	for (let i = 0; i < FIREWALL_COUNT; i++) spawnFirewall(state, random);
	for (let i = 0; i < POWER_START; i++) spawnPower(state, random);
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
	state.shard = { id: PLAYER_SHARD_ID, x: ahead.x, y: ahead.y, radius, mergeMs: MERGE_MS };
	return true;
}

/** A burst of speed along the current heading, paid with a little size */
export function dashPlayer(state: BubbleState): boolean {
	const boosts = state.boosts;
	if (state.status !== 'playing' || boosts.dashCooldown > 0) return false;
	boosts.dash = DASH_MS;
	boosts.dashCooldown = DASH_COOLDOWN_MS;
	for (const cell of playerCells(state)) {
		cell.radius = Math.max(
			Math.min(cell.radius, MIN_RADIUS),
			cell.radius * Math.sqrt(1 - DASH_COST)
		);
	}
	return true;
}

/** How much faster than its size allows the player moves right now */
export function playerPace(state: BubbleState): number {
	const { dash, turbo } = state.boosts;
	return (dash > 0 ? DASH_SPEED : 1) * (turbo > 0 ? TURBO_SPEED : 1);
}

function tickBoosts(state: BubbleState, dtMs: number): void {
	const boosts = state.boosts;
	for (const key of Object.keys(boosts) as (keyof Boosts)[]) {
		boosts[key] = Math.max(0, boosts[key] - dtMs);
	}
}

/** Throws a chip ahead, shrinking the thrower; false when it is too small */
export function feedPlayer(state: BubbleState): boolean {
	return throwChip(state) !== null;
}

/** Throws a chip ahead and returns it; null when the bubble is too small */
export function throwChip(state: BubbleState): Pellet | null {
	const source =
		state.shard && state.shard.radius > state.player.radius ? state.shard : state.player;
	if (source.radius < FEED_MIN_RADIUS) return null;
	const lost = source.radius * source.radius * FEED_SHARE;
	source.radius = Math.sqrt(source.radius * source.radius - lost);
	const angle = state.aimAngle;
	const start = clampPoint(
		source.x + Math.cos(angle) * (source.radius + 10),
		source.y + Math.sin(angle) * (source.radius + 10),
		6
	);
	const chip: Pellet = {
		id: state.nextId++,
		kind: 'gpu',
		x: start.x,
		y: start.y,
		vx: Math.cos(angle) * EJECT_SPEED,
		vy: Math.sin(angle) * EJECT_SPEED,
		area: lost * FEED_KEEP
	};
	state.pellets.push(chip);
	return chip;
}

/** A chip a mate threw, landing in the keeper's world */
export function addThrownChip(
	state: BubbleState,
	chip: { x: number; y: number; vx: number; vy: number; area: number }
): Pellet {
	const start = clampPoint(chip.x, chip.y, 6);
	const pellet: Pellet = {
		id: state.nextId++,
		kind: 'gpu',
		x: start.x,
		y: start.y,
		vx: chip.vx,
		vy: chip.vy,
		area: chip.area
	};
	state.pellets.push(pellet);
	return pellet;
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
	victim: Bubble & { golden?: boolean },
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
		score = (Math.round(victim.radius) + (victim.golden ? GOLDEN_SCORE : 0)) * combo;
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
		score,
		...(victim.golden ? { golden: true } : {})
	});
}

/** Chips near the rim drift in, so collecting feels like a vacuum rather than a pixel-perfect fit */
function magnetPellets(state: BubbleState, bubble: Bubble, dtMs: number, powered: boolean): void {
	const dt = dtMs / 1000;
	const reach = bubble.radius + MAGNET_REACH + (powered ? MAGNET_POWER_REACH : 0);
	const speed = MAGNET_SPEED * (powered ? MAGNET_POWER_PULL : 1);
	for (const pellet of state.pellets) {
		// A chip still flying from a feed is not pulled back into the thrower
		if (pellet.vx !== 0 || pellet.vy !== 0) continue;
		const d = distance(bubble.x, bubble.y, pellet.x, pellet.y);
		if (d >= reach || d < 1) continue;
		const pull = Math.min(d, speed * dt);
		pellet.x += ((bubble.x - pellet.x) / d) * pull;
		pellet.y += ((bubble.y - pellet.y) / d) * pull;
	}
}

/** The power-up this bubble touches, taken off the board */
function takePower(state: BubbleState, bubble: Bubble): Power | null {
	const at = state.powers.findIndex(
		(power) => distance(bubble.x, bubble.y, power.x, power.y) < bubble.radius + POWER_RADIUS * 0.6
	);
	return at < 0 ? null : state.powers.splice(at, 1)[0];
}

/** Whether this bubble is big enough to burst, and deep enough on the firewall to do it */
function hitsFirewall(bubble: Bubble, firewall: Firewall): boolean {
	return (
		canEat(bubble, { radius: FIREWALL_RADIUS }) &&
		distance(bubble.x, bubble.y, firewall.x, firewall.y) < bubble.radius
	);
}

/** Bursts a bubble on the firewall it touches: part of it scatters as chips around the rim */
function burstCell(state: BubbleState, bubble: Bubble, shielded: boolean): Firewall | null {
	const at = state.firewalls.findIndex((firewall) => hitsFirewall(bubble, firewall));
	if (at < 0) return null;
	const [firewall] = state.firewalls.splice(at, 1);
	// A shield takes the hit: the firewall is gone, the bubble stays whole
	if (shielded) return firewall;
	const lost = bubble.radius * bubble.radius * FIREWALL_COST;
	shrinkBurst(bubble);
	for (let i = 0; i < FIREWALL_CHIPS; i++) {
		const angle = (i / FIREWALL_CHIPS) * TAU;
		const reach = bubble.radius + 16;
		addThrownChip(state, {
			x: bubble.x + Math.cos(angle) * reach,
			y: bubble.y + Math.sin(angle) * reach,
			vx: Math.cos(angle) * EJECT_SPEED,
			vy: Math.sin(angle) * EJECT_SPEED,
			area: (lost * FEED_KEEP) / FIREWALL_CHIPS
		});
	}
	return firewall;
}

function shrinkBurst(bubble: Bubble): void {
	bubble.radius = Math.max(MIN_RADIUS, bubble.radius * Math.sqrt(1 - FIREWALL_COST));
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
	dt: number,
	pace: number
): void {
	if (length <= 0.001) return;
	const scale = 1 / Math.max(1, length);
	const speed = speedFor(cell.radius) * pace;
	const next = clampPoint(
		cell.x + dirX * scale * speed * dt,
		cell.y + dirY * scale * speed * dt,
		cell.radius
	);
	cell.x = next.x;
	cell.y = next.y;
}

/** Moves the player's own bubbles and merges the halves; no eating (that is the world's call) */
function moveOwn(
	state: BubbleState,
	input: BubbleInput,
	dtMs: number,
	events: BubbleEvent[]
): void {
	const dt = dtMs / 1000;
	const length = Math.hypot(input.dirX, input.dirY);
	if (length > 0.001) state.aimAngle = Math.atan2(input.dirY, input.dirX);
	const pace = playerPace(state);
	// A dash carries on straight ahead even when the stick is let go
	const dashing = state.boosts.dash > 0 && length <= 0.001;
	const dirX = dashing ? Math.cos(state.aimAngle) : input.dirX;
	const dirY = dashing ? Math.sin(state.aimAngle) : input.dirY;
	const push = dashing ? 1 : length;
	tickBoosts(state, dtMs);

	state.player.mergeMs = Math.max(0, state.player.mergeMs - dtMs);
	moveCell(state.player, dirX, dirY, push, dt, pace);
	if (state.shard) {
		state.shard.mergeMs = Math.max(0, state.shard.mergeMs - dtMs);
		moveCell(state.shard, dirX, dirY, push, dt, pace);
		if (
			state.shard.mergeMs <= 0 &&
			state.player.mergeMs <= 0 &&
			distance(state.shard.x, state.shard.y, state.player.x, state.player.y) <
				Math.max(state.player.radius, state.shard.radius)
		) {
			mergeShard(state, events);
		}
	}
}

function stepPlayer(
	state: BubbleState,
	input: BubbleInput,
	dtMs: number,
	events: BubbleEvent[]
): void {
	moveOwn(state, input, dtMs, events);
	for (const cell of playerCells(state)) {
		magnetPellets(state, cell, dtMs, state.boosts.magnet > 0);
		eatPellets(state, cell, true, events);
		const power = takePower(state, cell);
		if (power) events.push(...grantPower(state, power.kind, power.x, power.y));
		const firewall = burstCell(state, cell, state.boosts.shield > 0);
		if (firewall) {
			events.push({
				type: 'burst',
				x: firewall.x,
				y: firewall.y,
				radius: cell.radius,
				byPlayer: true
			});
		}
		// Swallow the smaller models (backwards, since eating removes from the array)
		for (let index = state.ais.length - 1; index >= 0; index--) {
			const ai = state.ais[index];
			if (!canEat(cell, ai) || !inMouth(cell, ai)) continue;
			state.ais = state.ais.filter((other) => other.id !== ai.id);
			eatBubble(state, cell, ai, true, events);
		}
	}
}

// -- Squad mates -------------------------------------------------------------------------------

/** Mates are in reach of the rules unless a loss of theirs is still on its way to them */
function reachableMates(state: BubbleState): { mate: MateBubble; cell: Bubble; index: number }[] {
	return mateCells(state).filter(({ mate }) => mate.graceMs <= 0);
}

/**
 * The keeper's side of a mate: their bubbles glide on along their steering between frames, sweep
 * up chips and swallow smaller rivals. Nothing is scored here: the events carry the credit to
 * the mate, whose own device keeps their score.
 */
function stepMates(state: BubbleState, dtMs: number, events: BubbleEvent[]): void {
	glideMates(state, dtMs);
	for (const { mate, cell, index } of reachableMates(state)) {
		magnetPellets(state, cell, dtMs, mate.magnet === true);
		const power = takePower(state, cell);
		if (power) {
			events.push({
				type: 'mate-power',
				owner: mate.owner,
				kind: power.kind,
				x: power.x,
				y: power.y
			});
		}
		const firewall = burstCell(state, cell, mate.shield === true);
		if (firewall) {
			// Behind a shield nothing is lost: only the firewall goes, which cell -1 says
			events.push({
				type: 'mate-burst',
				owner: mate.owner,
				cell: mate.shield ? -1 : index,
				x: firewall.x,
				y: firewall.y
			});
		}
		for (let at = state.pellets.length - 1; at >= 0; at--) {
			const pellet = state.pellets[at];
			const reach = cell.radius - (pellet.kind === 'ram' ? RAM_RADIUS : GPU_RADIUS) * 0.4;
			if (distance(cell.x, cell.y, pellet.x, pellet.y) > reach) continue;
			state.pellets.splice(at, 1);
			cell.radius = grow(cell.radius, pellet.area);
			events.push({
				type: 'mate-eat',
				owner: mate.owner,
				cell: index,
				kind: pellet.kind,
				area: pellet.area,
				x: pellet.x,
				y: pellet.y
			});
		}
		for (let at = state.ais.length - 1; at >= 0; at--) {
			const ai = state.ais[at];
			if (!canEat(cell, ai) || !inMouth(cell, ai)) continue;
			state.ais.splice(at, 1);
			cell.radius = grow(cell.radius, ai.radius * ai.radius * EAT_GAIN);
			events.push({
				type: 'mate-swallow',
				owner: mate.owner,
				cell: index,
				radius: ai.radius,
				x: ai.x,
				y: ai.y,
				...(ai.golden ? { golden: true } : {})
			});
		}
	}
}

/** One of a mate's bubbles was swallowed: the mate hears it and is out of reach meanwhile */
function loseMateCell(mate: MateBubble, cell: Bubble, index: number, events: BubbleEvent[]): void {
	events.push({
		type: 'mate-lost',
		owner: mate.owner,
		cell: index,
		radius: cell.radius,
		x: cell.x,
		y: cell.y
	});
	mate.graceMs = MATE_GRACE_MS;
	if (index === 0) {
		mate.lost = 'all';
		mate.cells = [];
	} else {
		mate.lost = 'shard';
		mate.cells = mate.cells.slice(0, 1);
	}
}

/** A bubble in the squad fight: the keeper's own (mate null) or a mate's */
interface SquadCell {
	mate: MateBubble | null;
	cell: Bubble;
	index: number;
}

/** Whether a power-up keeps this player (null: the keeper) from being swallowed */
function isShielded(state: BubbleState, mate: MateBubble | null): boolean {
	return mate ? mate.shield === true : state.boosts.shield > 0;
}

function squadCells(state: BubbleState): SquadCell[] {
	const cells: SquadCell[] = [];
	if (state.status === 'playing') {
		playerCells(state).forEach((cell, index) => cells.push({ mate: null, cell, index }));
	}
	for (const { mate, cell, index } of reachableMates(state)) cells.push({ mate, cell, index });
	return cells;
}

/**
 * Squad mates are fair game for each other, as in any bubble arena: a big enough bubble swallows
 * a mate's (the keeper's own included). The keeper decides; the eater gets the kill and the
 * score, the eaten player hears it and is out (or loses the split half).
 */
function stepSquadEating(state: BubbleState, events: BubbleEvent[]): void {
	// One swallow at a time: the lists change with every bite
	for (let bites = 0; bites < 8; bites++) {
		const cells = squadCells(state);
		let bite: { eater: SquadCell; prey: SquadCell } | null = null;
		for (const eater of cells) {
			for (const prey of cells) {
				if (eater.mate === prey.mate || isShielded(state, prey.mate)) continue;
				if (canEat(eater.cell, prey.cell) && inMouth(eater.cell, prey.cell)) {
					bite = { eater, prey };
					break;
				}
			}
			if (bite) break;
		}
		if (!bite) return;
		const { eater, prey } = bite;
		const victim: Bubble = { id: 0, x: prey.cell.x, y: prey.cell.y, radius: prey.cell.radius };

		if (eater.mate) {
			eater.cell.radius = grow(eater.cell.radius, victim.radius * victim.radius * EAT_GAIN);
			events.push({
				type: 'mate-swallow',
				owner: eater.mate.owner,
				cell: eater.index,
				radius: victim.radius,
				x: victim.x,
				y: victim.y
			});
		} else {
			eatBubble(state, eater.cell, victim, true, events);
		}

		if (prey.mate) {
			loseMateCell(prey.mate, prey.cell, prey.index, events);
		} else if (prey.index === 1 && state.shard) {
			state.shard = null;
			events.push({
				type: 'swallow',
				x: victim.x,
				y: victim.y,
				radius: victim.radius,
				byPlayer: false,
				combo: 1,
				score: 0
			});
		} else {
			state.status = 'over';
			events.push({ type: 'player-died', x: victim.x, y: victim.y });
		}
	}
}

/** Mates' bubbles move on along their last steering, and old corrections fade */
function glideMates(state: BubbleState, dtMs: number): void {
	const dt = dtMs / 1000;
	for (const mate of state.mates) {
		mate.graceMs = Math.max(0, mate.graceMs - dtMs);
		if (mate.graceMs === 0) mate.lost = null;
		const length = Math.hypot(mate.dirX, mate.dirY);
		for (const cell of mate.cells) {
			if (length > 0.001) {
				const scale = 1 / Math.max(1, length);
				const speed = speedFor(cell.radius) * (mate.fast ? TURBO_SPEED : 1);
				const next = clampPoint(
					cell.x + mate.dirX * scale * speed * dt,
					cell.y + mate.dirY * scale * speed * dt,
					cell.radius
				);
				cell.x = next.x;
				cell.y = next.y;
			}
			fadeOffset(cell, dtMs);
		}
	}
}

/** Mate cells get ids below the player's own, so no rival or chip ever shares one */
function mateCellId(slot: number, index: number): number {
	return -10 - slot * 2 - index;
}

/**
 * A mate's own word on their bubble (sent a dozen times a second): their cells as [x, y, radius]
 * and their steering. An empty list means they are out. The new positions take over at once for
 * the rules, while the drawing glides there.
 */
export function setMate(
	state: BubbleState,
	owner: string,
	name: string,
	cells: readonly (readonly [number, number, number])[],
	dirX: number,
	dirY: number,
	running: { shield?: boolean; magnet?: boolean; fast?: boolean } = {}
): void {
	let mate = state.mates.find((entry) => entry.owner === owner);
	if (!mate) {
		mate = { owner, name, cells: [], dirX: 0, dirY: 0, graceMs: 0, lost: null };
		state.mates.push(mate);
	}
	mate.name = name;
	mate.dirX = dirX;
	mate.dirY = dirY;
	mate.shield = running.shield === true;
	mate.magnet = running.magnet === true;
	mate.fast = running.fast === true;
	// Eaten on the keeper: their device has not heard yet, so their old bubble stays away
	if (mate.lost === 'all' && mate.graceMs > 0) {
		if (cells.length === 0) mate.lost = null;
		mate.cells = [];
		return;
	}
	const incoming = mate.lost === 'shard' && mate.graceMs > 0 ? cells.slice(0, 1) : cells;
	const slot = state.mates.indexOf(mate);
	mate.cells = incoming.slice(0, 2).map(([x, y, radius], index) => {
		const old = mate.cells[index];
		const cell: Bubble = { id: mateCellId(slot, index), x, y, radius };
		if (old) glideFrom(cell, old.x + (old.ox ?? 0), old.y + (old.oy ?? 0));
		return cell;
	});
}

/** A mate left the match */
export function removeMate(state: BubbleState, owner: string): void {
	state.mates = state.mates.filter((mate) => mate.owner !== owner);
}

/** Sets a fading drawing offset so the bubble is still drawn where it was */
export function glideFrom(bubble: Bubble, drawnX: number, drawnY: number): void {
	const ox = drawnX - bubble.x;
	const oy = drawnY - bubble.y;
	if (Math.hypot(ox, oy) > SMOOTH_MAX) {
		bubble.ox = 0;
		bubble.oy = 0;
	} else {
		bubble.ox = ox;
		bubble.oy = oy;
	}
}

function fadeOffset(bubble: Bubble, dtMs: number): void {
	if (!bubble.ox && !bubble.oy) return;
	const keep = Math.exp(-dtMs / SMOOTH_MS);
	bubble.ox = (bubble.ox ?? 0) * keep;
	bubble.oy = (bubble.oy ?? 0) * keep;
	if (Math.abs(bubble.ox) < 0.05 && Math.abs(bubble.oy) < 0.05) {
		bubble.ox = 0;
		bubble.oy = 0;
	}
}

// -- Credit from the keeper, on the mate's own device ------------------------------------------

/** The player's own cell by index; the main bubble when the half is gone */
function ownCell(state: BubbleState, index: number): PlayerBubble {
	return index === 1 && state.shard ? state.shard : state.player;
}

/** The keeper saw one of this player's bubbles eat a chip */
export function creditPellet(
	state: BubbleState,
	cell: number,
	kind: PelletKind,
	area: number,
	x: number,
	y: number
): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	const bubble = ownCell(state, cell);
	bubble.radius = grow(bubble.radius, area);
	const score = kind === 'ram' ? RAM_SCORE : GPU_SCORE;
	state.score += score;
	return [{ type: 'eat', kind, x, y, score }];
}

/** The keeper saw one of this player's bubbles swallow a rival */
export function creditSwallow(
	state: BubbleState,
	cell: number,
	radius: number,
	x: number,
	y: number,
	golden = false
): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	const events: BubbleEvent[] = [];
	eatBubble(state, ownCell(state, cell), { id: 0, x, y, radius, golden }, true, events);
	return events;
}

/** A power-up starts running on this player's bubble */
export function grantPower(
	state: BubbleState,
	kind: PowerKind,
	x: number,
	y: number
): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	state.boosts[kind] = POWER_MS[kind];
	return [{ type: 'power', kind, x, y }];
}

/** The keeper saw one of this player's bubbles burst on a firewall; cell -1: the shield held */
export function creditBurst(state: BubbleState, cell: number, x: number, y: number): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	const bubble = ownCell(state, cell);
	if (cell >= 0) shrinkBurst(bubble);
	return [{ type: 'burst', x, y, radius: bubble.radius, byPlayer: true }];
}

/** The keeper saw a rival swallow one of this player's bubbles: the half, or the player */
export function loseCell(state: BubbleState, cell: number, x: number, y: number): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	if (cell === 1 && state.shard) {
		const shard = state.shard;
		state.shard = null;
		return [
			{
				type: 'swallow',
				x: shard.x,
				y: shard.y,
				radius: shard.radius,
				byPlayer: false,
				combo: 1,
				score: 0
			}
		];
	}
	state.status = 'over';
	return [{ type: 'player-died', x, y }];
}

/**
 * A fresh bubble for this player in a running world (a retry or a joined match): somewhere away
 * from anything that could eat it at once. The world itself stays as it is.
 */
export function respawnPlayer(state: BubbleState, random: Random): void {
	let best = { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };
	let bestRoom = -1;
	for (let attempt = 0; attempt < 24; attempt++) {
		const point = randomPoint(random, START_RADIUS);
		let room = Number.POSITIVE_INFINITY;
		for (const ai of state.ais) {
			room = Math.min(room, distance(ai.x, ai.y, point.x, point.y) - ai.radius);
		}
		if (room > bestRoom) {
			bestRoom = room;
			best = point;
		}
		if (room > 420) break;
	}
	state.player = { id: 0, x: best.x, y: best.y, radius: START_RADIUS, mergeMs: 0 };
	state.shard = null;
	state.boosts = { ...NO_BOOSTS, shield: SPAWN_SHIELD_MS };
	state.score = 0;
	state.kills = 0;
	state.combo = 1;
	state.comboMs = 0;
	state.status = 'playing';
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
	if (state.status === 'playing') for (const cell of playerCells(state)) consider(cell);
	for (const { cell } of reachableMates(state)) consider(cell);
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
	if (state.status === 'playing' && !isShielded(state, null)) {
		for (const cell of playerCells(state)) consider(cell);
	}
	for (const { mate, cell } of reachableMates(state)) if (!mate.shield) consider(cell);
	// The golden model is the players' to catch
	for (const other of state.ais) if (!other.golden) consider(other);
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

/** A rival's top speed, by size and personality */
export function aiSpeed(ai: AiBubble): number {
	return speedFor(ai.radius) * AI_SPEED * RIVAL_BEHAVIOR[ai.personality].speed;
}

function moveAi(ai: AiBubble, dt: number): void {
	const speed = aiSpeed(ai);
	const next = clampPoint(
		ai.x + Math.cos(ai.intentAngle) * speed * dt,
		ai.y + Math.sin(ai.intentAngle) * speed * dt,
		ai.radius
	);
	ai.x = next.x;
	ai.y = next.y;
}

/** The golden model runs from the nearest player, along the walls rather than into them */
function goldenHeading(state: BubbleState, ai: AiBubble): number {
	let nearest: Bubble | null = null;
	let room = GOLDEN_FEAR;
	for (const { cell } of squadCells(state)) {
		const gap = distance(cell.x, cell.y, ai.x, ai.y) - cell.radius;
		if (gap < room) {
			room = gap;
			nearest = cell;
		}
	}
	if (!nearest) return ai.wanderAngle;
	let dx = ai.x - nearest.x;
	let dy = ai.y - nearest.y;
	const edge = margin(ai.radius) + 60;
	if ((ai.x < edge && dx < 0) || (ai.x > WORLD_SIZE - edge && dx > 0)) {
		dy = Math.abs(dy) < 1 ? 1 : Math.sign(dy) * Math.hypot(dx, dy);
		dx = 0;
	}
	if ((ai.y < edge && dy < 0) || (ai.y > WORLD_SIZE - edge && dy > 0)) {
		dx = Math.abs(dx) < 1 ? (ai.x < WORLD_SIZE / 2 ? 1 : -1) : dx;
		dy = 0;
	}
	return Math.atan2(dy, dx);
}

/** A big rival swerves around a firewall ahead of it; the reckless ones never look */
function avoidFirewalls(state: BubbleState, ai: AiBubble): void {
	if (ai.personality === 'reckless' || !canEat(ai, { radius: FIREWALL_RADIUS })) return;
	for (const firewall of state.firewalls) {
		const gap = distance(ai.x, ai.y, firewall.x, firewall.y) - ai.radius;
		if (gap > FIREWALL_SIGHT) continue;
		const bearing = Math.atan2(firewall.y - ai.y, firewall.x - ai.x);
		const off = Math.atan2(Math.sin(ai.intentAngle - bearing), Math.cos(ai.intentAngle - bearing));
		if (Math.abs(off) < 1.2) ai.intentAngle = bearing + (off < 0 ? -1.4 : 1.4);
	}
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

		if (ai.golden) {
			ai.lifeMs = (ai.lifeMs ?? GOLDEN_LIFE_MS) - dtMs;
			if (ai.lifeMs <= 0) {
				state.ais = state.ais.filter((other) => other.id !== ai.id);
				continue;
			}
			ai.intentAngle = goldenHeading(state, ai);
			moveAi(ai, dt);
			fadeOffset(ai, dtMs);
			continue;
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
			avoidFirewalls(state, ai);
		}

		moveAi(ai, dt);
		fadeOffset(ai, dtMs);

		eatPellets(state, ai, false, events);
		const firewall = burstCell(state, ai, false);
		if (firewall) {
			events.push({
				type: 'burst',
				x: firewall.x,
				y: firewall.y,
				radius: ai.radius,
				byPlayer: false
			});
		}

		if (state.status === 'playing' && !isShielded(state, null)) {
			// The rival can swallow the player...
			if (canEat(ai, state.player) && inMouth(ai, state.player)) {
				state.status = 'over';
				events.push({ type: 'player-died', x: state.player.x, y: state.player.y });
				// Alone the run is over; with mates in the world it goes on without this player
				if (state.mates.length === 0) return;
			}
			// ...or the split-off half
			else if (state.shard && canEat(ai, state.shard) && inMouth(ai, state.shard)) {
				const shard = state.shard;
				state.shard = null;
				eatBubble(state, ai, shard, false, events);
			}
		}
		// ...or a mate's bubble: the mate hears it from the keeper and plays it out on their side
		for (const { mate, cell, index } of reachableMates(state)) {
			if (mate.shield || !canEat(ai, cell) || !inMouth(ai, cell)) continue;
			ai.radius = grow(ai.radius, cell.radius * cell.radius * EAT_GAIN);
			loseMateCell(mate, cell, index, events);
		}
		// ...and other rivals
		for (const other of [...state.ais]) {
			if (other.id === ai.id || other.golden || !canEat(ai, other) || !inMouth(ai, other)) {
				continue;
			}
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
	if (state.firewalls.length < FIREWALL_COUNT) spawnFirewall(state, random);
}

/** One fixed step; the state is changed in place and what happened is returned */
export function stepGame(
	state: BubbleState,
	input: BubbleInput,
	random: Random,
	dtMs = 1000 / 60
): BubbleEvent[] {
	if (state.status !== 'playing') return [];
	return stepWorld(state, input, random, dtMs);
}

/**
 * One fixed step of the whole world, as its keeper runs it: the player (while in), the mates'
 * bubbles, the rivals, the chips and the spawns. With mates in the world it runs on after the
 * player is out, so their game goes on.
 */
export function stepWorld(
	state: BubbleState,
	input: BubbleInput,
	random: Random,
	dtMs = 1000 / 60
): BubbleEvent[] {
	const events: BubbleEvent[] = [];
	state.timeMs += dtMs;
	tickCombo(state, dtMs);

	if (state.status === 'playing') stepPlayer(state, input, dtMs, events);
	stepMates(state, dtMs, events);
	stepSquadEating(state, events);
	stepAi(state, random, dtMs, events);
	stepChips(state, dtMs);
	refill(state, random);

	state.spawnTimerMs -= dtMs;
	if (state.spawnTimerMs <= 0) {
		state.spawnTimerMs = aiSpawnInterval(referenceRadius(state));
		if (state.ais.length < AI_MAX) events.push(spawnAi(state, random));
	}
	state.powerTimerMs -= dtMs;
	if (state.powerTimerMs <= 0) {
		state.powerTimerMs = POWER_SPAWN_MS;
		if (state.powers.length < POWER_MAX) spawnPower(state, random);
	}
	state.goldenTimerMs -= dtMs;
	if (state.goldenTimerMs <= 0) {
		state.goldenTimerMs = GOLDEN_EVERY_MS;
		if (!state.ais.some((ai) => ai.golden)) events.push(spawnGolden(state, random));
	}
	return events;
}

function tickCombo(state: BubbleState, dtMs: number): void {
	state.comboMs = Math.max(0, state.comboMs - dtMs);
	if (state.comboMs === 0) state.combo = 1;
}

/**
 * One fixed step on a device that mirrors a mate's world: only this player's own bubble really
 * moves (no lag on the steering); the rivals, mates and thrown chips glide on from the last
 * snapshot until the next one. Eating is the keeper's call, so nothing is scored here. Returns
 * the ids of chips the player's bubble now covers: they are hidden until the keeper confirms.
 */
export function stepMirror(
	state: BubbleState,
	input: BubbleInput,
	dtMs = 1000 / 60,
	events: BubbleEvent[] = []
): number[] {
	const dt = dtMs / 1000;
	state.timeMs += dtMs;
	tickCombo(state, dtMs);
	const covered: number[] = [];
	if (state.status === 'playing') {
		moveOwn(state, input, dtMs, events);
		for (const cell of playerCells(state)) {
			for (let at = state.pellets.length - 1; at >= 0; at--) {
				const pellet = state.pellets[at];
				if (pellet.vx !== 0 || pellet.vy !== 0) continue;
				const reach = cell.radius - (pellet.kind === 'ram' ? RAM_RADIUS : GPU_RADIUS) * 0.4;
				if (distance(cell.x, cell.y, pellet.x, pellet.y) > reach) continue;
				covered.push(pellet.id);
				state.pellets.splice(at, 1);
			}
		}
	}
	for (const ai of state.ais) {
		moveAi(ai, dt);
		fadeOffset(ai, dtMs);
	}
	glideMates(state, dtMs);
	stepChips(state, dtMs);
	return covered;
}

/**
 * This device now keeps the world (its keeper left): the mirrored rivals become real ones again,
 * with fresh looks at the field, and nothing waits on old corrections.
 */
export function takeOverWorld(state: BubbleState, random: Random): void {
	for (const ai of state.ais) {
		ai.ox = 0;
		ai.oy = 0;
		ai.thinkMs = RIVAL_BEHAVIOR[ai.personality].reaction * random();
		ai.wanderMs = 400 + random() * 900;
	}
	if (!Number.isFinite(state.spawnTimerMs) || state.spawnTimerMs <= 0) {
		state.spawnTimerMs = AI_SPAWN_MS;
	}
	for (const pellet of state.pellets) state.nextId = Math.max(state.nextId, pellet.id + 1);
	for (const thing of [...state.ais, ...state.powers, ...state.firewalls]) {
		state.nextId = Math.max(state.nextId, thing.id + 1);
	}
}
