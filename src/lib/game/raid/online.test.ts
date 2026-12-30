import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { makeArmor, makeWeapon } from './items';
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
import { TORNADO_SPIT_MS, TORNADO_TRAP_MS } from './sandstorm';
import {
	SELF,
	applyMateHits,
	applyMateJam,
	applyMateKnock,
	applyStormAct,
	castVote,
	createRaid,
	creditKill,
	newCoop,
	revive,
	setFiring,
	spawnEnemy,
	stepRaid,
	takeHits,
	takeJams,
	takeKnocks,
	takeOver,
	useSkill,
	type RaidEvent,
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
		vx: 0,
		vy: 0,
		ts: 0,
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
		expect(raidCodec.parseMe({ ...wireMe, vx: Infinity })).toBeNull();
		expect(raidCodec.parseMe({ ...wireMe, vy: 1e9 })).toBeNull();
		expect(raidCodec.parseMe({ ...wireMe, ts: -1 })).toBeNull();
		const noVelocity = { ...wireMe };
		delete noVelocity.vx;
		expect(raidCodec.parseMe(noVelocity)).toBeNull();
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
		expect(raidCodec.parseAct({ t: 'j', e: 4, v: 9 })).toEqual({ t: 'j', e: 4, v: 9 });
		expect(raidCodec.parseAct({ t: 'j', e: 4, v: null })).toEqual({ t: 'j', e: 4, v: null });
		expect(raidCodec.parseAct({ t: 'j', e: 4 })).toBeNull();
		expect(raidCodec.parseAct({ t: 'j', e: -1, v: null })).toBeNull();
		expect(raidCodec.parseAct({ t: 'p', k: 'quake' })).toEqual({ t: 'p', k: 'quake' });
		expect(raidCodec.parseAct({ t: 'p', k: 'revive' })).toEqual({ t: 'p', k: 'revive' });
		expect(raidCodec.parseAct({ t: 'p', k: 'nuke' })).toBeNull();
		const storm = { t: 's', k: 'catch', ms: 6380, x: 10, y: 20, vx: 0, vy: 0 };
		expect(raidCodec.parseAct(storm)).toEqual(storm);
		expect(raidCodec.parseAct({ ...storm, k: 'hold' })).toBeNull();
		expect(raidCodec.parseAct({ ...storm, ms: 0 })).toBeNull();
		expect(raidCodec.parseAct({ ...storm, vx: NaN })).toBeNull();
		expect(raidCodec.parseAct({ t: 'x' })).toBeNull();

		const item = { ...makeWeapon('shotgun', 'epic', 3), extra: 'x'.repeat(1000) };
		const loot = raidCodec.parseAct({ t: 'l', d: { type: 'gear', item }, x: 5, y: 6 });
		expect(loot).not.toBeNull();
		expect(JSON.stringify(loot)).not.toContain('extra');
		expect(raidCodec.parseAct({ t: 'l', d: { type: 'gold', amount: 0 }, x: 5, y: 6 })).toBeNull();
		expect(raidCodec.parseAct({ t: 'l', d: { type: 'bomb' }, x: 5, y: 6 })).toBeNull();
	});

	it('refuses snapshots with broken or oversized parts', () => {
		const { keeper } = pair('defense');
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
		const badWave = structuredClone(good);
		badWave.d.lw = -1;
		expect(raidCodec.parseSnap(badWave)).toBeNull();
		const badVote = structuredClone(good);
		badVote.d.vr = 'x';
		expect(raidCodec.parseSnap(badVote)).toBeNull();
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

	it('delivers wave-cleared and vote-result popups to mirrored players once each', () => {
		const { keeper, mirror } = pair('defense');
		keeper.defense!.lastClearedWave = 1;
		let events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.filter((event) => event.type === 'wave-cleared')).toEqual([
			{ type: 'wave-cleared', wave: 1, vote: false }
		]);
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.some((event) => event.type === 'wave-cleared')).toBe(false);

		keeper.defense!.lastVoteResult = 'stay';
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.filter((event) => event.type === 'vote-result')).toEqual([
			{ type: 'vote-result', choice: 'stay' }
		]);
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.some((event) => event.type === 'vote-result')).toBe(false);

		// A new vote clears the old result, so the same outcome can be announced again
		keeper.defense!.lastVoteResult = null;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		keeper.defense!.lastVoteResult = 'stay';
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.filter((event) => event.type === 'vote-result')).toHaveLength(1);

		keeper.defense!.wave = 5;
		keeper.defense!.lastClearedWave = 5;
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(events.filter((event) => event.type === 'wave-cleared')).toEqual([
			{ type: 'wave-cleared', wave: 2, vote: false },
			{ type: 'wave-cleared', wave: 3, vote: false },
			{ type: 'wave-cleared', wave: 4, vote: false },
			{ type: 'wave-cleared', wave: 5, vote: true }
		]);

		keeper.defense!.lastVoteResult = 'leave';
		keeper.defense!.cashedOut = true;
		keeper.over = true;
		events = applySnapshot(mirror, wire(keeper, 'k'), 'm');
		const types = events.map((event) => event.type);
		expect(types).toContain('vote-result');
		expect(types).toContain('cash-out');
		expect(types.indexOf('vote-result')).toBeLessThan(types.indexOf('cash-out'));
	});

	it('lets a mirroring player’s jammer helmet trigger through the keeper', () => {
		const { keeper, mirror } = pair();
		mirror.loadout.helmet = makeArmor('helmet', 'rare', 1, 'jammer');
		const random = createRandom(11);
		const at = { x: mirror.player.x + 80, y: mirror.player.y };
		const drone = spawnEnemy(keeper, random, 'drone', 'normal', at)!;
		drone.speed = 0;
		const grunt = spawnEnemy(keeper, random, 'grunt', 'normal', {
			x: at.x + 40,
			y: at.y
		})!;
		grunt.speed = 0;
		applyMe(keeper, me({ x: mirror.player.x, y: mirror.player.y }), 'm', 'Mate');
		applySnapshot(mirror, wire(keeper, 'k'), 'm');

		const events: RaidEvent[] = [];
		for (let t = 0; t < 200 && mirror.coop!.jams.length === 0; t += STEP)
			events.push(...stepRaid(mirror, random, STEP));
		expect(events.some((event) => event.type === 'jammed')).toBe(true);
		const [jam] = takeJams(mirror);
		expect(jam).toEqual({ e: drone.id, v: grunt.id });
		const act = raidCodec.parseAct(JSON.parse(JSON.stringify({ t: 'j', ...jam })));
		expect(act).not.toBeNull();
		const parsed = act as Extract<RaidAct, { t: 'j' }>;
		expect(applyMateJam(keeper, 'm', parsed.e, parsed.v, random)).toContainEqual({
			type: 'jammed',
			x: keeper.enemies.find((enemy) => enemy.id === drone.id)!.x,
			y: keeper.enemies.find((enemy) => enemy.id === drone.id)!.y
		});
		const keeperDrone = keeper.enemies.find((enemy) => enemy.id === drone.id)!;
		expect(keeperDrone.jammed).toBe(true);
		expect(keeperDrone.jamTargetId).toBe(grunt.id);

		const mirroredDrone = mirror.enemies.find((enemy) => enemy.id === drone.id)!;
		mirroredDrone.jammed = false;
		mirroredDrone.jamTargetId = null;
		mirroredDrone.jamMs = 0;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		expect(mirroredDrone.jammed).toBe(true);
		expect(mirroredDrone.jamTargetId).toBe(grunt.id);

		// Cooldown, range and forged targets are checked by the keeper
		expect(applyMateJam(keeper, 'm', drone.id, null, random)).toEqual([]);
		const fresh = pair();
		applyMe(fresh.keeper, me({ x: 500, y: 500 }), 'm', 'Mate');
		const farDrone = spawnEnemy(fresh.keeper, random, 'drone', 'normal', {
			x: 900,
			y: 500
		})!;
		expect(applyMateJam(fresh.keeper, 'm', farDrone.id, null, random)).toEqual([]);
		const nearDrone = spawnEnemy(fresh.keeper, random, 'drone', 'normal', {
			x: 540,
			y: 500
		})!;
		const farGrunt = spawnEnemy(fresh.keeper, random, 'grunt', 'normal', {
			x: 1200,
			y: 500
		})!;
		expect(applyMateJam(fresh.keeper, 'm', nearDrone.id, farGrunt.id, random)).toEqual([]);
		expect(applyMateJam(fresh.keeper, 'm', nearDrone.id, 999_999, random)).toEqual([]);
		expect(applyMateJam(fresh.keeper, 'm', farGrunt.id, null, random)).toEqual([]);
		expect(applyMateJam(fresh.keeper, 'ghost', nearDrone.id, null, random)).toEqual([]);
	});

	it('catches a mate in a dust devil and stuns and throws their mirror', () => {
		const keeper = quiet(createRaid('strait', newProfile().loadout, 1));
		keeper.coop = newCoop(false);
		const mirror = quiet(createRaid('strait', newProfile().loadout, 1));
		mirror.coop = newCoop(true);
		const random = createRandom(17);
		const tx = Math.min(keeper.map.width - 160, keeper.player.x + 500);
		const ty = Math.min(keeper.map.height - 160, keeper.player.y + 100);
		keeper.tornadoes.push({
			id: 500,
			x: tx,
			y: ty,
			vx: 0,
			vy: 0,
			ageMs: 0,
			restMs: 0,
			captives: []
		});
		applyMe(keeper, me({ x: tx, y: ty }), 'm', 'Mate');
		const grunt = spawnEnemy(keeper, random, 'grunt', 'normal', {
			x: Math.max(60, tx - 400),
			y: Math.max(60, ty - 300)
		})!;
		grunt.speed = 0;
		const gruntBefore = { x: grunt.x, y: grunt.y, hp: grunt.hp };
		const mirrorStart = { x: mirror.player.x, y: mirror.player.y };

		let sawCaptive = false;
		let sawCatch = false;
		let sawSpit = false;
		let sawFlung = false;
		const deliverNotes = () => {
			for (const note of keeper.coop!.notes) {
				if (note.type !== 'storm') continue;
				const act = raidCodec.parseAct(
					JSON.parse(
						JSON.stringify({
							t: 's',
							k: note.kind,
							ms: note.ms,
							x: note.x,
							y: note.y,
							vx: note.vx,
							vy: note.vy
						})
					)
				);
				expect(act).not.toBeNull();
				const events = applyStormAct(mirror, act as Extract<RaidAct, { t: 's' }>);
				if (note.kind === 'catch') {
					sawCatch = true;
					expect(mirror.player.stunMs).toBeGreaterThan(0);
					expect(events.some((event) => event.type === 'tornado-catch')).toBe(true);
				} else {
					sawSpit = true;
					sawFlung = mirror.flung.length > 0;
					expect(events.some((event) => event.type === 'tornado-spit')).toBe(true);
				}
			}
			keeper.coop!.notes = [];
		};
		for (let t = 0; t < TORNADO_TRAP_MS + TORNADO_SPIT_MS + 500; t += STEP) {
			stepRaid(keeper, random, STEP);
			if (
				keeper.tornadoes.some((tornado) =>
					tornado.captives.some(
						(captive) => typeof captive.target === 'object' && captive.target.mate === 'm'
					)
				)
			)
				sawCaptive = true;
			deliverNotes();
			stepRaid(mirror, random, STEP);
		}
		expect(sawCaptive).toBe(true);
		expect(sawCatch).toBe(true);
		expect(sawSpit).toBe(true);
		expect(sawFlung).toBe(true);
		expect(mirror.player.stunMs).toBe(0);
		expect(
			Math.hypot(mirror.player.x - mirrorStart.x, mirror.player.y - mirrorStart.y)
		).toBeGreaterThan(10);
		expect(grunt.hp).toBe(gruntBefore.hp);
		expect(Math.hypot(grunt.x - gruntBefore.x, grunt.y - gruntBefore.y)).toBeLessThan(1);
	});

	it('applies a mirroring player’s quake and revive knockback on the keeper', () => {
		const loadout = newProfile().loadout;
		loadout.primary = makeWeapon('hammer');
		const keeper = quiet(createRaid('sunflower', loadout, 1));
		keeper.coop = newCoop(false);
		const mirror = quiet(createRaid('sunflower', loadout, 1));
		mirror.coop = newCoop(true);
		const random = createRandom(19);
		const { x, y } = mirror.player;
		applyMe(keeper, me({ x, y }), 'm', 'Mate');
		const grunt = spawnEnemy(keeper, random, 'grunt', 'normal', { x: x + 60, y })!;
		grunt.speed = 0;
		grunt.hp = grunt.maxHp = 1e6;
		const boss = spawnEnemy(keeper, random, 'boss', 'normal', { x: x - 60, y })!;
		boss.speed = 0;
		boss.hp = boss.maxHp = 1e6;
		applySnapshot(mirror, wire(keeper, 'k'), 'm');

		const bossBefore = { x: boss.x, y: boss.y };
		useSkill(mirror, 0);
		expect(takeKnocks(mirror)).toEqual(['quake']);
		const quakeAct = raidCodec.parseAct({ t: 'p', k: 'quake' });
		expect(quakeAct).toEqual({ t: 'p', k: 'quake' });
		applyMateKnock(keeper, 'm', (quakeAct as Extract<RaidAct, { t: 'p' }>).k);
		expect(Math.hypot(grunt.x - x, grunt.y - y)).toBeGreaterThan(120);
		expect(boss.x).toBeCloseTo(bossBefore.x, 3);
		expect(boss.y).toBeCloseTo(bossBefore.y, 3);
		applySnapshot(mirror, wire(keeper, 'k'), 'm');
		const goal = mirror.coop!.glide.get(grunt.id)!;
		expect(goal.x).toBeCloseTo(Math.round(grunt.x), 0);
		expect(goal.y).toBeCloseTo(Math.round(grunt.y), 0);

		// Revive blast pushes non-bosses too, and leaves the boss alone
		const gruntBeforeRevive = { x: grunt.x, y: grunt.y };
		mirror.down = true;
		mirror.revivesLeft = 1;
		const revived = revive(mirror);
		expect(revived.some((event) => event.type === 'revive')).toBe(true);
		expect(takeKnocks(mirror)).toEqual(['revive']);
		const reviveAct = raidCodec.parseAct({ t: 'p', k: 'revive' });
		expect(reviveAct).toEqual({ t: 'p', k: 'revive' });
		applyMateKnock(keeper, 'm', (reviveAct as Extract<RaidAct, { t: 'p' }>).k);
		expect(
			Math.hypot(grunt.x - gruntBeforeRevive.x, grunt.y - gruntBeforeRevive.y)
		).toBeGreaterThan(10);
		expect(boss.x).toBeCloseTo(bossBefore.x, 3);
		expect(boss.y).toBeCloseTo(bossBefore.y, 3);

		// Forged knock acts are ignored, and shoves stay inside the map
		expect(applyMateKnock(keeper, 'ghost', 'quake')).toEqual([]);
		applyMe(keeper, me({ x: keeper.map.width - 40, y: keeper.map.height - 40 }), 'm', 'Mate');
		grunt.x = keeper.map.width - 10;
		grunt.y = keeper.map.height - 10;
		applyMateKnock(keeper, 'm', 'quake');
		expect(grunt.x).toBeLessThanOrEqual(keeper.map.width);
		expect(grunt.y).toBeLessThanOrEqual(keeper.map.height);
		expect(grunt.x).toBeGreaterThanOrEqual(0);
		expect(grunt.y).toBeGreaterThanOrEqual(0);
	});

	it('extrapolates a moving mate briefly so keeper hits land, bounded and grace-aware', () => {
		const { keeper } = pair();
		const random = createRandom(21);
		const x0 = Math.min(keeper.map.width - 100, keeper.player.x + 150);
		const y0 = keeper.player.y;
		applyMe(keeper, me({ x: x0, y: y0, vx: 0, vy: 200, ts: keeper.timeMs }), 'm', 'Mate');
		const mate = keeper.mates[0];
		expect(mate.y).toBe(y0);
		// A bullet flying across the spot the mate will reach by extrapolating their velocity
		keeper.enemyBullets.push({
			x: x0 - 120,
			y: y0 + 40,
			vx: 300,
			vy: 0,
			damage: 25,
			lifeMs: 1000,
			big: false
		});
		for (let t = 0; t < 500; t += STEP) stepRaid(keeper, random, STEP);
		expect(mate.y).toBeGreaterThan(y0 + 30);
		const hurt = keeper.coop!.notes.filter((note) => note.type === 'hurt');
		expect(hurt.length).toBeGreaterThan(0);
		expect(hurt[0]).toMatchObject({ to: 'm', damage: 25 });

		// Grace still blocks a second hit right after, and a safe mate is never hit
		keeper.coop!.notes = [];
		keeper.enemyBullets.push({
			x: mate.x,
			y: mate.y,
			vx: 0,
			vy: 0,
			damage: 25,
			lifeMs: 500,
			big: false
		});
		for (let t = 0; t < STEP * 2; t += STEP) stepRaid(keeper, random, STEP);
		expect(keeper.coop!.notes.filter((note) => note.type === 'hurt')).toHaveLength(0);
		mate.graceMs = 0;
		applyMe(keeper, me({ x: mate.tx, y: mate.ty, safe: true, ts: keeper.timeMs }), 'm', 'Mate');
		keeper.enemyBullets.push({
			x: mate.x,
			y: mate.y,
			vx: 0,
			vy: 0,
			damage: 25,
			lifeMs: 500,
			big: false
		});
		for (let t = 0; t < STEP * 2; t += STEP) stepRaid(keeper, random, STEP);
		expect(keeper.coop!.notes.filter((note) => note.type === 'hurt')).toHaveLength(0);

		// Extrapolation never leaves the map, even with a huge velocity
		applyMe(
			keeper,
			me({
				x: keeper.map.width - 5,
				y: keeper.map.height - 5,
				vx: 5000,
				vy: 5000,
				ts: keeper.timeMs
			}),
			'edge',
			'Edge'
		);
		applyMe(
			keeper,
			me({ x: 5, y: 5, vx: -5000, vy: -5000, ts: keeper.timeMs }),
			'corner',
			'Corner'
		);
		for (let t = 0; t < 500; t += STEP) stepRaid(keeper, random, STEP);
		const edge = keeper.mates.find((candidate) => candidate.id === 'edge')!;
		const corner = keeper.mates.find((candidate) => candidate.id === 'corner')!;
		expect(edge.x).toBeLessThanOrEqual(keeper.map.width);
		expect(edge.y).toBeLessThanOrEqual(keeper.map.height);
		expect(corner.x).toBeGreaterThanOrEqual(0);
		expect(corner.y).toBeGreaterThanOrEqual(0);
	});
});
