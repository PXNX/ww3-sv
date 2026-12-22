/*
 * Pop the Bubble between squad mates: the payloads of the shared world (see coop/session) and
 * their validation. The match info is the seed that builds the starting board; each player sends
 * their own bubble; the keeper sends the world (rivals and chips) as compact number arrays; and
 * actions carry what the keeper saw happen to a mate's bubble, or a chip a mate threw. Everything
 * a mate sends is checked here before the store or the renderer touches it.
 */
import type { CoopCodec } from '#lib/game/coop/session.svelte.js';
import {
	AI_SPAWN_MS,
	FIREWALL_COUNT,
	GPU_AREA as GPU_AREA_DEFAULT,
	MAX_RADIUS,
	POWER_KINDS,
	POWER_MAX,
	RAM_AREA as RAM_AREA_DEFAULT,
	RIVAL_PERSONALITIES,
	WORLD_SIZE,
	type PowerKind
} from './config';
import {
	glideFrom,
	playerPace,
	type AiBubble,
	type BubbleState,
	type Pellet,
	type PelletKind
} from './step';

/** The relay payload kind of this game */
export const POPTHEBUBBLE_COOP = 'popthebubble';

/** What a match is: the seed of its starting board */
export interface BubbleInfo {
	seed: number;
}

/** One player's own bubble */
export interface BubbleMe {
	/** Cells as x, y, radius triples: the main bubble first; empty while the player is out */
	c: number[];
	/** Steering, length 0 to 1 */
	d: [number, number];
	/** Running power-ups as a sum of RUNNING bits; left out when there are none */
	b?: number;
}

/** The world, from its keeper */
export interface BubbleSnap {
	/** World clock, ms */
	t: number;
	/** The next free entity id */
	n: number;
	/** Countdown to the next rival */
	sp: number;
	/** Rivals: id, x, y, radius x10, personality index, heading x100 */
	a: number[];
	/** Resting chips: id, x, y, and 0 for RAM, 1 for GPU, or the area of a thrown chip */
	p: number[];
	/** Flying chips: id, x, y, vx, vy, area */
	f: number[];
	/** Id of the golden rival, while there is one */
	g?: number;
	/** Power-ups: id, x, y, kind index */
	u?: number[];
	/** Firewalls: id, x, y */
	w?: number[];
}

export type BubbleAct =
	/** Your bubble (cell 0 main, 1 the half) ate a chip in the keeper's world */
	| { t: 'eat'; c: number; k: PelletKind; a: number; x: number; y: number }
	/** Your bubble swallowed a rival of this radius */
	| { t: 'kill'; c: number; r: number; x: number; y: number; g?: 1 }
	/** You took a power-up */
	| { t: 'power'; k: PowerKind; x: number; y: number }
	/** Your bubble burst on a firewall; cell -1 means the shield held */
	| { t: 'burst'; c: number; x: number; y: number }
	/** A rival swallowed your bubble; cell 0 means you are out */
	| { t: 'lost'; c: number; x: number; y: number }
	/** A chip this player threw, for the keeper's world */
	| { t: 'feed'; x: number; y: number; vx: number; vy: number; a: number };

const AI_STRIDE = 6;
const PELLET_STRIDE = 4;
const FLYING_STRIDE = 6;
const POWER_STRIDE = 4;
const FIREWALL_STRIDE = 3;
/** What `b` of a player's frame adds up */
export const RUNNING = { shield: 1, magnet: 2, fast: 4 } as const;
const RUNNING_ALL = RUNNING.shield | RUNNING.magnet | RUNNING.fast;
/** More than the board ever holds; a longer list is refused rather than trusted */
export const SNAP_MAX_AIS = 32;
export const SNAP_MAX_PELLETS = 420;
export const SNAP_MAX_FLYING = 60;
/** A thrown chip never flies faster than this */
const MAX_CHIP_SPEED = 800;
/** No bubble is bigger than the largest one */
const MAX_AREA = MAX_RADIUS * MAX_RADIUS;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isInt = (value: unknown): value is number => isNum(value) && Number.isInteger(value);

/** A coordinate on the board, with some slack for rounding */
const isCoord = (value: unknown): value is number =>
	isNum(value) && value >= -50 && value <= WORLD_SIZE + 50;

const isCell = (value: unknown): value is number => value === 0 || value === 1;

const isArea = (value: unknown): value is number => isNum(value) && value > 0 && value <= MAX_AREA;

