import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { offerCharms, CHARMS } from './charms';
import {
	BLISS_CALM_MS,
	BLISS_MS,
	BRUSH_MAX_SPEED,
	BRUSH_MIN_SPEED,
	BURR_RUB,
	CHARM_OFFERS,
	LASER_CATCH_GAP_MS,
	LASER_CATCHES,
	NIGHT_EVENT_GAP_MIN,
	OMEN_MS,
	RUFFLE_MS,
	SCORE_PER_BURR,
	SCORE_PER_CATCH,
	SCORE_PER_WARD,
	SCORE_PER_WISP,
	STARTING_LIVES,
	WISP_FIRST_MS,
	WISP_TRAVEL_MS
} from './config';
import { candlePosition, seatPosition, type Point } from './geometry';
import { SPOTS } from './grooming';
import { nextLives, nightEventGap, nightScoreFactor, type NightSetup } from './nights';
import { laserPoint, type RoomEvent } from './reactions';
import { createRitual, scoreOf, type RitualEvent, type RitualState } from './state';
import { answerRoom, beginPet, brushCat, endPet, nudgePet, stepRitual } from './step';
import { wardPlace, wispPosition } from './wards';

const STEP = 1000 / 60;

function setup(night: NightSetup = { night: 1, charms: [] }, seed = 1) {
	const random = createRandom(seed);
	const state = createRitual(seed, random, 'none', night);
	state.nextEventMs = 1e9;
	return { state, random };
}

function run(state: RitualState, random: () => number, ms: number): RitualEvent[] {
	const events: RitualEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepRitual(state, random, STEP));
	return events;
}

/** Rubs to and fro around a place on the cat at `speed` units per second */
function rub(
	{ state, random }: ReturnType<typeof setup>,
	cat: number,
	at: Point,
	speed: number,
	ms: number
): RitualEvent[] {
	const seat = seatPosition(state.cats[cat].seat);
	const events: RitualEvent[] = [];
	beginPet(state, cat);
	const reach = Math.min(30, (speed * STEP) / 1000);
	// Wild rubbing covers more than one there-and-back within a step
	const strokes = Math.max(1, Math.round((speed * STEP) / 1000 / reach));
	let side = 1;
	for (let t = 0; t < ms; t += STEP) {
		for (let i = 0; i < strokes; i++) {
			side = -side;
			events.push(
				...brushCat(state, cat, { x: seat.x + at.x + (side * reach) / 2, y: seat.y + at.y })
			);
		}
		events.push(...stepRitual(state, random, STEP));
	}
	return events;
}

const GENTLE = (BRUSH_MIN_SPEED * 3 + BRUSH_MAX_SPEED) / 4;
const count = (events: RitualEvent[], type: RitualEvent['type']) =>
	events.filter((event) => event.type === type).length;

