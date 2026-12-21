import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { makeWeapon } from './items';
import {
	applyMe,
	applySnapshot,
	hitRecords,
	hitsAct,
	meOf,
	raidCodec,
	removeMate,
	snapshotOf,
	worldEnd,
	type RaidAct,
	type RaidMe
} from './online';
import { newProfile } from './profile';
import {
	SELF,
	applyMateHits,
	castVote,
	createRaid,
	creditKill,
	newCoop,
	setFiring,
	spawnEnemy,
	stepRaid,
	takeHits,
	takeOver,
	type RaidState
} from './state';

const STEP = 1000 / 60;

function quiet(state: RaidState) {
	state.spawnMs = Infinity;
	state.nextBossMs = Infinity;
	return state;
}

/** A keeper's world and a mirror of it, as two devices in one shared raid would have them */
function pair(mode: 'hunt' | 'boss' | 'defense' = 'hunt') {
	const keeper = quiet(createRaid('sunflower', newProfile().loadout, 1, { mode }));
	keeper.coop = newCoop(false);
	const mirror = quiet(createRaid('sunflower', newProfile().loadout, 1, { mode }));
	mirror.coop = newCoop(true);
	return { keeper, mirror };
}

/** The snapshot as it travels: JSON over the relay, then the codec's checks */
function wire(state: RaidState, you: string) {
	const snap = raidCodec.parseSnap(JSON.parse(JSON.stringify(snapshotOf(state, you))));
	expect(snap).not.toBeNull();
	return snap!;
}

function me(overrides: Partial<RaidMe> = {}): RaidMe {
	return {
		x: 100,
		y: 100,
		aim: 0,
		hp: 100,
		maxHp: 100,
		level: 3,
		kind: 'rifle',
		rarity: 'common',
		moving: false,
		down: false,
		safe: false,
		smoke: false,
		shots: 0,
		...overrides
	};
}

