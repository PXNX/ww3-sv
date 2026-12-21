import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { CARD_IDS, MUTATIONS, REGIONS } from './cards.js';
import {
	CLAIM_TTL_MS,
	GROVE_COOP_VERSION,
	MAX_SNAP_SPAWNS,
	applySnap,
	claimSpawn,
	expireClaims,
	fieldSignature,
	meOf,
	parseAct,
	parseInfo,
	parseMe,
	parseSnap,
	releaseClaimsOf,
	resolveAct,
	snapOf,
	takeClaimed,
	type GroveSnap
} from './online.js';
import {
	JACKET_BUFF_MS,
	JACKET_EVERY_MS,
	WORLD_WIDTH,
	createWorld,
	enterCave,
	nearSpawn,
	stepWorld,
	type WorldState
} from './world.js';
import { ZERO_UPGRADES } from './state.js';

/** What goes over the relay: plain JSON */
const wire = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

function world(seed = 7): WorldState {
	return createWorld(createRandom(seed));
}

/** A mate's world, mirrored from the keeper's snapshot with the whole field */
function mirrorOf(keeper: WorldState): WorldState {
	const mate = world(99);
	mate.spawns = [];
	const snap = parseSnap(wire(snapOf(keeper, true)));
	expect(snap).not.toBeNull();
	applySnap(mate, snap!);
	return mate;
}

describe('the grove co-op payloads', () => {
	it('only shares a world with the same version', () => {
		expect(parseInfo({ v: GROVE_COOP_VERSION })).toEqual({ v: GROVE_COOP_VERSION });
		expect(parseInfo({ v: GROVE_COOP_VERSION + 1 })).toBeNull();
		expect(parseInfo(null)).toBeNull();
	});

	it('reads a mate avatar and refuses anything off the map or malformed', () => {
		const keeper = world();
		const me = wire(
			meOf(keeper, keeper.player, 7, { shirt: '#123456', skin: '#fff', hair: '#000' })
		);
		expect(parseMe(me)).toEqual(me);
		const base = me as Record<string, unknown>;
		expect(parseMe({ ...base, x: WORLD_WIDTH + 1 })).toBeNull();
		expect(parseMe({ ...base, y: Number.NaN })).toBeNull();
		expect(parseMe({ ...base, lv: 0 })).toBeNull();
		expect(parseMe({ ...base, lv: 2.5 })).toBeNull();
		expect(parseMe({ ...base, m: 2 })).toBeNull();
		expect(parseMe({ ...base, c: ['red', '#fff', '#000'] })).toBeNull();
		expect(parseMe({ ...base, c: ['#fff', '#fff'] })).toBeNull();
	});

	it('reads only known acts with sane card ids', () => {
		expect(parseAct({ t: 'claim', id: 4 })).toEqual({ t: 'claim', id: 4 });
		expect(parseAct({ t: 'take', id: 4, extra: 1 })).toEqual({ t: 'take', id: 4 });
		expect(parseAct({ t: 'buff' })).toEqual({ t: 'buff' });
		expect(parseAct({ t: 'claim', id: -4 })).toBeNull();
		expect(parseAct({ t: 'claim', id: 1.5 })).toBeNull();
		expect(parseAct({ t: 'claim' })).toBeNull();
		expect(parseAct({ t: 'steal', id: 1 })).toBeNull();
		expect(parseAct('claim')).toBeNull();
	});

	it('round-trips a snapshot and refuses a broken one', () => {
		const keeper = world();
		const snap = snapOf(keeper, true);
		expect(parseSnap(wire(snap))).toEqual(wire(snap));
		const base = wire(snap) as GroveSnap;
		expect(parseSnap({ ...base, w: 3 })).toBeNull();
		expect(parseSnap({ ...base, c: -1 })).toBeNull();
		expect(parseSnap({ ...base, j: [1, 2] })).toBeNull();
		expect(parseSnap({ ...base, s: [[1, CARD_IDS.length, -1, 0, 10, 10, 0]] })).toBeNull();
		expect(parseSnap({ ...base, s: [[1, 0, MUTATIONS.length, 0, 10, 10, 0]] })).toBeNull();
		expect(parseSnap({ ...base, s: [[1, 0, -1, REGIONS.length, 10, 10, 0]] })).toBeNull();
		expect(parseSnap({ ...base, s: [[1, 0, -1, 0, -5, 10, 0]] })).toBeNull();
		const flood = Array.from({ length: MAX_SNAP_SPAWNS + 1 }, (_, i) => [i + 1, 0, -1, 0, 9, 9, 0]);
		expect(parseSnap({ ...base, s: flood })).toBeNull();
		expect(parseSnap({ ...base, k: [[1, '']] })).toBeNull();
		// Without the field the rest still reads
		const { s: _s, k: _k, ...light } = base;
		expect(parseSnap(light)?.s).toBeUndefined();
	});

	it('keeps a full field well under the relay frame limit', () => {
		const keeper = world();
		const upgrades = { ...ZERO_UPGRADES, scanner: 5 };
		const random = createRandom(3);
		// Grow every region to its cap, with the scanner at its best
		for (let i = 0; i < 4000; i++) stepWorld(keeper, 50, random, upgrades);
		const size = JSON.stringify(snapOf(keeper, true)).length;
		expect(keeper.spawns.length).toBeGreaterThan(80);
		expect(size).toBeLessThan(8 * 1024);
	});
});

