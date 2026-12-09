import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import {
	craneAt,
	craneFrames,
	playAligned,
	playReckless,
	scriptedRandom
} from '#lib/testing/crane.js';
import {
	FIELD_WIDTH,
	MIN_OVERLAP,
	START_TRIES,
	START_WIDTH,
	TARGET,
	TROLLEY_TRAVEL,
	containerX,
	createCrane,
	dropPoints,
	releaseContainer,
	stackedLayers,
	stepCrane,
	topLayer,
	trimLayer,
	trolleyX,
	type CraneState
} from './state';

const TOLERANCE = 1.5;

describe('trimLayer', () => {
	const top = { left: 30, width: 40 };

	it('keeps only the overlap and cuts the overhang off', () => {
		const result = trimLayer(top, { left: 38, width: 40 }, TOLERANCE);
		expect(result.kind).toBe('trim');
		expect(result.layer).toEqual({ left: 38, width: 32 });
		expect(result.cut).toEqual({ left: 70, width: 8 });
	});

	it('snaps a near-aligned container to the layer below', () => {
		const result = trimLayer(top, { left: 31, width: 40 }, TOLERANCE);
		expect(result.kind).toBe('perfect');
		expect(result.layer).toEqual(top);
		expect(result.cut).toBeNull();
	});

	it('misses when nothing overlaps, also when only touching', () => {
		const apart = trimLayer(top, { left: 80, width: 15 }, TOLERANCE);
		expect(apart.kind).toBe('miss');
		expect(apart.layer).toBeNull();
		expect(apart.cut).toEqual({ left: 80, width: 15 });
		expect(trimLayer(top, { left: 70, width: 15 }, TOLERANCE).kind).toBe('miss');
	});

	it('conserves width: the layer plus the cut equal the dropped container', () => {
		const result = trimLayer(top, { left: 41, width: 40 }, TOLERANCE);
		expect(result.layer!.width + result.cut!.width).toBeCloseTo(40);
	});
});

describe('createCrane', () => {
	it('starts a shift with a keel container and three tries', () => {
		const crane = createCrane(createRandom(1));
		expect(crane.layers).toHaveLength(1);
		expect(topLayer(crane).width).toBe(START_WIDTH);
		expect(topLayer(crane).left).toBe((FIELD_WIDTH - START_WIDTH) / 2);
		expect(crane.tries).toBe(START_TRIES);
		expect(crane.status).toBe('playing');
		expect(stackedLayers(crane)).toBe(0);
	});

	it('is deterministic for a seed', () => {
		expect(createCrane(createRandom(9))).toEqual(createCrane(createRandom(9)));
	});
});

describe('stepCrane', () => {
	it('runs the trolley and swings the cable', () => {
		const start = createCrane(createRandom(2));
		const after = stepCrane(start, 500);
		expect(after.phase).not.toBe(start.phase);
		expect(Math.abs(after.angle) + Math.abs(after.angularVelocity)).toBeGreaterThan(0);
		expect(after.trolleySpeed).toBe(start.trolleySpeed);
	});

	it('keeps the swing bounded and the container inside the port', () => {
		let crane = createCrane(createRandom(3));
		for (let frame = 0; frame < 1200; frame++) {
			crane = stepCrane(crane, 16);
			expect(Math.abs(crane.angle)).toBeLessThan(0.8);
			const x = containerX(crane);
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x + topLayer(crane).width).toBeLessThanOrEqual(FIELD_WIDTH + 1e-9);
		}
	});

	it('does not run when the shift is over', () => {
		for (const status of ['won', 'lost'] as const) {
			const crane = { ...createCrane(createRandom(1)), status };
			expect(stepCrane(crane, 16)).toBe(crane);
		}
	});

	it('never takes a step longer than a background tab pause allows', () => {
		const crane = createCrane(createRandom(4));
		const one = stepCrane(crane, 50);
		const huge = stepCrane(crane, 60_000);
		expect(huge.angle).toBeCloseTo(one.angle, 6);
	});
});

