import { describe, expect, it } from 'vitest';
import {
	BEAT_MS_MIN,
	BEAT_MS_START,
	GOOD_MS,
	LINE_LIMIT,
	PERFECT_MS,
	ROUND_BONUS,
	SURGE_BEATS,
	SURGE_EVERY,
	createTug,
	enemyForce,
	gradeOf,
	pull,
	reviveTug,
	stepTug,
	type PullResult,
	type TugEvent,
	type TugState
} from './state';

/** Steps the tug with a fixed frame for ms, collecting the events */
function run(state: TugState, ms: number, step = 16): { state: TugState; events: TugEvent[] } {
	let current = state;
	const events: TugEvent[] = [];
	for (let elapsed = 0; elapsed < ms && current.status === 'playing'; elapsed += step) {
		const result = stepTug(current, step);
		current = result.state;
		events.push(...result.events);
	}
	return { state: current, events };
}

/** Waits for the next beat and taps exactly on it */
function tapOnBeat(state: TugState): PullResult {
	let current = state;
	for (let guard = 0; guard < 2000; guard++) {
		if (current.beatMs <= 2 || current.beatMs >= current.beatLength - 2) break;
		current = stepTug(current, 2).state;
	}
	return pull(current);
}

/** A mock player who taps perfectly on every beat until the run ends or time runs out */
function playOnBeat(state: TugState, maxMs = 120_000, step = 8): TugState {
	let current = state;
	let last = current.beatMs;
	for (let elapsed = 0; elapsed < maxMs && current.status === 'playing'; elapsed += step) {
		current = stepTug(current, step).state;
		// The drum wrapped: a beat just passed, so tap now
		if (current.beatMs < last) current = pull(current).state;
		last = current.beatMs;
	}
	return current;
}

describe('gradeOf', () => {
	it('grades a tap by its distance to the beat', () => {
		expect(gradeOf(0, 500)).toBe('perfect');
		expect(gradeOf(PERFECT_MS, 500)).toBe('perfect');
		expect(gradeOf(PERFECT_MS + 1, 500)).toBe('good');
		expect(gradeOf(GOOD_MS, 500)).toBe('good');
		expect(gradeOf(GOOD_MS + 1, 500)).toBe('weak');
		// Just before the next beat is just as perfect as just after the last one
		expect(gradeOf(499, 500)).toBe('perfect');
		expect(gradeOf(250, 500)).toBe('weak');
	});
});

describe('createTug', () => {
	it('starts with a level rope and a slow drum', () => {
		const tug = createTug();
		expect(tug.line).toBe(0);
		expect(tug.status).toBe('playing');
		expect(tug.round).toBe(1);
		expect(tug.beatLength).toBe(BEAT_MS_START);
		expect(tug.combo).toBe(0);
	});
});

describe('pull', () => {
	it('a tap on the beat is perfect, builds the combo and pushes the line forward', () => {
		const tug = createTug();
		const result = pull(tug);
		expect(result.grade).toBe('perfect');
		expect(result.state.combo).toBe(1);
		expect(result.state.velocity).toBeGreaterThan(tug.velocity);
		expect(result.points).toBeGreaterThan(0);
	});

	it('an off-beat tap is weak and breaks the combo', () => {
		const tug = { ...createTug(), combo: 6, beatMs: BEAT_MS_START / 2 };
		const result = pull(tug);
		expect(result.grade).toBe('weak');
		expect(result.state.combo).toBe(0);
		expect(result.state.velocity).toBeLessThan(0.02);
	});

	it('a longer combo pulls harder', () => {
		const fresh = pull(createTug()).state.velocity;
		const hot = pull({ ...createTug(), combo: 10 }).state.velocity;
		expect(hot).toBeGreaterThan(fresh);
	});

	it('ignores taps after the run is over', () => {
		const over = { ...createTug(), status: 'over' as const };
		expect(pull(over).state).toBe(over);
	});
});