describe('the shared grove', () => {
	it('mirrors the keeper field, the sky and the jacket', () => {
		const keeper = world();
		keeper.jacket = { x: 900, y: 1800, leftMs: 2000 };
		keeper.weather = 'fog';
		const mate = mirrorOf(keeper);
		expect(mate.spawns.map((spawn) => [spawn.id, spawn.card, spawn.region])).toEqual(
			keeper.spawns.map((spawn) => [spawn.id, spawn.card, spawn.region])
		);
		expect(mate.weather).toBe('fog');
		expect(mate.jacket).toEqual({ x: 900, y: 1800, leftMs: 2000 });
		expect(mate.nextId).toBe(keeper.nextId);
	});

	it('keeps the mate own cave and the pop-in time of cards already seen', () => {
		const keeper = world();
		const mate = mirrorOf(keeper);
		enterCave(mate, 0, createRandom(5));
		const cave = mate.spawns.filter((spawn) => spawn.underground);
		expect(cave.length).toBeGreaterThan(0);
		// Cave ids are negative, so they never meet the shared field's
		expect(cave.every((spawn) => spawn.id < 0)).toBe(true);
		const born = mate.spawns[0]!.bornMs;
		mate.elapsedMs += 5000;
		applySnap(mate, parseSnap(wire(snapOf(keeper, true)))!);
		expect(mate.spawns[0]!.bornMs).toBe(born);
		expect(mate.spawns.filter((spawn) => spawn.underground)).toEqual(cave);
	});

	it('a light snapshot leaves the mirrored field alone', () => {
		const keeper = world();
		const mate = mirrorOf(keeper);
		const before = mate.spawns.length;
		keeper.spawns.pop();
		applySnap(mate, parseSnap(wire(snapOf(keeper, false)))!);
		expect(mate.spawns.length).toBe(before);
	});

	it('lets the keeper grant a mate claim, and the take removes the card', () => {
		const keeper = world();
		const spawn = keeper.spawns[0]!;
		const outcome = resolveAct(keeper, { t: 'claim', id: spawn.id }, 'mate');
		expect(outcome.replies).toEqual([{ act: { t: 'grant', id: spawn.id }, to: 'mate' }]);
		expect(spawn.claimedBy).toBe('mate');
		// The keeper cannot take it from under the mate
		expect(
			nearSpawn({ ...keeper, player: { ...keeper.player, x: spawn.x, y: spawn.y } }, 'me')
		).not.toBe(spawn);
		resolveAct(keeper, { t: 'take', id: spawn.id }, 'mate');
		expect(keeper.spawns.some((entry) => entry.id === spawn.id)).toBe(false);
	});

	it('gives a contested card to whoever claimed it first', () => {
		const keeper = world();
		const id = keeper.spawns[0]!.id;
		expect(claimSpawn(keeper, id, 'keeper')).toBe(true);
		expect(resolveAct(keeper, { t: 'claim', id }, 'mate').replies).toEqual([
			{ act: { t: 'deny', id }, to: 'mate' }
		]);
		// Nor can the mate take it
		expect(takeClaimed(keeper, id, 'mate')).toBeNull();
		expect(keeper.spawns.some((entry) => entry.id === id)).toBe(true);
		// A card already taken is denied too
		expect(takeClaimed(keeper, id, 'keeper')?.id).toBe(id);
		expect(resolveAct(keeper, { t: 'claim', id }, 'mate').replies[0]!.act.t).toBe('deny');
	});

	it('frees the cards of a player who dropped them, left, or forgot them', () => {
		const keeper = world();
		const [a, b, c] = keeper.spawns;
		claimSpawn(keeper, a!.id, 'mate');
		resolveAct(keeper, { t: 'drop', id: a!.id }, 'other');
		expect(a!.claimedBy).toBe('mate');
		resolveAct(keeper, { t: 'drop', id: a!.id }, 'mate');
		expect(a!.claimedBy).toBeUndefined();

		claimSpawn(keeper, b!.id, 'mate');
		releaseClaimsOf(keeper, 'mate');
		expect(b!.claimedBy).toBeUndefined();

		claimSpawn(keeper, c!.id, 'mate');
		keeper.elapsedMs += CLAIM_TTL_MS + 1;
		expireClaims(keeper);
		expect(c!.claimedBy).toBeUndefined();
	});

	it('buffs the whole match once when a mate reaches the jacket', () => {
		const keeper = world();
		keeper.jacket = { x: 100, y: 100, leftMs: 5000 };
		const first = resolveAct(keeper, { t: 'jacket' }, 'mate');
		expect(first.jacket).toBe(true);
		expect(first.replies).toEqual([{ act: { t: 'buff' } }]);
		expect(keeper.buffMs).toBe(JACKET_BUFF_MS);
		expect(keeper.jacket).toBeNull();
		expect(keeper.jacketCooldownMs).toBe(JACKET_EVERY_MS);
		// A second mate a moment later finds it gone
		expect(resolveAct(keeper, { t: 'jacket' }, 'other').replies).toEqual([]);
	});

	it('a mirror never grows the shared field and only reports reaching the jacket', () => {
		const keeper = world();
		const mate = mirrorOf(keeper);
		mate.jacket = { x: mate.player.x, y: mate.player.y, leftMs: 5000 };
		const count = mate.spawns.length;
		const random = createRandom(4);
		let events: string[] = [];
		for (let i = 0; i < 200; i++)
			events = stepWorld(mate, 50, random, ZERO_UPGRADES, null, {}, 18, true);
		expect(mate.spawns.length).toBe(count);
		expect(events).toContain('jacket-reached');
		expect(mate.jacket).not.toBeNull();
		expect(mate.buffMs).toBe(0);
	});

	it('a mate takes over from the last snapshot and continues the world', () => {
		const keeper = world();
		const [claimed] = keeper.spawns;
		claimSpawn(keeper, claimed!.id, 'mate');
		const mate = mirrorOf(keeper);
		expect(mate.spawns.find((spawn) => spawn.id === claimed!.id)?.claimedBy).toBe('mate');
		expect(fieldSignature(mate)).toBe(fieldSignature(keeper));

		// The keeper is gone: the mate runs the world now and grows new cards with fresh ids
		const random = createRandom(11);
		mate.spawns.splice(1, 5);
		const before = new Set(keeper.spawns.map((spawn) => spawn.id));
		for (let i = 0; i < 200; i++) stepWorld(mate, 50, random, ZERO_UPGRADES, null, {}, 18);
		const grown = mate.spawns.filter((spawn) => !before.has(spawn.id));
		expect(grown.length).toBeGreaterThan(0);
		expect(grown.every((spawn) => spawn.id >= keeper.nextId)).toBe(true);
		// The claim the mate held carries over and still keeps others away
		expect(resolveAct(mate, { t: 'claim', id: claimed!.id }, 'other').replies[0]!.act.t).toBe(
			'deny'
		);
	});
});
