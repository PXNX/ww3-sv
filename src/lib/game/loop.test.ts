import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceAccumulator, createRestingLoop } from './loop';

describe('advanceAccumulator', () => {
	it('runs whole steps and carries the remainder', () => {
		expect(advanceAccumulator(0, 35, 10)).toEqual({ steps: 3, accumulatorMs: 5 });
		expect(advanceAccumulator(5, 7, 10)).toEqual({ steps: 1, accumulatorMs: 2 });
	});

	it('runs no step when less than one step has elapsed', () => {
		expect(advanceAccumulator(0, 4, 10)).toEqual({ steps: 0, accumulatorMs: 4 });
	});

	it('caps the steps after a long stall and drops the backlog', () => {
		expect(advanceAccumulator(0, 10_000, 10, 5)).toEqual({ steps: 5, accumulatorMs: 0 });
	});

	it('ignores negative elapsed time', () => {
		expect(advanceAccumulator(3, -50, 10)).toEqual({ steps: 0, accumulatorMs: 3 });
	});

	it('gives the same total steps whatever the frame rate', () => {
		const run = (frameMs: number, totalMs: number) => {
			let accumulator = 0;
			let steps = 0;
			for (let t = 0; t < totalMs; t += frameMs) {
				const result = advanceAccumulator(accumulator, frameMs, 1000 / 60);
				accumulator = result.accumulatorMs;
				steps += result.steps;
			}
			return steps;
		};
		expect(Math.abs(run(1000 / 30, 1000) - run(1000 / 120, 1000))).toBeLessThanOrEqual(1);
	});
});

describe('createRestingLoop', () => {
	// A fake frame clock: each flush runs the queued callbacks at the next timestamp
	let queue: { id: number; cb: FrameRequestCallback }[] = [];
	let nextId = 1;
	let now = 0;
	const flush = (ms = 16) => {
		now += ms;
		const due = queue;
		queue = [];
		for (const { cb } of due) cb(now);
	};
	vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
		queue.push({ id: nextId, cb });
		return nextId++;
	});
	vi.stubGlobal('cancelAnimationFrame', (id: number) => {
		queue = queue.filter((entry) => entry.id !== id);
	});
	afterEach(() => {
		queue = [];
		now = 0;
	});

	it('draws every frame while active and rests once inactive', () => {
		let active = true;
		let draws = 0;
		const loop = createRestingLoop(
			() => draws++,
			() => active
		);
		loop.wake();
		for (let i = 0; i < 5; i++) flush();
		expect(draws).toBe(5);
		active = false;
		flush();
		expect(loop.resting).toBe(true);
		for (let i = 0; i < 5; i++) flush();
		expect(draws).toBe(6);
	});

	it('keeps drawing for the tail before it rests, and wakes up again', () => {
		let active = false;
		let draws = 0;
		const loop = createRestingLoop(
			() => draws++,
			() => active,
			100
		);
		loop.wake();
		for (let i = 0; i < 20; i++) flush();
		// The first frame starts the tail; frames keep coming until 100 ms have passed
		expect(draws).toBe(8);
		expect(loop.resting).toBe(true);
		active = true;
		loop.wake();
		loop.wake();
		flush();
		expect(draws).toBe(9);
		expect(queue).toHaveLength(1);
	});

	it('stops for good', () => {
		let draws = 0;
		const loop = createRestingLoop(
			() => draws++,
			() => true
		);
		loop.wake();
		flush();
		loop.stop();
		flush();
		expect(draws).toBe(1);
		expect(loop.resting).toBe(true);
	});
});
