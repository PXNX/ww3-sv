/*
 * Dragon Container Stack: the gantry crane at the Port of Shanghai swings a container over the
 * stack. The trolley runs back and forth and the container hangs from a cable, so it lags behind
 * and overshoots like a real pendulum. Tap to release: only the part that overlaps the layer
 * below stays, and a drop that lands almost exactly on it is perfect and loses nothing.
 *
 * Everything here is pure and seeded. The trolley is a sine, and the cable is a damped driven
 * pendulum integrated in small fixed sub-steps, so the swing is stable at any frame rate.
 */
import type { Random } from '../random';

export const FIELD_WIDTH = 100;
/** Width of the first container, and the widest a layer can grow back to */
export const START_WIDTH = 42;
/** A drop overlapping the layer below by less than this misses completely */
export const MIN_OVERLAP = 0.5;
/** Containers needed to finish a port shift */
export const TARGET = 10;
/** Misses a shift allows before the harbour master shuts the crane down */
export const START_TRIES = 3;
/** Cable length in field units */
export const CABLE = 26;
/** Gravity pulling on the hanging container, in field units per second squared */
export const GRAVITY = 320;
/** Air drag on the swing */
const DAMPING = 0.9;
/** Half the trolley's travel */
export const TROLLEY_TRAVEL = 30;
/** Perfect drops in a row before a narrowed layer grows back */
export const REGROW_AFTER = 3;
export const REGROW_BY = 1.4;
/** The physics never takes steps longer than this, so a background tab cannot explode the swing */
const MAX_STEP_MS = 50;
const SUB_STEP = 1 / 240;

export interface Layer {
	left: number;
	width: number;
}

export type DropKind = 'perfect' | 'trim' | 'miss';

export interface CraneState {
	/** layers[0] is the keel container; the rest were dropped */
	layers: Layer[];
	/** Position on the trolley's back-and-forth cycle */
	phase: number;
	trolleySpeed: number;
	/** Multipliers from a daily twist, kept so the level ramp stays on top of them */
	speedScale: number;
	toleranceScale: number;
	/** Cable angle from vertical, radians; positive swings right */
	angle: number;
	angularVelocity: number;
	tolerance: number;
	tries: number;
	perfects: number;
	streak: number;
	status: 'playing' | 'won' | 'lost';
}

const right = (layer: Layer) => layer.left + layer.width;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Where the trolley is right now */
export function trolleyX(state: CraneState): number {
	return FIELD_WIDTH / 2 + TROLLEY_TRAVEL * Math.sin(state.phase);
}

/** Left edge of the hanging container right now; the cable swings it off the trolley */
export function containerX(state: CraneState): number {
	const width = topLayer(state).width;
	return clamp(trolleyX(state) + CABLE * Math.sin(state.angle) - width / 2, 0, FIELD_WIDTH - width);
}

export function topLayer(state: CraneState): Layer {
	return state.layers[state.layers.length - 1];
}

/** Containers dropped by the player so far (the keel does not count) */
export function stackedLayers(state: CraneState): number {
	return state.layers.length - 1;
}

export interface CraneScales {
	/** Multiplies the trolley speed */
	speed?: number;
	/** Multiplies the perfect window */
	tolerance?: number;
	/** Starting tries; at least one */
	tries?: number;
}

export function createCrane(random: Random, scales: CraneScales = {}): CraneState {
	const base: Layer = { left: (FIELD_WIDTH - START_WIDTH) / 2, width: START_WIDTH };
	const speedScale = Math.max(0.2, scales.speed ?? 1);
	const toleranceScale = Math.max(0.2, scales.tolerance ?? 1);
	return {
		layers: [base],
		// A random start on the cycle, so two shifts never swing the same way
		phase: random() * Math.PI * 2,
		trolleySpeed: 1.15 * speedScale,
		speedScale,
		toleranceScale,
		angle: 0,
		angularVelocity: 0,
		tolerance: 1.6 * toleranceScale,
		tries: Math.max(1, Math.round(scales.tries ?? START_TRIES)),
		perfects: 0,
		streak: 0,
		status: 'playing'
	};
}

