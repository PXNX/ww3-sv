import { describe, expect, it } from 'vitest';
import type { CoopLink } from '#lib/game/coop/session.svelte.js';
import { COOP_PEER_TTL_MS } from '#lib/game/coop/session.svelte.js';
import { FIREWALL_RADIUS, START_RADIUS } from '#lib/game/popthebubble/config.js';
import { createHighscores } from '#lib/services/highscore.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { PopthebubbleGame } from './popthebubbleGame.svelte';

function memoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

const STEP = 1000 / 60;

/** A squad relay between stores in one test, on one clock; the JSON trip is what the wire does */
function squadHub() {
	let clock = 1000;
	const handlers = new Map<string, (payload: unknown, from: string) => void>();
	const muted = new Set<string>();
	const largest = { bytes: 0 };
	const link = (id: string): CoopLink => ({
		you: () => id,
		relay(payload) {
			if (muted.has(id)) return false;
			const text = JSON.stringify(payload);
			largest.bytes = Math.max(largest.bytes, text.length);
			for (const [other, handler] of handlers) {
				if (other !== id) handler(JSON.parse(text), id);
			}
			return true;
		},
		onRelay(handler) {
			handlers.set(id, handler);
			return () => handlers.delete(id);
		},
		nameOf: (other) => other.toUpperCase()
	});
	const player = (id: string, seed: number) => {
		const scores = createHighscores(createStore(memoryStorage()));
		const game = new PopthebubbleGame({
			scores: () => scores,
			seed: () => seed,
			link: link(id),
			now: () => clock
		});
		game.online();
		return game;
	};
	/** Runs every store for a while, all on the same clock */
	const play = (games: PopthebubbleGame[], ms: number) => {
		for (let t = 0; t < ms; t += STEP) {
			clock += STEP;
			for (const game of games) game.update(STEP);
		}
	};
	return { player, play, mute: (id: string) => muted.add(id), largest };
}

/** Two players in one world: a keeps it, b joined */
function sharedWorld() {
	const net = squadHub();
	const a = net.player('a', 11);
	const b = net.player('b', 22);
	a.start();
	net.play([a, b], 200);
	const offer = b.session.bestOffer();
	expect(offer).not.toBeNull();
	b.join(offer!);
	net.play([a, b], 400);
	return { net, a, b };
}

