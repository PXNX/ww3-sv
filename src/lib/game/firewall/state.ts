/*
 * Great Firewall: the quarterly GPU run. Novideo crates have to reach Shanghai before the export
 * deadline. Every round the censors sweep one or more of the four tunnels: pick a clear one and the
 * crates pass, pick a swept one and they are confiscated. Waiting cools suspicion but burns the
 * order's deadline, and two proxy chains slip a crate through without leaving a trace. Jensen
 * Huang is waiting on the other side; Xi is watching the gates.
 */
import { pickWeighted, shuffle, type Random } from '#lib/game/random.js';

export const LANES = 4;
/** Higher tiers pay better but leave more heat on the sensors */
export const LANE_TIERS = [1, 2, 3, 4] as const;
export const QUOTA = 10;
export const MAX_SUSPICION = 100;
export const MAX_TURNS = 16;
export const ORDER_TTL = 3;
export const PROXY_CHAINS = 2;
export const COOL_PER_TURN = 6;
export const WAIT_COOL = 16;
export const SEIZED_SUSPICION = 26;
export const EXPIRED_SUSPICION = 12;

export const FIREWALL_MODES = ['gfw', 'silicon'] as const;
export type FirewallMode = (typeof FIREWALL_MODES)[number];

export type CrateKind = 'a100' | 'h100' | 'blackwell' | 'gaming' | 'temu' | 'tiktok' | 'winnie';

export interface Crate {
	kind: CrateKind;
	/** Number of GPUs in the crate */
	size: number;
	points: number;
	heat: number;
	/** Rounds left before the order is cancelled */
	ttl: number;
}

export type Outcome = 'delivered' | 'seized' | 'expired' | 'wait' | 'proxy';

export interface FirewallState {
	mode: FirewallMode;
	turn: number;
	delivered: number;
	suspicion: number;
	score: number;
	status: 'playing' | 'won' | 'lost';
	crate: Crate | null;
	/** Tunnel indices the censors sweep this round */
	swept: number[];
	proxies: number;
	last: { lane: number; outcome: Outcome; points: number; heat: number } | null;
}

interface CrateSpec {
	kind: CrateKind;
	size: number;
	points: number;
	heat: number;
}

/** Blackwell is the big prize: few crates, lots of heat. Temu is cheap bait, TikTok is contraband data, Winnie is dangerously banned. */
const GFW_CRATES: readonly { item: CrateSpec; weight: number }[] = [
	{ item: { kind: 'a100', size: 1, points: 12, heat: 5 }, weight: 4 },
	{ item: { kind: 'gaming', size: 1, points: 10, heat: 3 }, weight: 3 },
	{ item: { kind: 'h100', size: 2, points: 22, heat: 9 }, weight: 4 },
	{ item: { kind: 'blackwell', size: 3, points: 38, heat: 14 }, weight: 2 },
	{ item: { kind: 'temu', size: 2, points: 8, heat: 2 }, weight: 3 },
	{ item: { kind: 'tiktok', size: 1, points: 16, heat: 7 }, weight: 3 },
	{ item: { kind: 'winnie', size: 1, points: 30, heat: 18 }, weight: 1 }
];

/** Silicon Run: pure Nvidia chip smuggling, no China-meme contraband. */
const SILICON_CRATES: readonly { item: CrateSpec; weight: number }[] = [
	{ item: { kind: 'a100', size: 1, points: 12, heat: 5 }, weight: 4 },
	{ item: { kind: 'gaming', size: 1, points: 10, heat: 3 }, weight: 3 },
	{ item: { kind: 'h100', size: 2, points: 22, heat: 9 }, weight: 4 },
	{ item: { kind: 'blackwell', size: 3, points: 38, heat: 14 }, weight: 2 }
];

const CRATES_BY_MODE: Record<FirewallMode, readonly { item: CrateSpec; weight: number }[]> = {
	gfw: GFW_CRATES,
	silicon: SILICON_CRATES
};

const clamp = (value: number) => Math.min(MAX_SUSPICION, Math.max(0, value));

function nextCrate(random: Random, mode: FirewallMode): Crate {
	const spec = pickWeighted(random, CRATES_BY_MODE[mode]);
	return { ...spec, ttl: ORDER_TTL };
}

/** The net tightens as the quarter runs out: one gate, then two, then three */
function sweepCount(turn: number): number {
	if (turn < 4) return 1;
	if (turn < 9) return 2;
	return 3;
}

function nextSwept(turn: number, random: Random, bonus = 0): number[] {
	const count = Math.min(LANES - 1, sweepCount(turn) + bonus);
	return shuffle(
		random,
		LANE_TIERS.map((_, index) => index)
	).slice(0, count);
}

/**
 * Gets a busted run going again: suspicion back to a manageable level, a few turns put back on
 * the clock, and a fresh order to move. A run that already met the quota is not revived.
 */
export function reviveFirewall(state: FirewallState, random: Random): FirewallState {
	if (state.status !== 'lost') return state;
	const turn = Math.max(0, state.turn - 4);
	const crate = nextCrate(random, state.mode);
	return {
		...state,
		status: 'playing',
		suspicion: 45,
		turn,
		crate,
		swept: nextSwept(turn, random, crate.kind === 'winnie' ? 1 : 0),
		last: null
	};
}