describe('stepTug', () => {
	it('lets the enemy drag the line back when nobody taps', () => {
		const { state } = run(createTug(), 3000);
		expect(state.line).toBeLessThan(0);
		expect(state.velocity).toBeLessThanOrEqual(0);
	});

	it('counts the beats of the drum', () => {
		const { state, events } = run(createTug(), 2000);
		const beats = events.filter((event) => event.type === 'beat').length;
		expect(beats).toBeGreaterThanOrEqual(3);
		expect(state.beats).toBe(beats);
	});

	it('brings a surge every few beats, and the surge pulls harder', () => {
		const { state, events } = run(createTug(), 6000);
		expect(events.some((event) => event.type === 'surge')).toBe(true);
		const quiet = enemyForce({ ...state, surging: false });
		const surging = enemyForce({ ...state, surging: true });
		expect(surging).toBeGreaterThan(quiet);
	});

	it('leaves a quiet stretch of SURGE_EVERY beats between surges', () => {
		let state = createTug();
		const surgeAt: number[] = [];
		let guard = 0;
		while (surgeAt.length < 2 && guard++ < 20_000) {
			// Keep the line in the middle so the run does not end while counting beats
			const result = stepTug({ ...state, line: 0, velocity: 0 }, 16);
			state = result.state;
			if (result.events.some((event) => event.type === 'surge')) surgeAt.push(state.beats);
		}
		expect(surgeAt).toHaveLength(2);
		expect(surgeAt[1] - surgeAt[0]).toBe(SURGE_BEATS + SURGE_EVERY);
	});

	it('ends the run when the enemy wins the line', () => {
		let state = createTug();
		let guard = 0;
		while (state.status === 'playing' && guard++ < 5000) state = stepTug(state, 16).state;
		expect(state.status).toBe('over');
		expect(state.line).toBe(-LINE_LIMIT);
		expect(stepTug(state, 16).state).toBe(state);
	});

	it('never lets the line leave its limits', () => {
		let state = createTug();
		for (let frame = 0; frame < 4000; frame++) {
			state = stepTug(state, 16).state;
			expect(state.line).toBeGreaterThanOrEqual(-LINE_LIMIT);
			expect(state.line).toBeLessThanOrEqual(LINE_LIMIT);
		}
	});

	it('is deterministic, frame-rate tolerant and does not mutate its input', () => {
		const start = createTug();
		const copy = structuredClone(start);
		const a = run(start, 3000, 16).state;
		const b = run(start, 3000, 16).state;
		expect(a).toEqual(b);
		expect(start).toEqual(copy);
		// A background tab pause is clamped, so the swing cannot explode
		const slow = run(start, 3000, 50).state;
		expect(Math.abs(slow.line)).toBeLessThanOrEqual(LINE_LIMIT);
	});
});

describe('a whole duel', () => {
	it('a player tapping on every beat wins rounds and speeds the drum up', () => {
		const state = playOnBeat(createTug());
		expect(state.round).toBeGreaterThan(1);
		expect(state.score).toBeGreaterThanOrEqual(ROUND_BONUS);
		expect(state.beatLength).toBeLessThan(BEAT_MS_START);
		expect(state.beatLength).toBeGreaterThanOrEqual(BEAT_MS_MIN);
	});

	it('a player who never taps loses', () => {
		const { state } = run(createTug(), 60_000);
		expect(state.status).toBe('over');
	});
});

describe('reviving', () => {
	it('puts the rope back in the middle and keeps the score and round', () => {
		const lost = run(createTug(), 60_000).state;
		expect(lost.status).toBe('over');
		const revived = reviveTug(lost);
		expect(revived.status).toBe('playing');
		expect(revived.line).toBe(0);
		expect(revived.velocity).toBe(0);
		expect(revived.score).toBe(lost.score);
		expect(revived.round).toBe(lost.round);
	});

	it('does nothing to a run that is still going', () => {
		const playing = createTug();
		expect(reviveTug(playing)).toBe(playing);
	});
});