describe('grooming', () => {
	it('warms a cat up faster with the brush than with a resting hand', () => {
		const brushed = setup();
		const held = setup();
		for (const { state } of [brushed, held]) state.cats[0].grooming.burrs = [];
		const away = { x: -60, y: -60 };
		rub(brushed, 0, away, GENTLE, 2500);
		beginPet(held.state, 0);
		run(held.state, held.random, 2500);
		expect(brushed.state.cats[0].happiness).toBeGreaterThan(held.state.cats[0].happiness * 1.2);
	});

	it('works a burr out of the fur for points and happiness, twice as fast with the silver brush', () => {
		const plain = setup();
		const silver = setup({ night: 1, charms: ['brush'] });
		const taken = [plain, silver].map((game) => {
			const { grooming } = game.state.cats[0];
			grooming.burrs = [{ x: -30, y: 0, left: BURR_RUB }];
			let ms = 0;
			let events: RitualEvent[] = [];
			while (count(events, 'burr') === 0 && ms < 10_000) {
				events = events.concat(rub(game, 0, { x: -30, y: 0 }, GENTLE, 100));
				ms += 100;
			}
			expect(grooming.burrs).toHaveLength(0);
			expect(game.state.bonusPoints).toBe(SCORE_PER_BURR);
			expect(game.state.cats[0].happiness).toBeGreaterThan(0);
			return ms;
		});
		expect(taken[1]).toBeLessThan(taken[0]);
	});

	it('lets the keyboard work the burrs out too', () => {
		const { state } = setup();
		state.cats[0].grooming.burrs = [{ x: 0, y: 12, left: BURR_RUB }];
		let events: RitualEvent[] = [];
		for (let i = 0; i < 60; i++) events = events.concat(nudgePet(state, 0));
		expect(count(events, 'burr')).toBe(1);
	});

	it('puts a cat into bliss on its favourite spot, and bliss keeps it calm', () => {
		const game = setup();
		const { state, random } = game;
		const cat = state.cats[0];
		cat.profile = { ...cat.profile, personality: 'skittish' };
		cat.grooming.burrs = [];
		const events = rub(game, 0, SPOTS[cat.grooming.spot], GENTLE, BLISS_MS + 700);
		expect(count(events, 'bliss')).toBe(1);
		expect(cat.grooming.calmMs).toBeGreaterThan(BLISS_CALM_MS - 1000);
		endPet(state, 0);

		const mood = cat.mood;
		state.eventBag = ['thunder'];
		state.nextEventMs = OMEN_MS;
		run(state, random, OMEN_MS + 100);
		expect(state.event?.kind).toBe('thunder');
		expect(cat.motion).toBeNull();
		expect(cat.mood).toBeGreaterThan(mood - 0.1);
	});

	it('makes a cat hiss when it is rubbed wildly', () => {
		const game = setup();
		const events = rub(game, 0, { x: -60, y: -60 }, BRUSH_MAX_SPEED * 2.5, RUFFLE_MS * 2);
		expect(count(events, 'ruffled')).toBeGreaterThan(0);
		expect(game.state.cats[0].motion?.kind).toBe('hiss');
	});
});

describe('answering the room', () => {
	const omen = (state: RitualState, kind: RoomEvent) => {
		state.omen = { kind, remainingMs: OMEN_MS };
		state.nextEventMs = OMEN_MS;
	};

	it.each(['draft', 'creak'] as const)('keeps a %s out with a tap in time', (kind) => {
		const { state, random } = setup();
		omen(state, kind);
		const events = answerRoom(state, wardPlace(kind)!, random);
		expect(events).toMatchObject([{ type: 'warded', event: kind }]);
		expect(state.bonusPoints).toBe(SCORE_PER_WARD);
		run(state, random, OMEN_MS + 200);
		expect(state.event).toBeNull();
	});

	it('does nothing for a tap elsewhere or an omen without a place', () => {
		const { state, random } = setup();
		omen(state, 'thunder');
		expect(answerRoom(state, wardPlace('draft')!, random)).toEqual([]);
		omen(state, 'draft');
		expect(answerRoom(state, { x: 500, y: 510 }, random)).toEqual([]);
		expect(state.omen).not.toBeNull();
	});

	it('lets the laser dot be caught until it gives up', () => {
		const { state, random } = setup();
		state.event = { kind: 'laser', durationMs: 5000, remainingMs: 5000 };
		for (let i = 0; i < LASER_CATCHES; i++) {
			const dot = laserPoint((5000 - state.event!.remainingMs) / 5000);
			expect(count(answerRoom(state, dot, random), 'laser-caught')).toBe(1);
			// Straight away it cannot be caught again
			expect(answerRoom(state, dot, random)).toEqual([]);
			run(state, random, LASER_CATCH_GAP_MS + STEP);
		}
		expect(state.event).toBeNull();
		expect(state.bonusPoints).toBe(LASER_CATCHES * SCORE_PER_CATCH);
	});
});