export function createFirewall(random: Random, mode: FirewallMode = 'gfw'): FirewallState {
	const crate = nextCrate(random, mode);
	return {
		mode,
		turn: 0,
		delivered: 0,
		suspicion: 0,
		score: 0,
		status: 'playing',
		crate,
		swept: nextSwept(0, random, crate.kind === 'winnie' ? 1 : 0),
		proxies: PROXY_CHAINS,
		last: null
	};
}

/** Heat and payout of a tier: the risky lanes pay for themselves when the sensors are quiet */
export function laneHeat(tier: number, heat: number): number {
	return Math.round(heat * (0.6 + tier * 0.25));
}

export function lanePoints(tier: number, points: number): number {
	return points + (tier - 1) * 4;
}

/** TikTok servers distract the censors: a delivery leaves this much less heat */
export const TIKTOK_COOL = 6;

/** The heat a clear delivery of this crate through a tier really leaves, contraband included */
export function deliveryHeat(tier: number, crate: Pick<Crate, 'kind' | 'heat'>): number {
	const heat = laneHeat(tier, crate.heat);
	return crate.kind === 'tiktok' ? Math.max(-10, heat - TIKTOK_COOL) : heat;
}

interface Advance {
	heat: number;
	points: number;
	delivered: number;
	last: NonNullable<FirewallState['last']>;
	random: Random;
	/** Carry the same order over when the player waits */
	crate?: Crate;
}

/** Applies one round, then brings in the next order and sweep if the run is still alive */
function advance(state: FirewallState, change: Advance): FirewallState {
	const raw = clamp(state.suspicion + change.heat);
	const turn = state.turn + 1;
	const delivered = state.delivered + change.delivered;
	const status: FirewallState['status'] =
		raw >= MAX_SUSPICION
			? 'lost'
			: delivered >= QUOTA
				? 'won'
				: turn >= MAX_TURNS
					? 'lost'
					: 'playing';
	// A clean finish keeps the heat the player ended on: the quieter the run, the bigger the bonus
	const stealth = status === 'won' ? Math.round((MAX_SUSPICION - raw) * 2) : 0;
	const crate =
		status === 'playing' ? (change.crate ?? nextCrate(change.random, state.mode)) : null;
	const winnieBonus = crate?.kind === 'winnie' ? 1 : 0;
	return {
		...state,
		turn,
		delivered,
		suspicion: status === 'playing' ? Math.max(0, raw - COOL_PER_TURN) : raw,
		score: state.score + change.points + stealth,
		status,
		crate,
		swept: status === 'playing' ? nextSwept(turn, change.random, winnieBonus) : [],
		last: change.last
	};
}

/** Sends the current crate through a tunnel. A swept tunnel seizes it and spikes suspicion */
export function send(state: FirewallState, lane: number, random: Random): FirewallState {
	if (
		state.status !== 'playing' ||
		!state.crate ||
		!Number.isInteger(lane) ||
		lane < 0 ||
		lane >= LANES
	)
		return state;
	const crate = state.crate;
	if (state.swept.includes(lane)) {
		const heat = SEIZED_SUSPICION + crate.heat;
		return advance(state, {
			heat,
			points: 0,
			delivered: 0,
			last: { lane, outcome: 'seized', points: 0, heat },
			random
		});
	}
	const tier = LANE_TIERS[lane]!;
	const points = lanePoints(tier, crate.points);
	const heat = deliveryHeat(tier, crate);
	let base = state;
	// Special contraband: TikTok distracts censors (see deliveryHeat), Temu slips in an extra proxy.
	if (crate.kind === 'temu') base = { ...state, proxies: Math.min(3, state.proxies + 1) };
	return advance(base, {
		heat,
		points,
		delivered: 1,
		last: { lane, outcome: 'delivered', points, heat },
		random
	});
}

/** Cools the sensors for a round. The order ages; at zero it is cancelled and the heat still rises */
export function wait(state: FirewallState, random: Random): FirewallState {
	if (state.status !== 'playing' || !state.crate) return state;
	const crate = state.crate;
	const ttl = crate.ttl - 1;
	if (ttl <= 0) {
		return advance(state, {
			heat: EXPIRED_SUSPICION,
			points: 0,
			delivered: 0,
			last: { lane: -1, outcome: 'expired', points: 0, heat: EXPIRED_SUSPICION },
			random
		});
	}
	// `advance` already cools one turn; waiting cools the rest
	const cooled = {
		...state,
		suspicion: Math.max(0, state.suspicion - (WAIT_COOL - COOL_PER_TURN))
	};
	return advance(cooled, {
		heat: 0,
		points: 0,
		delivered: 0,
		crate: { ...crate, ttl },
		last: { lane: -1, outcome: 'wait', points: 0, heat: 0 },
		random
	});
}

/** Burns a proxy chain to deliver the crate through the quietest clear tunnel, with half pay */
export function proxy(state: FirewallState, random: Random): FirewallState {
	if (state.status !== 'playing' || !state.crate || state.proxies <= 0) return state;
	const lane =
		LANE_TIERS.map((tier, index) => ({ tier, index }))
			.filter((entry) => !state.swept.includes(entry.index))
			.sort((a, b) => a.tier - b.tier)[0]?.index ?? 0;
	const points = Math.round(state.crate.points / 2);
	return advance(
		{ ...state, proxies: state.proxies - 1 },
		{
			heat: 0,
			points,
			delivered: 1,
			last: { lane, outcome: 'proxy', points, heat: 0 },
			random
		}
	);
}