const isRadius = (value: unknown): value is number =>
	isNum(value) && value > 0 && value <= MAX_RADIUS;

const round1 = (value: number) => Math.round(value * 10) / 10;

/** A flat number array of whole groups of `stride`, at most `max` groups */
function numbers(value: unknown, stride: number, max: number): number[] | null {
	if (!Array.isArray(value) || value.length % stride !== 0 || value.length > stride * max) {
		return null;
	}
	return value.every(isNum) ? (value as number[]) : null;
}

// -- Parsing -----------------------------------------------------------------------------------

export function parseInfo(value: unknown): BubbleInfo | null {
	if (!isRecord(value) || !isInt(value.seed) || value.seed < 0 || value.seed > 0xffffffff) {
		return null;
	}
	return { seed: value.seed };
}

export function parseMe(value: unknown): BubbleMe | null {
	if (!isRecord(value)) return null;
	const cells = numbers(value.c, 3, 2);
	if (!cells || !Array.isArray(value.d) || value.d.length !== 2) return null;
	const [dx, dy] = value.d;
	if (!isNum(dx) || !isNum(dy) || Math.hypot(dx, dy) > 1.01) return null;
	for (let at = 0; at < cells.length; at += 3) {
		if (!isCoord(cells[at]) || !isCoord(cells[at + 1]) || !isRadius(cells[at + 2])) return null;
	}
	const { b } = value;
	if (b === undefined) return { c: cells, d: [dx, dy] };
	if (!isInt(b) || b < 0 || b > RUNNING_ALL) return null;
	return { c: cells, d: [dx, dy], b };
}

export function parseSnap(value: unknown): BubbleSnap | null {
	if (!isRecord(value)) return null;
	const { t, n, sp } = value;
	if (!isNum(t) || t < 0 || !isInt(n) || n < 1 || !isNum(sp) || sp < 0 || sp > AI_SPAWN_MS * 4) {
		return null;
	}
	const ais = numbers(value.a, AI_STRIDE, SNAP_MAX_AIS);
	const pellets = numbers(value.p, PELLET_STRIDE, SNAP_MAX_PELLETS);
	const flying = numbers(value.f, FLYING_STRIDE, SNAP_MAX_FLYING);
	if (!ais || !pellets || !flying) return null;
	for (let at = 0; at < ais.length; at += AI_STRIDE) {
		const [id, x, y, radius, personality, heading] = ais.slice(at, at + AI_STRIDE);
		if (!isInt(id) || id < 1 || !isCoord(x) || !isCoord(y)) return null;
		if (!isRadius(radius / 10) || !isInt(personality)) return null;
		if (personality < 0 || personality >= RIVAL_PERSONALITIES.length) return null;
		if (Math.abs(heading) > 700) return null;
	}
	for (let at = 0; at < pellets.length; at += PELLET_STRIDE) {
		const [id, x, y, kind] = pellets.slice(at, at + PELLET_STRIDE);
		if (!isInt(id) || id < 1 || !isCoord(x) || !isCoord(y)) return null;
		if (kind !== 0 && kind !== 1 && !(kind >= 2 && isArea(kind))) return null;
	}
	for (let at = 0; at < flying.length; at += FLYING_STRIDE) {
		const [id, x, y, vx, vy, area] = flying.slice(at, at + FLYING_STRIDE);
		if (!isInt(id) || id < 1 || !isCoord(x) || !isCoord(y) || !isArea(area)) return null;
		if (Math.hypot(vx, vy) > MAX_CHIP_SPEED) return null;
	}
	const { g } = value;
	if (g !== undefined && !isInt(g)) return null;
	// Left out by a mate on an older version: the board simply has none
	const powers = numbers(value.u ?? [], POWER_STRIDE, POWER_MAX * 2);
	const firewalls = numbers(value.w ?? [], FIREWALL_STRIDE, FIREWALL_COUNT * 2);
	if (!powers || !firewalls) return null;
	for (let at = 0; at < powers.length; at += POWER_STRIDE) {
		const [id, x, y, kind] = powers.slice(at, at + POWER_STRIDE);
		if (!isInt(id) || id < 1 || !isCoord(x) || !isCoord(y)) return null;
		if (!isInt(kind) || !POWER_KINDS[kind]) return null;
	}
	for (let at = 0; at < firewalls.length; at += FIREWALL_STRIDE) {
		const [id, x, y] = firewalls.slice(at, at + FIREWALL_STRIDE);
		if (!isInt(id) || id < 1 || !isCoord(x) || !isCoord(y)) return null;
	}
	return {
		t,
		n,
		sp,
		a: ais,
		p: pellets,
		f: flying,
		...(g === undefined ? {} : { g }),
		u: powers,
		w: firewalls
	};
}

