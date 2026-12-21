import { describe, expect, it } from 'vitest';
import type { CoopLink } from '#lib/game/coop/session.svelte.js';
import { spawnEnemy } from '#lib/game/raid/state.js';
import { createRandom } from '#lib/game/random.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { RaidGame } from './raidGame.svelte';

function memoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

const STEP = 1000 / 60;

/** Two (or more) raid games on one fake squad relay, with a shared clock */
function squadOf(...ids: string[]) {
	// Five minutes into a ten-minute window: no live event running
	let clock = Date.UTC(2026, 9, 24, 12, 5);
	const handlers = new Map<string, (payload: unknown, from: string) => void>();
	const link = (id: string): CoopLink => ({
		you: () => id,
		relay(payload) {
			const copy = JSON.parse(JSON.stringify(payload));
			for (const [other, handler] of handlers) if (other !== id) handler(copy, id);
			return true;
		},
		onRelay(handler) {
			handlers.set(id, handler);
			return () => handlers.delete(id);
		},
		nameOf: (other) => `Agent ${other}`
	});
	const games = ids.map((id) => {
		const store = createStore(memoryStorage());
		const game = new RaidGame({
			store: () => store,
			seed: () => 7,
			now: () => clock,
			level: () => 1,
			link: link(id)
		});
		game.openSquad();
		return game;
	});
	const run = (ms: number) => {
		for (let t = 0; t < ms; t += STEP) {
			clock += STEP;
			for (const game of games) game.update(STEP);
		}
	};
	return { games, run };
}

/** Starts a quiet hunt with one enemy far off, and lets a mate join it */
function sharedHunt() {
	const { games, run } = squadOf('a', 'b');
	const [keeper, mate] = games;
	keeper.start('sunflower', 'hunt');
	keeper.state.spawnMs = Infinity;
	keeper.state.nextBossMs = Infinity;
	const { player } = keeper.state;
	const enemy = spawnEnemy(keeper.state, createRandom(1), 'heavy', 'normal', {
		x: player.x + 700,
		y: player.y + 300
	})!;
	enemy.speed = 0;
	run(200);
	const offer = mate.coop.bestOffer();
	expect(offer?.info).toMatchObject({ map: 'sunflower', mode: 'hunt' });
	mate.join(offer!);
	run(600);
	return { keeper, mate, enemy, run };
}

describe('RaidGame squad play', () => {
	it('offers a running raid to mates and mirrors its world after they join', () => {
		const { keeper, mate, enemy } = sharedHunt();
		expect(mate.status).toBe('playing');
		expect(mate.coop.keeper).toBe('a');
		expect(mate.state.coop?.mirror).toBe(true);
		expect(mate.state.enemies.map((candidate) => candidate.id)).toEqual([enemy.id]);
		// Both see each other, by name
		expect(keeper.state.mates).toMatchObject([{ id: 'b', name: 'Agent b' }]);
		expect(mate.state.mates).toMatchObject([{ id: 'a', name: 'Agent a' }]);
		expect(keeper.worldLive).toBe(true);
		expect(mate.mateNames).toEqual(['Agent a']);
	});

	it('keeps the shared world running while a player pauses', () => {
		const { keeper, run } = sharedHunt();
		keeper.pause();
		const before = keeper.state.timeMs;
		run(500);
		expect(keeper.status).toBe('paused');
		expect(keeper.state.timeMs).toBeGreaterThan(before + 400);
	});

	it('lets the mate carry the world on when the keeper leaves', () => {
		const { keeper, mate, enemy, run } = sharedHunt();
		keeper.leave();
		expect(keeper.status).toBe('over');
		run(200);
		expect(mate.status).toBe('playing');
		expect(mate.coop.keeping).toBe(true);
		expect(mate.state.coop?.mirror).toBe(false);
		expect(mate.state.mates).toHaveLength(0);
		expect(mate.state.enemies.map((candidate) => candidate.id)).toEqual([enemy.id]);
		const time = mate.state.timeMs;
		run(300);
		expect(mate.state.timeMs).toBeGreaterThan(time);
	});

	it('credits the mate with the enemies they bring down', () => {
		const { keeper, mate, enemy, run } = sharedHunt();
		// The mate's shots bring the enemy down; the keeper settles it and sends the kill back
		mate.state.player.x = enemy.x - 90;
		mate.state.player.y = enemy.y;
		mate.state.player.hp = 1e6;
		mate.state.player.maxHp = 1e6;
		mate.attack(true);
		for (let i = 0; i < 40 && mate.state.kills === 0; i++) run(250);
		expect(mate.state.kills).toBe(1);
		expect(keeper.state.kills).toBe(0);
		expect(keeper.state.enemies).toHaveLength(0);
	});
});
