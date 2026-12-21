import { describe, expect, it } from 'vitest';
import type { CoopLink } from '#lib/game/coop/session.svelte.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { GroveGame } from './groveGame.svelte';

function memoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

/** A squad relay between groves in one test, with one clock for all of them */
function squadOf(...ids: string[]) {
	let clock = 1000;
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
		nameOf: (other) => other.toUpperCase()
	});
	const games = ids.map(
		(id, i) =>
			new GroveGame({
				storage: createStore(memoryStorage()),
				seed: () => 11 + i,
				playerLevel: 18,
				coop: link(id),
				now: () => clock
			})
	);
	return {
		games,
		/** Runs every grove for a while, in small frames */
		run(ms: number) {
			for (let t = 0; t < ms; t += 20) {
				clock += 20;
				for (const game of games) game.step(20);
			}
		}
	};
}

/** Two players: "a" keeps a world, "b" joins it */
function joined() {
	const net = squadOf('a', 'b');
	const [a, b] = net.games as [GroveGame, GroveGame];
	a.coopOpen();
	b.coopOpen();
	net.run(200);
	const offer = b.coop.offers.find((entry) => entry.players.includes('a'));
	expect(offer).toBeDefined();
	b.joinMatch(offer!);
	net.run(1200);
	return { net, a, b };
}

/** Puts the player right on a shared card */
function standOn(game: GroveGame, id: number) {
	const spawn = game.world.spawns.find((entry) => entry.id === id)!;
	game.world.player.x = spawn.x;
	game.world.player.y = spawn.y;
}

/** Cuts the open harvest to the end */
function cutAll(game: GroveGame) {
	for (let i = 0; i < 20 && game.harvest; i++) game.cutNow();
}

const surface = (game: GroveGame) =>
	game.world.spawns.filter((spawn) => !spawn.underground).map((spawn) => spawn.id);

describe('the grove shared with a squad', () => {
	it('lets a mate join without anyone hosting and mirrors one world', () => {
		const { a, b } = joined();
		expect(a.coop.keeping).toBe(true);
		expect(b.coop.keeping).toBe(false);
		expect(a.coop.shared && b.coop.shared).toBe(true);
		expect(surface(b)).toEqual(surface(a));
		// Each draws the other, with their name
		expect(a.mates.map((mate) => mate.name)).toEqual(['B']);
		expect(b.mates.map((mate) => mate.name)).toEqual(['A']);
	});

	it('a mate cuts a card the keeper granted: the find is theirs and the card leaves the world', () => {
		const { net, a, b } = joined();
		const id = surface(a)[0]!;
		standOn(b, id);
		b.harvestNearby();
		expect(b.harvest).not.toBeNull();
		net.run(300);
		expect(a.world.spawns.find((spawn) => spawn.id === id)?.claimedBy).toBe('b');
		cutAll(b);
		const card = b.found!.card;
		b.collectFound();
		expect(b.found).toBeNull();
		expect(b.save.collection[card]).toBeDefined();
		net.run(300);
		expect(surface(a)).not.toContain(id);
		expect(surface(b)).not.toContain(id);
		// The keeper's own collection is untouched
		expect(Object.keys(a.save.collection)).toEqual([]);
	});

	it('first come wins: a mate who asked too late is turned down', () => {
		const { net, a, b } = joined();
		const id = surface(a)[0]!;
		standOn(a, id);
		standOn(b, id);
		a.harvestNearby();
		// The mate starts before the keeper's claim reached them
		b.harvestNearby();
		expect(b.harvest).not.toBeNull();
		net.run(300);
		expect(b.harvest).toBeNull();
		expect(b.coopNotice?.kind).toBe('taken');
		expect(a.harvest).not.toBeNull();
		cutAll(a);
		a.collectFound();
		expect(Object.keys(a.save.collection)).toHaveLength(1);
		expect(Object.keys(b.save.collection)).toHaveLength(0);
	});

	it('keeps the shared world running while the keeper cuts a card', () => {
		const { net, a } = joined();
		standOn(a, surface(a)[0]!);
		a.harvestNearby();
		const clock = a.world.elapsedMs;
		net.run(500);
		expect(a.world.elapsedMs).toBeGreaterThan(clock);
	});

	it('a mate takes over the world when the keeper leaves, from the last snapshot', () => {
		const { net, a, b } = joined();
		const field = surface(b);
		a.coopClose();
		net.run(100);
		expect(b.coop.keeping).toBe(true);
		expect(b.mates).toEqual([]);
		expect(surface(b)).toEqual(expect.arrayContaining(field));
		// Make room, and new cards grow with ids nobody used yet
		b.world.spawns = b.world.spawns.slice(20);
		const top = Math.max(...field);
		net.run(4000);
		const grown = surface(b).filter((id) => !field.includes(id));
		expect(grown.length).toBeGreaterThan(0);
		expect(grown.every((id) => id > top)).toBe(true);
	});
});