export function parseAct(value: unknown): BubbleAct | null {
	if (!isRecord(value)) return null;
	switch (value.t) {
		case 'eat': {
			const { c, k, a, x, y } = value;
			if (!isCell(c) || (k !== 'ram' && k !== 'gpu') || !isArea(a)) return null;
			if (!isCoord(x) || !isCoord(y)) return null;
			return { t: 'eat', c, k, a, x, y };
		}
		case 'kill': {
			const { c, r, x, y } = value;
			if (!isCell(c) || !isRadius(r) || !isCoord(x) || !isCoord(y)) return null;
			return value.g === 1 ? { t: 'kill', c, r, x, y, g: 1 } : { t: 'kill', c, r, x, y };
		}
		case 'power': {
			const { x, y } = value;
			const k = POWER_KINDS.find((kind) => kind === value.k);
			if (!k || !isCoord(x) || !isCoord(y)) return null;
			return { t: 'power', k, x, y };
		}
		case 'burst': {
			const { c, x, y } = value;
			if ((c !== -1 && !isCell(c)) || !isCoord(x) || !isCoord(y)) return null;
			return { t: 'burst', c, x, y };
		}
		case 'lost': {
			const { c, x, y } = value;
			if (!isCell(c) || !isCoord(x) || !isCoord(y)) return null;
			return { t: 'lost', c, x, y };
		}
		case 'feed': {
			const { x, y, vx, vy, a } = value;
			if (!isCoord(x) || !isCoord(y) || !isNum(vx) || !isNum(vy) || !isArea(a)) return null;
			if (Math.hypot(vx, vy) > MAX_CHIP_SPEED) return null;
			return { t: 'feed', x, y, vx, vy, a };
		}
	}
	return null;
}

export const BUBBLE_CODEC: CoopCodec<BubbleInfo, BubbleMe, BubbleSnap, BubbleAct> = {
	game: POPTHEBUBBLE_COOP,
	parseInfo,
	parseMe,
	parseSnap,
	parseAct
};

// -- Building ----------------------------------------------------------------------------------

/** This player's own bubble as sent to the others */
export function encodeMe(state: BubbleState, dirX: number, dirY: number): BubbleMe {
	const c: number[] = [];
	if (state.status === 'playing') {
		for (const cell of state.shard ? [state.player, state.shard] : [state.player]) {
			c.push(Math.round(cell.x), Math.round(cell.y), round1(cell.radius));
		}
	}
	const length = Math.hypot(dirX, dirY);
	const scale = length > 1 ? 1 / length : 1;
	const { shield, magnet } = state.boosts;
	const running =
		(shield > 0 ? RUNNING.shield : 0) |
		(magnet > 0 ? RUNNING.magnet : 0) |
		(playerPace(state) > 1 ? RUNNING.fast : 0);
	return {
		c,
		d: [Math.round(dirX * scale * 100) / 100, Math.round(dirY * scale * 100) / 100],
		...(running ? { b: running } : {})
	};
}

/**
 * The world as the keeper sends it: whole units, capped lists. A few kilobytes for a full board
 * (about 175 chips and a dozen rivals), well under the relay's frame limit.
 */
export function encodeSnap(state: BubbleState): BubbleSnap {
	const a: number[] = [];
	for (const ai of state.ais.slice(0, SNAP_MAX_AIS)) {
		a.push(
			ai.id,
			Math.round(ai.x),
			Math.round(ai.y),
			Math.round(ai.radius * 10),
			Math.max(0, RIVAL_PERSONALITIES.indexOf(ai.personality)),
			Math.round(ai.intentAngle * 100)
		);
	}
	const p: number[] = [];
	const f: number[] = [];
	for (const pellet of state.pellets) {
		if (pellet.vx !== 0 || pellet.vy !== 0) {
			if (f.length >= SNAP_MAX_FLYING * FLYING_STRIDE) continue;
			f.push(
				pellet.id,
				Math.round(pellet.x),
				Math.round(pellet.y),
				Math.round(pellet.vx),
				Math.round(pellet.vy),
				round1(pellet.area)
			);
			continue;
		}
		if (p.length >= SNAP_MAX_PELLETS * PELLET_STRIDE) continue;
		p.push(pellet.id, Math.round(pellet.x), Math.round(pellet.y), pelletCode(pellet));
	}
	const golden = state.ais.find((ai) => ai.golden);
	return {
		t: Math.round(state.timeMs),
		n: state.nextId,
		sp: Math.max(0, Math.min(AI_SPAWN_MS * 4, Math.round(state.spawnTimerMs))),
		a,
		p,
		f,
		...(golden ? { g: golden.id } : {}),
		u: state.powers.flatMap((power) => [
			power.id,
			Math.round(power.x),
			Math.round(power.y),
			POWER_KINDS.indexOf(power.kind)
		]),
		w: state.firewalls.flatMap((wall) => [wall.id, Math.round(wall.x), Math.round(wall.y)])
	};
}