describe('Pop the Bubble with a squad', () => {
	it('lets a mate join a running world without anyone hosting it', () => {
		const { a, b } = sharedWorld();
		expect(a.session.keeping).toBe(true);
		expect(b.session.keeping).toBe(false);
		expect(b.session.synced).toBe(true);
		expect(b.status).toBe('playing');
		// Both see the same rivals, and each other
		expect(b.state.ais.map((ai) => ai.id)).toEqual(a.state.ais.map((ai) => ai.id));
		expect(a.state.mates.map((mate) => mate.owner)).toEqual(['b']);
		expect(b.state.mates.map((mate) => mate.owner)).toEqual(['a']);
		expect(a.state.mates[0].name).toBe('B');
	});

	it('keeps every frame well under the relay limit', () => {
		const { net } = sharedWorld();
		expect(net.largest.bytes).toBeLessThan(10_000);
	});

	it('gives what a mate eats in the keeper’s world to that mate', () => {
		const { net, a, b } = sharedWorld();
		const own = b.state.player;
		a.state.pellets.push({
			id: 99_999,
			kind: 'gpu',
			x: own.x,
			y: own.y,
			vx: 0,
			vy: 0,
			area: 20
		});
		const keeperScore = a.score;
		net.play([a, b], 300);
		expect(b.score).toBeGreaterThan(0);
		expect(b.state.player.radius).toBeGreaterThan(START_RADIUS);
		expect(a.score).toBe(keeperScore);
	});

	it('ends only the eaten mate’s run, and their retry rejoins the same world', () => {
		const { net, a, b } = sharedWorld();
		// The shield of a fresh bubble has to run out first
		b.state.boosts.shield = 0;
		net.play([a, b], 200);
		const own = b.state.player;
		a.state.ais.push({
			id: 88_888,
			x: own.x,
			y: own.y,
			radius: 90,
			wanderAngle: 0,
			wanderMs: 1e9,
			personality: 'sleepy',
			intentAngle: 0,
			thinkMs: 1e9
		});
		net.play([a, b], 400);
		expect(b.status).toBe('over');
		expect(a.status).toBe('playing');
		// While b reads the result, the world keeps running for a
		expect(b.ticking).toBe(true);
		b.retry();
		expect(b.status).toBe('playing');
		expect(b.session.inMatch).toBe(true);
		expect(b.state.player.radius).toBe(START_RADIUS);
		net.play([a, b], 300);
		expect(a.state.mates[0].cells).toHaveLength(1);
	});

	it('gives a power-up to the mate who takes it and removes it for everyone', () => {
		const { net, a, b } = sharedWorld();
		const { x, y } = b.state.player;
		a.state.powers = [{ id: 77_001, kind: 'turbo', x, y }];
		net.play([a, b], 400);
		expect(b.state.boosts.turbo).toBeGreaterThan(0);
		expect(a.state.boosts.turbo).toBe(0);
		expect(a.state.powers.some((power) => power.id === 77_001)).toBe(false);
		expect(b.state.powers.some((power) => power.id === 77_001)).toBe(false);
		expect(a.state.mates[0].fast).toBe(true);
	});

	it('bursts a mate on a firewall on both devices', () => {
		const { net, a, b } = sharedWorld();
		b.state.boosts.shield = 0;
		b.state.player.radius = FIREWALL_RADIUS * 2;
		net.play([a, b], 200);
		const { x, y } = b.state.player;
		a.state.firewalls.push({ id: 77_002, x, y });
		net.play([a, b], 400);
		expect(b.state.player.radius).toBeLessThan(FIREWALL_RADIUS * 1.95);
		expect(a.state.mates[0].cells[0].radius).toBeCloseTo(b.state.player.radius, 0);
		expect(a.state.firewalls.some((wall) => wall.id === 77_002)).toBe(false);
	});

	it('lands a chip a mate throws in the keeper’s world', () => {
		const { net, a, b } = sharedWorld();
		b.state.player.radius = 30;
		const ids = new Set(a.state.pellets.map((pellet) => pellet.id));
		b.feed();
		expect(b.state.player.radius).toBeLessThan(30);
		net.play([a, b], 200);
		const thrown = a.state.pellets.filter((pellet) => !ids.has(pellet.id) && pellet.area > 30);
		expect(thrown).toHaveLength(1);
		expect(Number.isFinite(thrown[0].area)).toBe(true);
	});

	it('keeps the shared world running while a player pauses', () => {
		const { net, a, b } = sharedWorld();
		a.pause();
		expect(a.ticking).toBe(true);
		const time = a.state.timeMs;
		net.play([a, b], 300);
		expect(a.state.timeMs).toBeGreaterThan(time);
		expect(b.session.synced).toBe(true);
	});

	it('hands the world to the mate when the keeper goes quiet', () => {
		const { net, a, b } = sharedWorld();
		const ais = b.state.ais.map((ai) => ai.id);
		net.mute('a');
		net.play([b], COOP_PEER_TTL_MS + 300);
		expect(b.session.keeping).toBe(true);
		expect(b.state.mates).toHaveLength(0);
		// The rivals carried over, and the world goes on with its own rules
		expect(b.state.ais.some((ai) => ais.includes(ai.id))).toBe(true);
		const time = b.state.timeMs;
		net.play([b], 500);
		expect(b.state.timeMs).toBeGreaterThan(time);
		void a;
	});

	it('runs alone like before when there is no squad', () => {
		const scores = createHighscores(createStore(memoryStorage()));
		const game = new PopthebubbleGame({
			scores: () => scores,
			seed: () => 3,
			link: {
				you: () => null,
				relay: () => false,
				onRelay: () => () => undefined,
				nameOf: () => 'Mate'
			}
		});
		game.online();
		game.start();
		expect(game.session.keeping).toBe(true);
		for (let t = 0; t < 500; t += STEP) game.update(STEP);
		expect(game.state.timeMs).toBeGreaterThan(400);
		game.pause();
		expect(game.ticking).toBe(false);
		const time = game.state.timeMs;
		game.update(STEP);
		expect(game.state.timeMs).toBe(time);
	});
});