describe('releaseContainer', () => {
	it('lands a perfectly aligned container without narrowing the stack', () => {
		const crane = craneAt((FIELD_WIDTH - START_WIDTH) / 2);
		const result = releaseContainer(crane);
		expect(result.kind).toBe('perfect');
		expect(topLayer(result.state)).toEqual(topLayer(crane));
		expect(result.state.streak).toBe(1);
		expect(result.points).toBe(dropPoints('perfect', 1));
	});

	it('trims an off-centre container and breaks the streak', () => {
		const crane = craneAt((FIELD_WIDTH - START_WIDTH) / 2 + 8, { streak: 4 });
		const result = releaseContainer(crane);
		expect(result.kind).toBe('trim');
		expect(topLayer(result.state).width).toBeCloseTo(START_WIDTH - 8);
		expect(result.state.streak).toBe(0);
		expect(result.cut).not.toBeNull();
		expect(result.points).toBe(dropPoints('trim', 0));
	});

	it('costs a try on a miss and ends the shift when they run out', () => {
		let crane: CraneState = {
			...craneAt(0),
			layers: [{ left: 70, width: 20 }],
			tries: 1
		};
		const result = releaseContainer(crane);
		expect(result.kind).toBe('miss');
		expect(result.state.tries).toBe(0);
		expect(result.state.status).toBe('lost');
		expect(result.state.layers).toEqual(crane.layers);
		crane = { ...crane, tries: 2, streak: 3 };
		expect(releaseContainer(crane).state.tries).toBe(1);
		expect(releaseContainer(crane).state.streak).toBe(0);
		expect(releaseContainer(crane).state.status).toBe('playing');
	});

	it('lets layers grow back on a long perfect streak, up to the start width', () => {
		const narrow = { left: 35, width: 30 };
		const crane = craneAt(35, { layers: [narrow], streak: 2, tolerance: 1.6 });
		const result = releaseContainer(crane);
		expect(result.kind).toBe('perfect');
		expect(topLayer(result.state).width).toBeGreaterThan(30);
		expect(topLayer(result.state).width).toBeLessThanOrEqual(START_WIDTH);
		const wide = craneAt(29, { layers: [narrow], streak: 8, tolerance: 1.6 });
		expect(topLayer(releaseContainer(wide).state).width).toBeLessThanOrEqual(START_WIDTH);
	});

	it('wins the shift at the target height with a bonus', () => {
		const chimney = Array.from({ length: TARGET }, () => ({ left: 29, width: START_WIDTH }));
		const crane = craneAt(29, { layers: chimney });
		const result = releaseContainer(crane);
		expect(result.state.status).toBe('won');
		expect(result.points).toBe(dropPoints('perfect', 1) + 100);
	});

	it('makes the crane faster and the window tighter as the stack grows', () => {
		const first = releaseContainer(craneAt(29)).state;
		const chimney = Array.from({ length: 6 }, () => ({ left: 29, width: START_WIDTH }));
		const later = releaseContainer(craneAt(29, { layers: chimney })).state;
		expect(later.trolleySpeed).toBeGreaterThan(first.trolleySpeed);
		expect(later.tolerance).toBeLessThan(first.tolerance);
	});

	it('does nothing when the shift is already over', () => {
		const crane = { ...createCrane(createRandom(1)), status: 'lost' as const };
		const result = releaseContainer(crane);
		expect(result.state).toBe(crane);
		expect(result.points).toBe(0);
	});
});

describe('dropPoints', () => {
	it('pays nothing for a miss and more for a perfect streak', () => {
		expect(dropPoints('miss', 5)).toBe(0);
		expect(dropPoints('trim', 5)).toBe(10);
		expect(dropPoints('perfect', 1)).toBeLessThan(dropPoints('perfect', 4));
		expect(dropPoints('perfect', 20)).toBe(dropPoints('perfect', 8));
	});
});

describe('trolleyX', () => {
	it('stays within the port and reaches both ends of its travel', () => {
		const crane = createCrane(createRandom(1));
		const xs = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((phase) =>
			trolleyX({ ...crane, phase })
		);
		expect(Math.min(...xs)).toBeCloseTo(FIELD_WIDTH / 2 - TROLLEY_TRAVEL);
		expect(Math.max(...xs)).toBeCloseTo(FIELD_WIDTH / 2 + TROLLEY_TRAVEL);
	});
});

describe('containerX', () => {
	it('never leaves the port, even with an extreme swing', () => {
		const crane = { ...createCrane(createRandom(1)), phase: Math.PI / 2, angle: 1.2 };
		const x = containerX(crane);
		expect(x).toBeGreaterThanOrEqual(0);
		expect(x + topLayer(crane).width).toBeLessThanOrEqual(FIELD_WIDTH);
	});
});

describe('MIN_OVERLAP', () => {
	it('is small enough to let a barely overlapping container stay', () => {
		expect(trimLayer({ left: 30, width: 20 }, { left: 49.4, width: 20 }, 0).kind).toBe('trim');
		expect(MIN_OVERLAP).toBeLessThan(1);
	});
});

/** Everything that must stay true of a tower, whatever happened during the shift */
function expectTowerSound(crane: CraneState) {
	expect(crane.layers.length).toBeGreaterThan(0);
	expect(crane.layers.length - 1).toBeLessThanOrEqual(TARGET);
	for (const layer of crane.layers) {
		expect(layer.width).toBeGreaterThan(0);
		expect(layer.left).toBeGreaterThanOrEqual(0);
		expect(layer.left + layer.width).toBeLessThanOrEqual(FIELD_WIDTH + 1e-9);
		expect(layer.width).toBeLessThanOrEqual(START_WIDTH + 1e-9);
	}
	expect(crane.tries).toBeGreaterThanOrEqual(0);
	expect(crane.tries).toBeLessThanOrEqual(START_TRIES);
	if (crane.status === 'lost') expect(crane.tries).toBe(0);
	if (crane.status === 'won') expect(stackedLayers(crane)).toBeGreaterThanOrEqual(TARGET);
}

