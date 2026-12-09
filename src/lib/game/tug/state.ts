/*
 * Frontline Tug: a rope across the frontline. The enemy pulls all the time, in pulses
 * that surge now and then, and the line drifts their way unless the player taps. Taps are
 * graded against a drum beat: on the beat pulls hardest and keeps the combo, off it barely
 * counts and resets the streak. Pushing the line all the way to the enemy wins the round and
 * brings on a stronger enemy; losing it ends the run.
 *
 * Pure and deterministic: the same state and steps always give the same result.
 */

/** Milliseconds per beat at the start, and the fastest the drum gets */
export const BEAT_MS_START = 536;
export const BEAT_MS_MIN = 300;
/** How close a tap must be to the beat */
export const PERFECT_MS = 90;
export const GOOD_MS = 200;
/** Velocity a pull adds at each grade, before the combo bonus */
export const PULL_PERFECT = 0.07;
export const PULL_GOOD = 0.028;
export const PULL_WEAK = 0.01;
/** The rope's own drag, which settles it between pulls */
export const DRAG = 1.5;
/** The enemy's steady pull, and the extra while a surge runs */
export const ENEMY_PULL = 0.08;
export const SURGE_PULL = 0.12;
/** Beats between surges, and how long one lasts */
export const SURGE_EVERY = 8;
export const SURGE_BEATS = 2;
/** Points for winning a round */
export const ROUND_BONUS = 100;
/** The line runs from -1 (the enemy has won it) to 1 (the player has) */
export const LINE_LIMIT = 1;

export interface TugState {
	/** -1 the enemy has won the line, +1 the player has */
	line: number;
	velocity: number;
	/** Milliseconds since the last beat */
	beatMs: number;
	/** Milliseconds per beat, which shrinks as rounds go on */
	beatLength: number;
	combo: number;
	bestCombo: number;
	round: number;
	score: number;
	status: 'playing' | 'over';
	/** Beats left until the next surge, or beats left in the one running */
	surgeBeats: number;
	surging: boolean;
	/** Beats passed so far, for the pulse and the surge rhythm */
	beats: number;
}

/**
 * Gets a lost run going again: the rope back to the middle and the surge rhythm reset, while the
 * score, round and drum speed stay as they were.
 */
export function reviveTug(state: TugState): TugState {
	if (state.status !== 'over') return state;
	return {
		...state,
		status: 'playing',
		line: 0,
		velocity: 0,
		beatMs: 0,
		surgeBeats: SURGE_EVERY,
		surging: false
	};
}

export function createTug(): TugState {
	return {
		line: 0,
		velocity: 0,
		beatMs: 0,
		beatLength: BEAT_MS_START,
		combo: 0,
		bestCombo: 0,
		round: 1,
		score: 0,
		status: 'playing',
		surgeBeats: SURGE_EVERY,
		surging: false,
		beats: 0
	};
}

const distanceToBeat = (beatMs: number, beatLength: number) =>
	Math.min(beatMs, beatLength - beatMs);

export type PullGrade = 'perfect' | 'good' | 'weak';

/** How well a tap landed against the beat */
export function gradeOf(beatMs: number, beatLength: number): PullGrade {
	const off = distanceToBeat(beatMs, beatLength);
	if (off <= PERFECT_MS) return 'perfect';
	if (off <= GOOD_MS) return 'good';
	return 'weak';
}

const PULLS: Record<PullGrade, number> = {
	perfect: PULL_PERFECT,
	good: PULL_GOOD,
	weak: PULL_WEAK
};

export interface PullResult {
	state: TugState;
	grade: PullGrade;
	points: number;
}

/** One tap on the rope: graded by the beat, worth more with a combo */
export function pull(state: TugState): PullResult {
	if (state.status !== 'playing') return { state, grade: 'weak', points: 0 };
	const grade = gradeOf(state.beatMs, state.beatLength);
	const combo = grade === 'weak' ? 0 : state.combo + 1;
	const bonus = 1 + Math.min(combo, 12) * 0.08;
	const points = Math.round((grade === 'perfect' ? 10 : grade === 'good' ? 5 : 1) * bonus);
	return {
		state: {
			...state,
			velocity: state.velocity + PULLS[grade] * bonus,
			combo,
			bestCombo: Math.max(state.bestCombo, combo),
			score: state.score + points
		},
		grade,
		points
	};
}

export type TugEventType = 'beat' | 'surge' | 'round' | 'over';

export interface TugEvent {
	type: TugEventType;
}

export interface StepResult {
	state: TugState;
	events: TugEvent[];
}

/** The enemy's pull right now: steady pressure, a pulse on the beat, and surges */
export function enemyForce(state: TugState): number {
	if (state.status !== 'playing') return 0;
	const pulse = 0.5 + 0.5 * Math.sin((state.beatMs / state.beatLength) * Math.PI * 2);
	const surge = state.surging ? SURGE_PULL : 0;
	return (ENEMY_PULL + surge) * (0.75 + 0.25 * pulse) * (1 + (state.round - 1) * 0.12);
}

/** One fixed step of the duel: the drum, the enemy pull, drag and the rope moving */
export function stepTug(state: TugState, dtMs: number): StepResult {
	const events: TugEvent[] = [];
	if (state.status !== 'playing' || dtMs <= 0) return { state, events };
	let { line, velocity, beatMs, beats, surgeBeats, surging } = state;
	let remaining = Math.min(dtMs, 50) / 1000;
	const h = 1 / 240;
	while (remaining > 0) {
		const dt = Math.min(h, remaining);
		beatMs += dt * 1000;
		if (beatMs >= state.beatLength) {
			beatMs -= state.beatLength;
			beats += 1;
			events.push({ type: 'beat' });
			if (surging) {
				surgeBeats -= 1;
				if (surgeBeats <= 0) {
					// The surge is over: the quiet stretch before the next one starts again
					surging = false;
					surgeBeats = SURGE_EVERY;
				}
			} else {
				surgeBeats -= 1;
				if (surgeBeats <= 0) {
					surging = true;
					surgeBeats = SURGE_BEATS;
					events.push({ type: 'surge' });
				}
			}
		}
		velocity -= enemyForce({ ...state, beatMs, surging }) * dt;
		velocity -= velocity * DRAG * dt;
		line += velocity * dt;
		remaining -= dt;
	}
	let next: TugState = { ...state, line, velocity, beatMs, beats, surgeBeats, surging };
	if (line >= LINE_LIMIT) {
		// The round is won: the line resets, the drum speeds up and the enemy gets stronger
		next = {
			...next,
			line: 0,
			velocity: 0,
			round: state.round + 1,
			score: state.score + ROUND_BONUS + state.combo * 5,
			beatLength: Math.max(BEAT_MS_MIN, Math.round(state.beatLength * 0.94)),
			surgeBeats: SURGE_EVERY,
			surging: false
		};
		events.push({ type: 'round' });
	} else if (line <= -LINE_LIMIT) {
		next = { ...next, line: -LINE_LIMIT, velocity: 0, status: 'over' };
		events.push({ type: 'over' });
	}
	return { state: next, events };
}