/** One physics step: the trolley follows its sine and drags the pendulum along */
export function stepCrane(state: CraneState, dtMs: number): CraneState {
	if (state.status !== 'playing' || dtMs <= 0) return state;
	let { phase, angle, angularVelocity } = state;
	let remaining = Math.min(dtMs, MAX_STEP_MS) / 1000;
	while (remaining > 0) {
		const dt = Math.min(SUB_STEP, remaining);
		phase += state.trolleySpeed * dt;
		// Acceleration of the trolley at this point of its cycle, which pushes the cable
		const accel = -TROLLEY_TRAVEL * state.trolleySpeed * state.trolleySpeed * Math.sin(phase);
		const angularAccel =
			-(GRAVITY / CABLE) * Math.sin(angle) -
			DAMPING * angularVelocity -
			(accel / CABLE) * Math.cos(angle);
		angularVelocity += angularAccel * dt;
		angle += angularVelocity * dt;
		remaining -= dt;
	}
	return { ...state, phase, angle, angularVelocity };
}

export interface TrimResult {
	kind: DropKind;
	/** The layer that stays on the stack; null on a miss */
	layer: Layer | null;
	/** The overhanging piece that falls off; null on a perfect drop */
	cut: Layer | null;
}

/** Drops a container onto the one below: keeps the overlap, cuts the rest off */
export function trimLayer(top: Layer, dropped: Layer, tolerance: number): TrimResult {
	const left = Math.max(top.left, dropped.left);
	const edge = Math.min(right(top), right(dropped));
	const overlap = edge - left;
	if (overlap < MIN_OVERLAP) return { kind: 'miss', layer: null, cut: { ...dropped } };
	if (
		Math.abs(dropped.left - top.left) <= tolerance &&
		Math.abs(right(dropped) - right(top)) <= tolerance
	) {
		return { kind: 'perfect', layer: { ...top }, cut: null };
	}
	const overhangLeft = left - dropped.left;
	const overhangRight = right(dropped) - edge;
	const cut: Layer =
		overhangLeft >= overhangRight
			? { left: dropped.left, width: overhangLeft }
			: { left: edge, width: overhangRight };
	return { kind: 'trim', layer: { left, width: overlap }, cut };
}

/** Points for a drop; a perfect streak is worth more and more */
export function dropPoints(kind: DropKind, streak: number): number {
	if (kind === 'miss') return 0;
	if (kind === 'trim') return 10;
	return 25 + 5 * Math.min(streak, 8);
}

export interface ReleaseResult {
	state: CraneState;
	kind: DropKind;
	cut: Layer | null;
	points: number;
	/** Left edge where the container was let go, for the falling animation */
	x: number;
}

/** The layer that settles after a drop, including the perfect-streak regrow */
function settledLayer(layer: Layer, perfect: boolean, streak: number): Layer {
	if (!perfect || streak < REGROW_AFTER || layer.width >= START_WIDTH) return layer;
	const width = Math.min(START_WIDTH, layer.width + REGROW_BY);
	const left = clamp(layer.left - (width - layer.width) / 2, 0, FIELD_WIDTH - width);
	return { left, width };
}

/** Lets the hanging container go. Does nothing unless the crane is running. */
export function releaseContainer(state: CraneState): ReleaseResult {
	if (state.status !== 'playing') {
		return { state, kind: 'miss', cut: null, points: 0, x: 0 };
	}
	const width = topLayer(state).width;
	const x = containerX(state);
	const result = trimLayer(topLayer(state), { left: x, width }, state.tolerance);
	if (result.layer === null) {
		const tries = state.tries - 1;
		return {
			// A miss breaks the perfect streak just like a trim does
			state: { ...state, tries, streak: 0, status: tries <= 0 ? 'lost' : 'playing' },
			kind: 'miss',
			cut: result.cut,
			points: 0,
			x
		};
	}
	const perfect = result.kind === 'perfect';
	const streak = perfect ? state.streak + 1 : 0;
	const layer = settledLayer(result.layer, perfect, streak);
	const layers = [...state.layers, layer];
	const won = layers.length - 1 >= TARGET;
	const stacked = layers.length - 1;
	return {
		state: {
			...state,
			layers,
			streak,
			perfects: state.perfects + (perfect ? 1 : 0),
			// Every third container makes the crane faster and the perfect window tighter
			trolleySpeed: Math.min(
				2.2 * state.speedScale,
				(1.15 + 0.1 * Math.floor(stacked / 3)) * state.speedScale
			),
			tolerance: Math.max(
				0.8 * state.toleranceScale,
				(1.6 - 0.08 * Math.floor(stacked / 3)) * state.toleranceScale
			),
			status: won ? 'won' : 'playing'
		},
		kind: result.kind,
		cut: result.cut,
		points: dropPoints(result.kind, streak) + (won ? 100 : 0),
		x
	};
}