describe('a whole shift', () => {
	it('a patient player wins the port shift with perfect drops only', () => {
		const { crane, drops } = playAligned(createCrane(createRandom(11)));
		expect(crane.status).toBe('won');
		expect(drops.length).toBeGreaterThanOrEqual(TARGET);
		expect(drops.every((drop) => drop.kind === 'perfect')).toBe(true);
		expect(crane.tries).toBe(START_TRIES);
	});

	it('always ends within a few drops, won or lost', () => {
		const endings = new Set<string>();
		for (let seed = 1; seed <= 25; seed++) {
			const { crane } = playReckless(createCrane(createRandom(seed)), createRandom(seed * 13), {
				maxDrops: 60,
				aim: 5
			});
			expect(['won', 'lost']).toContain(crane.status);
			expectTowerSound(crane);
			endings.add(crane.status);
		}
		// The fuzz is worth having only if it reaches both endings
		expect(endings).toEqual(new Set(['won', 'lost']));
	});

	it('keeps the tower sound under a fuzzed player', () => {
		for (let seed = 1; seed <= 60; seed++) {
			const { crane, drops } = playReckless(
				createCrane(createRandom(seed)),
				createRandom(seed * 7),
				{ maxDrops: 40 }
			);
			expectTowerSound(crane);
			for (const drop of drops) {
				expect(drop.points).toBeGreaterThanOrEqual(0);
				expect(drop.x).toBeGreaterThanOrEqual(0);
				expect(drop.x).toBeLessThanOrEqual(FIELD_WIDTH);
				if (drop.kind === 'perfect') expect(drop.cut).toBeNull();
				else expect(drop.cut).not.toBeNull();
			}
		}
	});

	it('never widens on a trim, and only regrows on a perfect', () => {
		let crane = createCrane(createRandom(3));
		for (let i = 0; i < 30 && crane.status === 'playing'; i++) {
			const before = topLayer(crane).width;
			const result = releaseContainer(crane);
			const after = topLayer(result.state).width;
			if (result.kind === 'trim') expect(after).toBeLessThan(before);
			if (result.kind === 'perfect') expect(after).toBeGreaterThanOrEqual(before);
			crane = result.state;
		}
	});

	it('never mutates the state it is given', () => {
		const crane = craneAt(40);
		const copy = structuredClone(crane);
		stepCrane(crane, 16);
		releaseContainer(crane);
		expect(crane).toEqual(copy);
	});

	it('keeps the swing bounded at any frame rate', () => {
		for (const dt of [1, 4, 16, 33, 50]) {
			let crane = createCrane(createRandom(5));
			for (let frame = 0; frame < 4000; frame++) crane = stepCrane(crane, dt);
			expect(Math.abs(crane.angle)).toBeLessThan(0.8);
		}
	});
});

describe('the mock environment', () => {
	it('places the hanging container exactly where asked', () => {
		const crane = craneAt(38);
		expect(containerX(crane)).toBeCloseTo(38, 6);
	});

	it('clamps a spot the trolley cannot reach', () => {
		const crane = craneAt(-50);
		expect(containerX(crane)).toBeGreaterThanOrEqual(0);
	});

	it('drives an exact crane from a scripted random', () => {
		const crane = createCrane(scriptedRandom([0.5]));
		expect(crane.phase).toBeCloseTo(Math.PI);
		expect(trolleyX(crane)).toBeCloseTo(FIELD_WIDTH / 2);
	});

	it('walks the crane frame by frame', () => {
		const frames = [...craneFrames(createCrane(createRandom(4)), 60)];
		expect(frames).toHaveLength(60);
		expect(frames[59].phase).not.toBe(frames[0].phase);
	});

	it('keeps the scripted random in step', () => {
		const random = scriptedRandom([0.1, 0.9]);
		expect([random(), random(), random()]).toEqual([0.1, 0.9, 0.9]);
	});
});

describe('crane scales from a daily twist', () => {
	it('applies speed and tolerance multipliers, also through the ramp', () => {
		const fast = createCrane(createRandom(1), { speed: 1.5, tolerance: 0.5 });
		expect(fast.trolleySpeed).toBeCloseTo(1.725);
		expect(fast.tolerance).toBeCloseTo(0.8);
		const chimney = Array.from({ length: 6 }, () => ({ left: 29, width: START_WIDTH }));
		const later = releaseContainer({ ...fast, layers: chimney, phase: 0, angle: 0 }).state;
		expect(later.trolleySpeed).toBeCloseTo(2.025);
		expect(later.tolerance).toBeCloseTo(0.72);
	});

	it('never starts with no tries', () => {
		expect(createCrane(createRandom(1), { tries: 0 }).tries).toBe(1);
		expect(createCrane(createRandom(1), { tries: -4 }).tries).toBe(1);
		expect(createCrane(createRandom(1), { tries: 5 }).tries).toBe(5);
	});
});