describe('wisps', () => {
	it('stay away on the first night', () => {
		const { state, random } = setup();
		expect(count(run(state, random, WISP_FIRST_MS * 4), 'wisp')).toBe(0);
	});

	it('blow out the candle they are after, unless they are banished', () => {
		const { state, random } = setup({ night: 2, charms: [] });
		run(state, random, WISP_FIRST_MS + STEP);
		expect(state.wisps).toHaveLength(1);
		const [wisp] = state.wisps;
		run(state, random, WISP_TRAVEL_MS);
		expect(state.candles[wisp.candle].lit).toBe(false);

		const other = setup({ night: 2, charms: [] });
		run(other.state, other.random, WISP_FIRST_MS + 1000);
		const target = other.state.wisps[0];
		const events = answerRoom(other.state, wispPosition(target), other.random);
		expect(count(events, 'wisp-banished')).toBe(1);
		expect(other.state.wisps).toHaveLength(0);
		expect(other.state.bonusPoints).toBe(SCORE_PER_WISP);
		expect(other.state.candles.every((candle) => candle.lit)).toBe(true);
	});

	it('arrive at the candle', () => {
		const wisp = { id: 3, candle: 1, from: { x: 100, y: 100 }, ageMs: WISP_TRAVEL_MS };
		const at = wispPosition(wisp);
		expect(at.x).toBeCloseTo(candlePosition(1).x);
		expect(at.y).toBeCloseTo(candlePosition(1).y);
	});
});

describe('the run of nights', () => {
	it('gets more restless and pays more each night', () => {
		for (let night = 1; night < 12; night++) {
			expect(nightEventGap(night + 1)).toBeLessThanOrEqual(nightEventGap(night));
			expect(nightScoreFactor(night + 1)).toBeGreaterThan(nightScoreFactor(night));
		}
		expect(nightEventGap(50)).toBe(NIGHT_EVENT_GAP_MIN);
	});

	it('carries lives over, heals after a clean night and grows with the ninth life', () => {
		expect(nextLives(2, STARTING_LIVES, 1, null)).toEqual({ lives: 2, maxLives: STARTING_LIVES });
		expect(nextLives(2, STARTING_LIVES, 0, null).lives).toBe(3);
		expect(nextLives(STARTING_LIVES, STARTING_LIVES, 0, 'bell').lives).toBe(STARTING_LIVES);
		expect(nextLives(1, STARTING_LIVES, 2, 'ninth')).toEqual({
			lives: 2,
			maxLives: STARTING_LIVES + 1
		});
		const { state } = setup({ night: 3, charms: [], lives: 1, maxLives: 4 });
		expect([state.lives, state.maxLives]).toEqual([1, 4]);
	});

	it('offers charms the player does not have, and the ninth life again and again', () => {
		const random = createRandom(4);
		for (let i = 0; i < 30; i++) {
			const offers = offerCharms(['brush', 'bell'], random);
			expect(offers).toHaveLength(CHARM_OFFERS);
			expect(new Set(offers).size).toBe(offers.length);
			expect(offers).not.toContain('brush');
			expect(offers).not.toContain('bell');
		}
		expect(offerCharms(CHARMS, random)).toEqual(['ninth']);
	});

	it('puts the charms to work', () => {
		expect(setup({ night: 2, charms: ['catnip'] }).state.treats).toBe(setup().state.treats + 1);
		const eye = setup({ night: 2, charms: ['eye'] }).state;
		expect(eye.cats.filter((cat) => cat.nameShown)).toHaveLength(2);
		const [wax, plain] = [setup({ night: 1, charms: ['wax'] }), setup()];
		for (const { state, random } of [wax, plain]) run(state, random, 5000);
		expect(wax.state.candles[0].fuel).toBeGreaterThan(plain.state.candles[0].fuel);
		const [bell, none] = [setup({ night: 1, charms: ['bell'] }), setup()];
		for (const { state, random } of [bell, none]) {
			state.nextEventMs = OMEN_MS + 500;
			run(state, random, 100);
		}
		expect(bell.state.omen).not.toBeNull();
		expect(none.state.omen).toBeNull();
	});

	it('counts the points picked up along the way even before the star is closed', () => {
		const { state, random } = setup({ night: 2, charms: [] });
		state.omen = { kind: 'draft', remainingMs: OMEN_MS };
		answerRoom(state, wardPlace('draft')!, random);
		expect(scoreOf(state)).toBe(Math.round(SCORE_PER_WARD * nightScoreFactor(2)));
	});
});