describe('raid codec', () => {
	it('reads only a known map, a shared mode and a whole seed', () => {
		expect(raidCodec.parseInfo({ map: 'arctic', mode: 'defense', seed: 12 })).toEqual({
			map: 'arctic',
			mode: 'defense',
			seed: 12
		});
		expect(raidCodec.parseInfo({ map: 'moon', mode: 'hunt', seed: 1 })).toBeNull();
		expect(raidCodec.parseInfo({ map: 'arctic', mode: 'campaign', seed: 1 })).toBeNull();
		expect(raidCodec.parseInfo({ map: 'arctic', mode: 'hunt', seed: 1.5 })).toBeNull();
	});

	it('round-trips a raider and refuses broken ones', () => {
		const state = createRaid('sunflower', newProfile().loadout, 4);
		const wireMe = JSON.parse(JSON.stringify(meOf(state, 7)));
		const parsed = raidCodec.parseMe(wireMe);
		expect(parsed).toMatchObject({ level: 4, shots: 7, down: false, kind: 'rifle' });
		expect(raidCodec.parseMe({ ...wireMe, x: Infinity })).toBeNull();
		expect(raidCodec.parseMe({ ...wireMe, hp: wireMe.mh + 1 })).toBeNull();
		expect(raidCodec.parseMe({ ...wireMe, w: 'laser' })).toBeNull();
		expect(raidCodec.parseMe({ ...wireMe, n: -1 })).toBeNull();
		expect(raidCodec.parseMe('me')).toBeNull();
	});

	it('checks every act and keeps only the fields loot may have', () => {
		const hits: RaidAct = { t: 'h', n: 3, h: [[5, 120.5, 1, 0, 0]] };
		expect(raidCodec.parseAct(hits)).toEqual(hits);
		expect(raidCodec.parseAct({ t: 'h', n: 0, h: [[5, 1, 0, 0, 0]] })).toBeNull();
		expect(raidCodec.parseAct({ t: 'h', n: 1, h: [[5, -1, 0, 0, 0]] })).toBeNull();
		expect(raidCodec.parseAct({ t: 'h', n: 1, h: Array(65).fill([1, 1, 0, 0, 0]) })).toBeNull();
		expect(raidCodec.parseAct({ t: 'd', e: 4, v: 30 })).toEqual({ t: 'd', e: 4, v: 30 });
		expect(raidCodec.parseAct({ t: 'd', e: 4, v: NaN })).toBeNull();
		expect(raidCodec.parseAct({ t: 'k', a: 'grunt', v: 'mega', p: 9, x: 1, y: 2 })).not.toBeNull();
		expect(raidCodec.parseAct({ t: 'k', a: 'dragon', v: 'mega', p: 9, x: 1, y: 2 })).toBeNull();
		expect(raidCodec.parseAct({ t: 'v', c: 'stay' })).toEqual({ t: 'v', c: 'stay' });
		expect(raidCodec.parseAct({ t: 'v', c: 'maybe' })).toBeNull();
		expect(raidCodec.parseAct({ t: 'x' })).toBeNull();

		const item = { ...makeWeapon('shotgun', 'epic', 3), extra: 'x'.repeat(1000) };
		const loot = raidCodec.parseAct({ t: 'l', d: { type: 'gear', item }, x: 5, y: 6 });
		expect(loot).not.toBeNull();
		expect(JSON.stringify(loot)).not.toContain('extra');
		expect(raidCodec.parseAct({ t: 'l', d: { type: 'gold', amount: 0 }, x: 5, y: 6 })).toBeNull();
		expect(raidCodec.parseAct({ t: 'l', d: { type: 'bomb' }, x: 5, y: 6 })).toBeNull();
	});

	it('refuses snapshots with broken or oversized parts', () => {
		const { keeper } = pair();
		spawnEnemy(keeper, createRandom(1), 'grunt', 'normal', { x: 900, y: 900 });
		const good = JSON.parse(JSON.stringify(snapshotOf(keeper, 'k')));
		expect(raidCodec.parseSnap(good)).not.toBeNull();
		const badEnemy = structuredClone(good);
		badEnemy.e[0][1] = 99;
		expect(raidCodec.parseSnap(badEnemy)).toBeNull();
		const tooMany = structuredClone(good);
		tooMany.e = Array(65).fill(good.e[0]);
		expect(raidCodec.parseSnap(tooMany)).toBeNull();
		const badLoot = structuredClone(good);
		badLoot.l = [{ i: 1, x: 1, y: 1, a: 0, d: { type: 'gold', amount: 'lots' } }];
		expect(raidCodec.parseSnap(badLoot)).toBeNull();
		expect(raidCodec.parseSnap({ ...good, o: 3 })).toBeNull();
	});

	it('keeps a crowded world well below the relay frame limit', () => {
		const { keeper } = pair('defense');
		const random = createRandom(5);
		for (let i = 0; i < 48; i++) {
			const enemy = spawnEnemy(keeper, random, i % 7 === 0 ? 'boss' : 'grunt', 'mega', {
				x: 300 + (i % 8) * 120,
				y: 300 + Math.floor(i / 8) * 120
			})!;
			enemy.burnMs = 2500;
			enemy.burnDps = 123.4;
		}
		for (let i = 0; i < 100; i++) {
			keeper.enemyBullets.push({
				x: 1234.5,
				y: 987.6,
				vx: -321.7,
				vy: 456.2,
				damage: 12.34,
				lifeMs: 1500,
				big: true
			});
		}
		for (let i = 0; i < 48; i++) {
			keeper.loot.push({
				id: 10_000 + i,
				x: 1500.5,
				y: 1200.5,
				ageMs: 3000,
				drop: { type: 'gear', item: makeWeapon('launcher', 'legendary', 12) }
			});
		}
		const size = JSON.stringify(snapshotOf(keeper, 'abcdefgh12345678')).length;
		expect(size).toBeLessThan(9500);
	});
});