/** Board chips pay their kind's area; anything else is a thrown chip and carries its own */
function pelletCode(pellet: Pellet): number {
	if (pellet.kind === 'ram' && pellet.area === RAM_AREA_DEFAULT) return 0;
	if (pellet.kind === 'gpu' && pellet.area === GPU_AREA_DEFAULT) return 1;
	return Math.max(2, round1(pellet.area));
}

/**
 * Mirrors the keeper's world into this player's state. Rivals that were already here keep being
 * drawn where they were and glide to the new spot; chips `hidden` names (covered by this player's
 * bubble, waiting for the keeper's word) stay away. The player's own bubble, score and the mates
 * are left alone. Returns the rivals that vanished, so the store can pop them.
 */
export function applySnap(
	state: BubbleState,
	snap: BubbleSnap,
	hidden: (id: number) => boolean = () => false
): AiBubble[] {
	state.timeMs = snap.t;
	state.nextId = snap.n;
	state.spawnTimerMs = snap.sp;

	const before = new Map(state.ais.map((ai) => [ai.id, ai]));
	const ais: AiBubble[] = [];
	for (let at = 0; at < snap.a.length; at += AI_STRIDE) {
		const [id, x, y, radius, personality, heading] = snap.a.slice(at, at + AI_STRIDE);
		const old = before.get(id);
		const intentAngle = heading / 100;
		const ai: AiBubble = old ?? {
			id,
			x,
			y,
			radius: radius / 10,
			wanderAngle: intentAngle,
			wanderMs: 800,
			personality: RIVAL_PERSONALITIES[personality],
			intentAngle,
			thinkMs: 0
		};
		if (old) {
			const drawnX = old.x + (old.ox ?? 0);
			const drawnY = old.y + (old.oy ?? 0);
			ai.x = x;
			ai.y = y;
			glideFrom(ai, drawnX, drawnY);
			before.delete(id);
		}
		ai.radius = radius / 10;
		ai.personality = RIVAL_PERSONALITIES[personality];
		ai.intentAngle = intentAngle;
		ai.golden = id === snap.g;
		ais.push(ai);
	}
	state.ais = ais;

	const pellets: Pellet[] = [];
	for (let at = 0; at < snap.p.length; at += PELLET_STRIDE) {
		const [id, x, y, code] = snap.p.slice(at, at + PELLET_STRIDE);
		if (hidden(id)) continue;
		const kind: PelletKind = code === 0 ? 'ram' : 'gpu';
		const area = code === 0 ? RAM_AREA_DEFAULT : code === 1 ? GPU_AREA_DEFAULT : code;
		pellets.push({ id, kind, x, y, vx: 0, vy: 0, area });
	}
	for (let at = 0; at < snap.f.length; at += FLYING_STRIDE) {
		const [id, x, y, vx, vy, area] = snap.f.slice(at, at + FLYING_STRIDE);
		if (hidden(id)) continue;
		pellets.push({ id, kind: 'gpu', x, y, vx, vy, area });
	}
	state.pellets = pellets;

	const { u = [], w = [] } = snap;
	state.powers = [];
	for (let at = 0; at < u.length; at += POWER_STRIDE) {
		state.powers.push({ id: u[at], x: u[at + 1], y: u[at + 2], kind: POWER_KINDS[u[at + 3]] });
	}
	state.firewalls = [];
	for (let at = 0; at < w.length; at += FIREWALL_STRIDE) {
		state.firewalls.push({ id: w[at], x: w[at + 1], y: w[at + 2] });
	}
	return [...before.values()];
}
