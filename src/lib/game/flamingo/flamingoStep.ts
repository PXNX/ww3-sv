/*
 * Fixed-timestep simulation for Flamingo Flight (requirements Section 8). A run is a series of
 * segments: a row of obstacle gaps, then a refinery approach where the player stops flapping to
 * dive onto a storage tank. A strike bounces the flamingo up into the next, slightly harder
 * segment. The rare Crimea bridge among the columns is a bonus target: flying into it brings a
 * span down and bounces the flamingo on. Any other contact sends it tumbling into the ground and
 * ends the run.
 * Everything here is deterministic for a given seed and sequence of flaps.
 */
import { createRandom } from '../random';
import {
	COLUMN_WIDTH,
	BRIDGE_OVERHANG,
	BRIDGE_POINTS,
	bottomRect,
	bridgeRect,
	generateGapSequence,
	topRect,
	type ObstacleKind,
	type TopKind,
	type GapColumn
} from './gapSequence';
import {
	FLAMINGO_RADIUS,
	FLAP_VELOCITY,
	GROUND_Y,
	SCROLL_SPEED,
	STEP_SECONDS,
	circleHitsRect,
	integrate
} from './physics';
import {
	flareRect,
	generateRefinery,
	siteKindFor,
	strikeTank,
	tankRect,
	type Refinery,
	type StrikeResult
} from './refinery';

export const GAP_POINTS = 10;
/** Left edge of the very first column; the flamingo starts at x = 0 */
export const FIRST_COLUMN_X = 420;
/** Open sky between the last column of a segment and its refinery */
export const REFINERY_LEAD = 240;
/** After a strike, the next segment's first column is at least this far ahead */
export const NEXT_SEGMENT_LEAD = 380;
/** ...and at least this far past the end of the refinery that was just struck */
export const NEXT_SEGMENT_CLEARANCE = 160;
/** Flying this far past the last tank counts as a miss */
export const OVERSHOOT_MARGIN = 30;
export const READY_Y = 250;
/** Keep the flamingo head visible below the top of the sky */
const FLAMINGO_TOP = FLAMINGO_RADIUS + 26;
export const STRIKE_BOUNCE_VELOCITY = -560;
/** Striking the bridge bounces the flamingo up as hard as a flap, so the next gap stays reachable */
export const BRIDGE_BOUNCE_VELOCITY = FLAP_VELOCITY;
export const CRASH_HOP_VELOCITY = -240;
/** How long the flamingo lies on the ground before the run is over */
export const OVER_DELAY_SECONDS = 0.8;
/** A revival clears every column that starts within this distance ahead of the flamingo */
export const REVIVE_CLEARANCE = 260;
/** A revival on an approach puts the flamingo back this far before the site for another dive */
export const REVIVE_APPROACH_LEAD = 160;

export type Phase = 'ready' | 'flying' | 'tumbling' | 'over';
export type Stage = 'gaps' | 'approach';
/** The flare stack at a refinery is a 'flare', the mast at the other sites a 'mast' */
export type CrashCause =
	TopKind | ObstacleKind | 'ground' | 'flare' | 'mast' | 'missed' | 'overshoot';

export interface Segment {
	index: number;
	columns: GapColumn[];
	refinery: Refinery;
	/** How many of the columns the flamingo has cleared */
	passed: number;
	strike: StrikeResult | null;
}

export type FlamingoEvent =
	| { type: 'flap' }
	| { type: 'gap'; points: number }
	| { type: 'approach' }
	| { type: 'strike'; result: StrikeResult; segment: Segment; x: number; y: number }
	/** A span of the Crimea bridge came down; x and y are where the flamingo hit it */
	| { type: 'bridge'; column: GapColumn; points: number; x: number; y: number }
	| { type: 'crash'; cause: CrashCause }
	| { type: 'landed' }
	| { type: 'over' };

