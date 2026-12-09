/*
 * Heavy Crude Blend: the loading terminal at the Orinoco belt. Heavy crude is too thick to move,
 * so diluent is blended in; the customer wants the mix inside a quality band while the tank fills.
 * The player trims two pumps, the blend quality follows their flows, and the customer's patience
 * drains whenever the mix leaves the band. Pure and seeded: the target comes from the random source.
 */
import type { Random } from '../random';

/** API gravity of the two streams: heavy crude sinks, diluent floats */
export const HEAVY = 12;
export const LIGHT = 45;
/** The target band the customer accepts, in API degrees */
export const BAND_HALF = 2.5;
/** The blend sits between this and the target as the contract goes on */
export const TARGET_MIN = 18;
export const TARGET_MAX = 34;
/** Base flow of a tank, in tank shares per second, plus what the pumps add */
const BASE_FLOW = 0.05;
const PUMP_FLOW = 0.06;
/** Points per second inside the band, and for finishing a tank */
export const IN_BAND_PER_SECOND = 30;
export const TANK_BONUS = 150;
/** How fast the customer's patience drains out of the band, and recovers inside it */
export const PATIENCE_DRAIN = 0.08;
export const PATIENCE_RECOVER = 0.06;
export const START_PATIENCE = 1;
/** Tanks in one order: finishing them all completes the contract, so a clean run still ends */
export const TANK_QUOTA = 6;
/** Steps between new targets, tightening the band a little each time */
const TOLERANCE_PER_TANK = 0.15;
const MIN_BAND_HALF = 1.2;

export type PumpKind = 'crude' | 'diluent';

export interface BlendState {
	/** Pump openings, 0 to 1 */
	crude: number;
	diluent: number;
	/** API gravity of the mix right now */
	quality: number;
	target: number;
	bandHalf: number;
	/** How full the tank is, 0 to 1 */
	filled: number;
	/** Loaded tanks finished */
	tanks: number;
	/** 0 to 1: the customer's patience */
	patience: number;
	/** Whether the mix was inside the band at the last step */
	inBand: boolean;
	score: number;
	/** `won` when the order is complete, `over` when the customer walked away */
	status: 'playing' | 'won' | 'over';
}

/** The API gravity of a mix of the two streams; 0 when nothing flows */
export function blendQuality(crude: number, diluent: number): number {
	const total = crude + diluent;
	if (total <= 0) return 0;
	return (crude * HEAVY + diluent * LIGHT) / total;
}

/** How far the mix is outside the band, in API degrees; 0 when inside */
export function offSpec(state: BlendState): number {
	return Math.max(0, Math.abs(state.quality - state.target) - state.bandHalf);
}

/**
 * The next target: near the current mix, so a new contract is a turn of the pumps rather than a
 * hopeless jump, but always inside the range the customer buys.
 */
function newTarget(quality: number, random: Random): number {
	return Math.min(TARGET_MAX, Math.max(TARGET_MIN, quality + (random() - 0.5) * 10));
}

/**
 * Wins the customer back after they walked away: some patience returns and the pumps stay where
 * they were, so the mix can be brought back into the band.
 */
export function reviveBlend(state: BlendState): BlendState {
	if (state.status !== 'over') return state;
	return { ...state, status: 'playing', patience: 0.6 };
}

export function createBlend(random: Random): BlendState {
	const state: BlendState = {
		crude: 0.5,
		diluent: 0.5,
		quality: blendQuality(0.5, 0.5),
		target: 0,
		bandHalf: BAND_HALF,
		filled: 0,
		tanks: 0,
		patience: START_PATIENCE,
		inBand: false,
		score: 0,
		status: 'playing'
	};
	state.target = newTarget(state.quality, random);
	state.inBand = Math.abs(state.quality - state.target) <= state.bandHalf;
	return state;
}

/** Opens or closes a pump; the mix quality follows on the next step */
export function adjustPump(state: BlendState, pump: PumpKind, delta: number): BlendState {
	if (state.status !== 'playing') return state;
	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	return pump === 'crude'
		? { ...state, crude: clamp(state.crude + delta) }
		: { ...state, diluent: clamp(state.diluent + delta) };
}

export type BlendEvent =
	| { type: 'tank'; tanks: number; bonus: number }
	| { type: 'out-of-spec' }
	| { type: 'back-in-spec' }
	| { type: 'over'; won: boolean };

/** One fixed step: the blend settles, the tank fills and the customer's patience follows it */
export function stepBlend(state: BlendState, dtMs: number, random: Random): BlendEvent[] {
	const events: BlendEvent[] = [];
	if (state.status !== 'playing' || dtMs <= 0) return events;
	const dt = Math.min(dtMs, 50) / 1000;

	state.quality = blendQuality(state.crude, state.diluent);
	const inBand = Math.abs(state.quality - state.target) <= state.bandHalf;
	if (inBand !== state.inBand) {
		if (!inBand) events.push({ type: 'out-of-spec' });
		else events.push({ type: 'back-in-spec' });
	}
	state.inBand = inBand;

	if (inBand) {
		state.score += IN_BAND_PER_SECOND * dt;
		state.patience = Math.min(1, state.patience + PATIENCE_RECOVER * dt);
	} else {
		// Far off spec drains the customer faster than a near miss
		state.patience = Math.max(0, state.patience - PATIENCE_DRAIN * (1 + offSpec(state) * 0.4) * dt);
	}

	const flow = BASE_FLOW + state.crude * PUMP_FLOW + state.diluent * PUMP_FLOW;
	state.filled += flow * dt;
	if (state.filled >= 1) {
		state.tanks += 1;
		const bonus = inBand ? TANK_BONUS : Math.round(TANK_BONUS / 3);
		state.score += bonus;
		events.push({ type: 'tank', tanks: state.tanks, bonus });
		state.filled = 0;
		state.target = newTarget(state.quality, random);
		state.bandHalf = Math.max(MIN_BAND_HALF, state.bandHalf - TOLERANCE_PER_TANK);
	}

	if (state.tanks >= TANK_QUOTA) {
		state.status = 'won';
		events.push({ type: 'over', won: true });
		return events;
	}

	if (state.patience <= 0) {
		state.patience = 0;
		state.status = 'over';
		events.push({ type: 'over', won: false });
	}
	return events;
}