describe('shared raid', () => {
	it('mirrors the keeper’s enemies, shots and loot', () => {
		const { keeper, mirror } = pair();
		const random = createRandom(2);
		const enemy = spawnEnemy(keeper, random, 'heavy', 'super', { x: 900, y: 700 })!;
		keeper.loot.push({ id: 900, x: 1000, y: 600, ageMs: 0, drop: { type: 'gold', amount: 12 } });
		keeper.enemyBullets.push({ x: 1, y: 2, vx: 3, vy: 4, damage: 5, lifeMs: 600, big: false });
		keeper.timeMs = 65_000;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirror.enemies).toHaveLength(1);
		expect(mirror.enemies[0]).toMatchObject({
			id: enemy.id,
			archetype: 'heavy',
			variant: 'super',
			x: Math.round(enemy.x),
			hp: Math.ceil(enemy.hp),
			speed: enemy.speed,
			radius: enemy.radius
		});
		expect(mirror.loot).toHaveLength(1);
		expect(mirror.enemyBullets).toHaveLength(1);
		expect(mirror.timeMs).toBe(65_000);
		expect(mirror.nextId).toBeGreaterThanOrEqual(keeper.nextId);
	});

	it('sends a mirroring player’s damage to the keeper, who credits the kill to them', () => {
		const { keeper, mirror } = pair();
		const random = createRandom(4);
		const { player } = mirror;
		const enemy = spawnEnemy(keeper, random, 'grunt', 'normal', {
			x: player.x + 120,
			y: player.y
		})!;
		enemy.speed = 0;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		setFiring(mirror, true);
		for (let t = 0; t < 3000 && mirror.enemies.length > 0; t += STEP)
			stepRaid(mirror, random, STEP);
		// Shown at once on the mirror, but only the keeper brings it down
		expect(
			mirror.enemies.every((candidate) => candidate.hp <= 0) || mirror.enemies.length === 0
		).toBe(true);
		const batch = takeHits(mirror);
		expect(batch).not.toBeNull();
		const act = raidCodec.parseAct(JSON.parse(JSON.stringify(hitsAct(batch!.seq, batch!.hits))));
		expect(act?.t).toBe('h');
		const xpBefore = keeper.xp;
		applyMateHits(keeper, 'm', batch!.seq, hitRecords(act as Extract<RaidAct, { t: 'h' }>));
		expect(keeper.enemies).toHaveLength(0);
		// The keeper's own player gets nothing for it; the mate gets the kill
		expect(keeper.xp).toBe(xpBefore);
		expect(keeper.kills).toBe(0);
		const kill = keeper.coop!.notes.find((note) => note.type === 'kill');
		expect(kill).toMatchObject({ type: 'kill', to: 'm', archetype: 'grunt' });
		// The same batch again (a resend) lands only once
		const spawned = spawnEnemy(keeper, random, 'grunt', 'normal', { x: 100, y: 100 })!;
		applyMateHits(keeper, 'm', batch!.seq, [
			[spawned.id, { damage: 1e6, crit: false, burnMs: 0, burnDps: 0 }]
		]);
		expect(spawned.hp).toBe(spawned.maxHp);
		if (kill?.type === 'kill') creditKill(mirror, kill);
		expect(mirror.kills).toBe(1);
		expect(mirror.xp).toBeGreaterThan(0);
	});

	it('keeps unconfirmed damage off the mirrored health until the keeper confirms it', () => {
		const { keeper, mirror } = pair();
		const enemy = spawnEnemy(keeper, createRandom(1), 'heavy', 'normal', { x: 900, y: 900 })!;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		const mirrored = mirror.enemies[0];
		mirror.coop!.hits.set(enemy.id, { damage: 50, crit: false, burnMs: 0, burnDps: 0 });
		const batch = takeHits(mirror)!;
		// A snapshot from before the keeper got the hits still shows them taken off
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirrored.hp).toBeCloseTo(Math.ceil(enemy.hp) - 50, 5);
		applyMateHits(keeper, 'm', batch.seq, batch.hits);
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirror.coop!.pending).toHaveLength(0);
		expect(mirrored.hp).toBe(Math.ceil(enemy.hp));
	});

	it('lets enemies hunt a mate and sends the hit to the mate, not the keeper’s player', () => {
		const { keeper } = pair();
		const random = createRandom(9);
		const far = { x: keeper.player.x + 900, y: keeper.player.y };
		applyMe(keeper, me({ x: far.x, y: far.y }), 'm', 'Mate');
		const enemy = spawnEnemy(keeper, random, 'grunt', 'normal', { x: far.x + 30, y: far.y })!;
		enemy.damage = 25;
		const hpBefore = keeper.player.hp;
		for (let t = 0; t < 2000; t += STEP) stepRaid(keeper, random, STEP);
		expect(keeper.player.hp).toBe(hpBefore);
		const hurt = keeper.coop!.notes.filter((note) => note.type === 'hurt');
		expect(hurt.length).toBeGreaterThan(0);
		expect(hurt[0]).toMatchObject({ to: 'm', damage: 25, enemy: enemy.id });
		// A knocked-out mate is left alone
		keeper.coop!.notes = [];
		applyMe(keeper, me({ x: far.x, y: far.y, down: true }), 'm', 'Mate');
		for (let t = 0; t < 2000; t += STEP) stepRaid(keeper, random, STEP);
		expect(keeper.coop!.notes.filter((note) => note.type === 'hurt')).toHaveLength(0);
	});

	it('hands loot to the mate who walks over it first', () => {
		const { keeper } = pair();
		const random = createRandom(3);
		const spot = { x: keeper.player.x + 700, y: keeper.player.y };
		applyMe(keeper, me(spot), 'm', 'Mate');
		keeper.loot.push({ id: 77, ...spot, ageMs: 0, drop: { type: 'gold', amount: 40 } });
		const goldBefore = keeper.gold;
		for (let t = 0; t < 500; t += STEP) stepRaid(keeper, random, STEP);
		expect(keeper.loot).toHaveLength(0);
		expect(keeper.gold).toBe(goldBefore);
		expect(keeper.coop!.notes).toContainEqual(
			expect.objectContaining({ type: 'loot', to: 'm', drop: { type: 'gold', amount: 40 } })
		);
	});

	it('keeps the world going while the keeper’s player is down but mates play on', () => {
		const { keeper } = pair();
		applyMe(keeper, me(), 'm', 'Mate');
		keeper.down = true;
		const before = keeper.timeMs;
		stepRaid(keeper, createRandom(1), STEP);
		expect(keeper.timeMs).toBeGreaterThan(before);
		removeMate(keeper, 'm');
		const frozen = keeper.timeMs;
		stepRaid(keeper, createRandom(1), STEP);
		expect(keeper.timeMs).toBe(frozen);
	});

	it('takes the world over from the last snapshot and runs it on', () => {
		const { keeper, mirror } = pair();
		const random = createRandom(6);
		keeper.spawnMs = 500;
		keeper.timeMs = 30_000;
		const enemy = spawnEnemy(keeper, random, 'grunt', 'normal', {
			x: mirror.player.x + 400,
			y: mirror.player.y
		})!;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		// One enemy this player already brought down, waiting for the old keeper's word
		const doomed = mirror.enemies[0];
		mirror.coop!.hits.set(doomed.id, { damage: doomed.hp, crit: false, burnMs: 0, burnDps: 0 });
		doomed.hp = 0;
		const events = takeOver(mirror);
		expect(mirror.coop!.mirror).toBe(false);
		expect(events.some((event) => event.type === 'kill')).toBe(true);
		expect(mirror.kills).toBe(1);
		expect(mirror.enemies.find((candidate) => candidate.id === enemy.id)).toBeUndefined();
		// The world keeps spawning, with ids that do not clash with the old keeper's
		const idBefore = mirror.nextId;
		for (let t = 0; t < 2000; t += STEP) stepRaid(mirror, random, STEP);
		expect(mirror.enemies.length).toBeGreaterThan(0);
		expect(Math.min(...mirror.enemies.map((candidate) => candidate.id))).toBeGreaterThanOrEqual(
			idBefore
		);
		expect(mirror.timeMs).toBeGreaterThan(30_000);
	});

	it('carries the defense vote across with real ids', () => {
		const { keeper, mirror } = pair('defense');
		applyMe(keeper, me(), 'm', 'Mate');
		expect(keeper.defense!.voters).toEqual([SELF, 'm']);
		keeper.defense!.vote = { ms: 5000, votes: {} };
		castVote(keeper, 'm', 'stay');
		castVote(keeper, SELF, 'leave');
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirror.defense!.voters).toEqual(['k', SELF]);
		expect(mirror.defense!.vote!.votes).toEqual({ k: 'leave', [SELF]: 'stay' });
		removeMate(keeper, 'm');
		expect(keeper.defense!.voters).toEqual([SELF]);
		expect(keeper.defense!.vote!.votes).toEqual({ [SELF]: 'leave' });
	});

	it('ends the mirrored raid only when the world ends, and pays a cashed-out pot to everyone', () => {
		const { keeper, mirror } = pair('defense');
		keeper.defense!.pot.gold = 300;
		keeper.over = true;
		// The keeper's player left: the world goes on for the mates
		expect(worldEnd(keeper)).toBe(0);
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirror.over).toBe(false);
		keeper.defense!.cashedOut = true;
		expect(worldEnd(keeper)).toBe(2);
		const events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirror.over).toBe(true);
		expect(mirror.defense!.cashedOut).toBe(true);
		expect(mirror.gold).toBe(300);
		expect(events.some((event) => event.type === 'cash-out')).toBe(true);
	});

	it('draws new shots of a mate as tracers', () => {
		const { mirror } = pair();
		applyMe(mirror, me({ shots: 4 }), 'k', 'Keeper');
		expect(mirror.coop!.tracers).toHaveLength(0);
		applyMe(mirror, me({ shots: 6 }), 'k', 'Keeper');
		expect(mirror.coop!.tracers).toHaveLength(2);
		expect(mirror.mates[0]).toMatchObject({ id: 'k', name: 'Keeper', tx: 100 });
	});
});