export interface FlamingoState {
	seed: number;
	phase: Phase;
	stage: Stage;
	x: number;
	y: number;
	vy: number;
	/** Seconds since the state was created */
	time: number;
	lastFlapTime: number;
	/** The current segment is the last one; earlier ones stay while they are still on screen */
	segments: Segment[];
	score: number;
	gapsPassed: number;
	refineriesStruck: number;
	tanksDestroyed: number;
	bridgesStruck: number;
	crash: CrashCause | null;
	/** Seconds spent lying on the ground after a crash */
	landedSeconds: number | null;
	/** What happened during the most recent step, for effects and sounds */
	events: FlamingoEvent[];
}

export type Contact =
	| { kind: 'column'; cause: TopKind | ObstacleKind }
	| { kind: 'bridge'; column: GapColumn }
	| { kind: 'tank'; index: number }
	| { kind: 'flare' }
	| { kind: 'ground' }
	| { kind: 'overshoot' };

const SITE_SALT = 0x5bd1e995;

/** Every segment gets its own seed, so its layout does not depend on how the run went */
export function segmentSeed(seed: number, index: number): number {
	return (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
}

export function createSegment(seed: number, index: number, firstColumnX: number): Segment {
	const random = createRandom(segmentSeed(seed, index));
	const columns = generateGapSequence(random, index, firstColumnX);
	const last = columns[columns.length - 1];
	// A separate roll picks the site, so the layouts of the gaps and buildings do not depend on it
	const kind = siteKindFor(index, createRandom(segmentSeed(seed, index) ^ SITE_SALT)());
	const refinery = generateRefinery(random, index, last.x + COLUMN_WIDTH + REFINERY_LEAD, kind);
	return { index, columns, refinery, passed: 0, strike: null };
}

export function createFlamingoState(seed: number): FlamingoState {
	return {
		seed,
		phase: 'ready',
		stage: 'gaps',
		x: 0,
		y: READY_Y,
		vy: 0,
		time: 0,
		lastFlapTime: -Infinity,
		segments: [createSegment(seed, 0, FIRST_COLUMN_X)],
		score: 0,
		gapsPassed: 0,
		refineriesStruck: 0,
		tanksDestroyed: 0,
		bridgesStruck: 0,
		crash: null,
		landedSeconds: null,
		events: []
	};
}

export function currentSegment(state: FlamingoState): Segment {
	return state.segments[state.segments.length - 1];
}

function birdAngle(vy: number): number {
	return Math.min(1.25, Math.max(-0.45, (vy / 620) * 1.2));
}

/** What a flamingo at (x, y) touches in the given segment, if anything */
export function findContact(segment: Segment, x: number, y: number, vy = 0): Contact | null {
	const r = FLAMINGO_RADIUS;
	const a = birdAngle(vy);
	// Head circle follows the drawn head/neck so the beak doesn't clip into obstacles.
	const hx = x + Math.cos(a) * 18 + Math.sin(a) * 16;
	const hy = y + Math.sin(a) * 18 - Math.cos(a) * 16;
	const hr = 4;
	for (const column of segment.columns) {
		if (column.x - BRIDGE_OVERHANG > x + r + 24 || column.x + COLUMN_WIDTH + BRIDGE_OVERHANG < x - r - 24) {
			continue;
		}
		if (column.kind === 'bridge') {
			// Open sky above, and a brought-down bridge is no longer in the way
			if (!column.struck && (circleHitsRect(x, y, r, bridgeRect(column)) || circleHitsRect(hx, hy, hr, bridgeRect(column)))) {
				return { kind: 'bridge', column };
			}
			continue;
		}
		const top = topRect(column);
		const bottom = bottomRect(column);
		if (circleHitsRect(x, y, r, top) || circleHitsRect(hx, hy, hr, top)) return { kind: 'column', cause: column.top };
		if (circleHitsRect(x, y, r, bottom) || circleHitsRect(hx, hy, hr, bottom)) return { kind: 'column', cause: column.kind };
	}
	if (!segment.strike) {
		const { tanks, flare } = segment.refinery;
		for (let index = 0; index < tanks.length; index++) {
			const tr = tankRect(tanks[index]);
			if (circleHitsRect(x, y, r, tr) || circleHitsRect(hx, hy, hr, tr)) return { kind: 'tank', index };
		}
		const fr = flareRect(flare);
		if (circleHitsRect(x, y, r, fr) || circleHitsRect(hx, hy, hr, fr)) return { kind: 'flare' };
	}
	if (y + r >= GROUND_Y || hy + hr >= GROUND_Y) return { kind: 'ground' };
	if (segment.passed === segment.columns.length && !segment.strike) {
		if (x - r > segment.refinery.endX + OVERSHOOT_MARGIN) return { kind: 'overshoot' };
	}
	return null;
}

/**
 * Where a dive that starts right now would end: the flamingo keeps its current motion and stops
 * flapping. Used to highlight the tank under the dive path.
 */
export function predictDive(state: FlamingoState, maxSeconds = 3): Contact | null {
	if (state.phase !== 'flying') return null;
	const segment = currentSegment(state);
	let body = { y: state.y, vy: state.vy };
	let x = state.x;
	for (let t = 0; t < maxSeconds; t += STEP_SECONDS) {
		x += SCROLL_SPEED * STEP_SECONDS;
		body = integrate(body, false);
		const contact = findContact(segment, x, Math.max(FLAMINGO_TOP, body.y), body.vy);
		if (contact) return contact;
	}
	return null;
}

function crashCause(contact: Contact, stage: Stage, segment: Segment): CrashCause {
	switch (contact.kind) {
		case 'column':
			return contact.cause;
		case 'ground':
			return stage === 'approach' ? 'missed' : 'ground';
		case 'flare':
			return segment.refinery.kind === 'refinery' ? 'flare' : 'mast';
		default:
			return 'overshoot';
	}
}

function crash(state: FlamingoState, cause: CrashCause): void {
	state.phase = 'tumbling';
	state.crash = cause;
	state.vy = CRASH_HOP_VELOCITY;
	state.y = Math.min(state.y, GROUND_Y - FLAMINGO_RADIUS);
	state.events.push({ type: 'crash', cause });
}

function strike(state: FlamingoState, segment: Segment, hitIndex: number): void {
	const result = strikeTank(segment.refinery, hitIndex);
	const tank = segment.refinery.tanks[hitIndex];
	segment.strike = result;
	state.score += result.points;
	state.refineriesStruck += 1;
	state.tanksDestroyed += result.destroyed.length;
	state.events.push({ type: 'strike', result, segment, x: tank.x, y: GROUND_Y - tank.height });

	// The flamingo bounces off, slightly toasted, and flies on into the next segment
	state.y = Math.min(state.y, GROUND_Y - tank.height - FLAMINGO_RADIUS);
	state.vy = STRIKE_BOUNCE_VELOCITY;
	state.stage = 'gaps';
	const firstColumnX = Math.max(
		state.x + NEXT_SEGMENT_LEAD,
		segment.refinery.endX + NEXT_SEGMENT_CLEARANCE
	);
	state.segments = [
		...state.segments.slice(-1),
		createSegment(state.seed, segment.index + 1, firstColumnX)
	];
}

function strikeBridge(state: FlamingoState, column: GapColumn): void {
	column.struck = true;
	state.score += BRIDGE_POINTS;
	state.bridgesStruck += 1;
	state.events.push({ type: 'bridge', column, points: BRIDGE_POINTS, x: state.x, y: state.y });

	// The flamingo bounces off the falling span and flies on
	state.y = Math.min(state.y, bridgeRect(column).y - FLAMINGO_RADIUS);
	state.vy = BRIDGE_BOUNCE_VELOCITY;
}

function fly(state: FlamingoState, flap: boolean, dt: number): void {
	state.x += SCROLL_SPEED * dt;
	const body = integrate(state, flap, dt);
	state.y = body.y;
	state.vy = body.vy;
	if (flap) {
		state.lastFlapTime = state.time;
		state.events.push({ type: 'flap' });
	}
	// The top of the sky is a soft ceiling; keep the head on screen
	if (state.y < FLAMINGO_TOP) {
		state.y = FLAMINGO_TOP;
		state.vy = Math.max(0, state.vy);
	}

	const segment = currentSegment(state);
	while (
		segment.passed < segment.columns.length &&
		state.x - FLAMINGO_RADIUS > segment.columns[segment.passed].x + COLUMN_WIDTH
	) {
		segment.passed += 1;
		state.gapsPassed += 1;
		state.score += GAP_POINTS;
		state.events.push({ type: 'gap', points: GAP_POINTS });
	}
	if (state.stage === 'gaps' && segment.passed === segment.columns.length) {
		state.stage = 'approach';
		state.events.push({ type: 'approach' });
	}

	const contact = findContact(segment, state.x, state.y, state.vy);
	if (!contact) return;
	if (contact.kind === 'bridge') strikeBridge(state, contact.column);
	else if (contact.kind === 'tank') strike(state, segment, contact.index);
	else crash(state, crashCause(contact, state.stage, segment));
}

function tumble(state: FlamingoState, dt: number): void {
	// Ground crashes skid forward a little; obstacle crashes drop straight down
	const skids = state.crash === 'ground' || state.crash === 'missed' || state.crash === 'overshoot';
	if (skids && state.landedSeconds === null) state.x += SCROLL_SPEED * 0.35 * dt;

	if (state.landedSeconds === null) {
		const body = integrate(state, false, dt);
		state.y = body.y;
		state.vy = body.vy;
		if (state.y + FLAMINGO_RADIUS >= GROUND_Y) {
			state.y = GROUND_Y - FLAMINGO_RADIUS;
			state.vy = 0;
			state.landedSeconds = 0;
			state.events.push({ type: 'landed' });
		}
		return;
	}

	state.landedSeconds += dt;
	if (state.landedSeconds >= OVER_DELAY_SECONDS) {
		state.phase = 'over';
		state.events.push({ type: 'over' });
	}
}

/** Advances the game by one fixed step; flap is whether the player flapped since the last step */
export function stepFlamingo(state: FlamingoState, flap: boolean, dt = STEP_SECONDS): void {
	state.events = [];
	if (state.phase === 'over') return;
	state.time += dt;

	switch (state.phase) {
		case 'ready':
			if (flap) {
				state.phase = 'flying';
				fly(state, true, dt);
			} else {
				// Hover in place with a gentle bob until the first tap
				state.y = READY_Y + Math.sin(state.time * 4) * 6;
			}
			break;
		case 'flying':
			fly(state, flap, dt);
			break;
		case 'tumbling':
			tumble(state, dt);
			break;
	}
}

/**
 * Continues a run that is over, keeping the score and progress. The flamingo hovers again until
 * the next flap, as at the start: in the gaps the columns just ahead are cleared away, and on an
 * approach it goes back in front of the site, so the next dive is a fresh try.
 * Returns whether the run was over and has been revived.
 */
export function reviveFlamingo(state: FlamingoState): boolean {
	if (state.phase !== 'over') return false;
	const segment = currentSegment(state);
	if (state.stage === 'gaps') {
		let clear = segment.passed;
		while (
			clear < segment.columns.length &&
			segment.columns[clear].x < state.x + REVIVE_CLEARANCE
		) {
			clear += 1;
		}
		segment.columns = [
			...segment.columns.slice(0, segment.passed),
			...segment.columns.slice(clear)
		];
	} else {
		const last = segment.columns[segment.columns.length - 1];
		const afterColumns = last ? last.x + COLUMN_WIDTH + FLAMINGO_RADIUS + 1 : -Infinity;
		const beforeSite = Math.min(state.x, segment.refinery.startX - REVIVE_APPROACH_LEAD);
		state.x = Math.max(afterColumns, beforeSite);
	}
	state.phase = 'ready';
	state.y = READY_Y;
	state.vy = 0;
	state.crash = null;
	state.landedSeconds = null;
	state.events = [];
	return true;
}

/** Gaps still to clear before the current segment's refinery */
export function gapsLeft(state: FlamingoState): number {
	const segment = currentSegment(state);
	return segment.columns.length - segment.passed;
}
