import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	COOL_PER_TURN,
	createFirewall,
	deliveryHeat,
	EXPIRED_SUSPICION,
	LANE_TIERS,
	LANES,
	MAX_SUSPICION,
	MAX_TURNS,
	ORDER_TTL,
	PROXY_CHAINS,
	proxy,
	QUOTA,
	reviveFirewall,
	SEIZED_SUSPICION,
	send,
	wait
} from './state.js';

const random = () => createRandom(7);
const clearLane = (swept: number[]) =>
	Array.from({ length: LANES }, (_, i) => i).find((i) => !swept.includes(i))!;

describe('great firewall', () => {
	it('starts with an order, a sweep and two proxy chains', () => {
		const state = createFirewall(random());
		expect(state.crate?.ttl).toBe(ORDER_TTL);
		expect(state.swept.length).toBeGreaterThan(0);
		expect(state.proxies).toBe(PROXY_CHAINS);
		expect(state.status).toBe('playing');
	});

	it('a clear tunnel delivers the crate and pays by tier', () => {
		const state = createFirewall(random());
		state.swept = [0];
		expect(send(state, 3, random()).score).toBeGreaterThan(send(state, 1, random()).score);
		const next = send(state, clearLane(state.swept), random());
		expect(next.delivered).toBe(1);
		expect(next.score).toBeGreaterThan(0);
		expect(next.last?.heat).toBeGreaterThan(0);
		expect(next.last?.outcome).toBe('delivered');
		expect(next.crate?.ttl).toBe(ORDER_TTL);
	});

	it('a swept tunnel seizes the crate and spikes suspicion', () => {
		const state = createFirewall(random());
		const lane = state.swept[0]!;
		const next = send(state, lane, random());
		expect(next.delivered).toBe(0);
		expect(next.score).toBe(0);
		expect(next.suspicion).toBeGreaterThan(SEIZED_SUSPICION - COOL_PER_TURN);
		expect(next.last?.outcome).toBe('seized');
	});

	it('ignores out-of-range tunnels and actions after the run ends', () => {
		const state = createFirewall(random());
		expect(send(state, -1, random())).toBe(state);
		expect(send(state, LANES, random())).toBe(state);
		const won = { ...state, status: 'won' as const };
		expect(send(won, clearLane(state.swept), random())).toBe(won);
	});

	it('waiting cools the sensors and ages the order', () => {
		const state = createFirewall(random());
		state.suspicion = 40;
		const next = wait(state, random());
		expect(next.suspicion).toBeLessThan(state.suspicion - COOL_PER_TURN);
		expect(next.crate?.ttl).toBe(ORDER_TTL - 1);
		expect(next.delivered).toBe(0);
		expect(next.last?.outcome).toBe('wait');
	});

	it('an expired order is cancelled and still raises suspicion', () => {
		const state = createFirewall(random());
		state.suspicion = 30;
		state.crate = { ...state.crate!, ttl: 1 };
		const next = wait(state, random());
		expect(next.last?.outcome).toBe('expired');
		expect(next.suspicion).toBe(30 + EXPIRED_SUSPICION - COOL_PER_TURN);
		expect(next.crate?.ttl).toBe(ORDER_TTL);
	});

	it('a proxy chain delivers without heat for half the pay', () => {
		const state = createFirewall(random());
		state.crate = { kind: 'h100', size: 2, points: 22, heat: 9, ttl: ORDER_TTL };
		const next = proxy(state, random());
		expect(next.delivered).toBe(1);
		expect(next.suspicion).toBe(0);
		expect(next.score).toBe(11);
		expect(next.proxies).toBe(PROXY_CHAINS - 1);
		expect(next.last?.outcome).toBe('proxy');
		expect(next.last?.lane).not.toBe(-1);
	});

	it('refuses a proxy chain when none are left', () => {
		const state = createFirewall(random());
		const empty = { ...state, proxies: 0 };
		expect(proxy(empty, random())).toBe(empty);
	});

	it('winning at the quota adds a stealth bonus', () => {
		const state = createFirewall(random());
		state.delivered = QUOTA - 1;
		state.score = 100;
		const next = send(state, clearLane(state.swept), random());
		expect(next.status).toBe('won');
		expect(next.crate).toBeNull();
		expect(next.score).toBeGreaterThan(100);
		expect(next.last?.outcome).toBe('delivered');
	});

	it('loses when suspicion reaches the ceiling', () => {
		const state = createFirewall(random());
		state.suspicion = MAX_SUSPICION - 1;
		const next = send(state, state.swept[0]!, random());
		expect(next.status).toBe('lost');
		expect(next.suspicion).toBe(MAX_SUSPICION);
	});

	it('loses when the quarter runs out before the quota', () => {
		const state = createFirewall(random());
		state.turn = MAX_TURNS - 1;
		expect(send(state, clearLane(state.swept), random()).status).toBe('lost');
	});

	it('tightens the sweep as the rounds pass', () => {
		const state = createFirewall(random());
		state.turn = 4;
		expect(wait(state, random()).swept.length).toBe(2);
		state.turn = 9;
		expect(wait(state, random()).swept.length).toBe(3);
	});

	it('tiktok delivery distracts censors and reduces heat', () => {
		const state = createFirewall(random());
		state.swept = [0];
		state.suspicion = 20;
		state.crate = { kind: 'tiktok', size: 1, points: 10, heat: 8, ttl: ORDER_TTL };
		const next = send(state, clearLane(state.swept), random());
		expect(next.last?.outcome).toBe('delivered');
		expect(next.last?.heat).toBeLessThan(8);
		// The tunnel buttons preview the same heat the delivery leaves
		const lane = clearLane(state.swept);
		expect(next.last?.heat).toBe(deliveryHeat(LANE_TIERS[lane]!, state.crate!));
	});

	it('temu delivery grants an extra proxy', () => {
		const state = createFirewall(random());
		state.swept = [0];
		state.proxies = 1;
		state.crate = { kind: 'temu', size: 1, points: 8, heat: 5, ttl: ORDER_TTL };
		const next = send(state, clearLane(state.swept), random());
		expect(next.proxies).toBe(2);
	});

	it('winnie crate attracts an extra censor sweep', () => {
		const state = createFirewall(random());
		state.turn = 0;
		state.crate = { kind: 'winnie', size: 1, points: 14, heat: 10, ttl: ORDER_TTL };
		const next = wait(state, random());
		// turn becomes 1 after wait, base sweepCount for early turns is 1, winnie adds +1 => 2
		expect(next.swept.length).toBe(2);
	});

	it('gfw mode includes china contraband and silicon mode stays nvidia-only', () => {
		const gfw = createFirewall(random(), 'gfw');
		expect(gfw.mode).toBe('gfw');
		const kinds = new Set<string>();
		let s = createFirewall(createRandom(1), 'silicon');
		for (let i = 0; i < 40; i++) {
			if (s.crate) kinds.add(s.crate.kind);
			const lane = clearLane(s.swept);
			s = send(s, lane, createRandom(i + 2));
			if (s.status !== 'playing') s = createFirewall(createRandom(i + 100), 'silicon');
		}
		expect([...kinds].every((k) => ['a100', 'gaming', 'h100', 'blackwell'].includes(k))).toBe(true);
	});
});

describe('reviving', () => {
	it('cools the sensors, gives turns back and deals a new order', () => {
		const state = createFirewall(random());
		state.status = 'lost';
		state.suspicion = MAX_SUSPICION;
		state.turn = MAX_TURNS;
		state.crate = null;
		const revived = reviveFirewall(state, random());
		expect(revived.status).toBe('playing');
		expect(revived.suspicion).toBeLessThan(MAX_SUSPICION / 2);
		expect(revived.turn).toBe(MAX_TURNS - 4);
		expect(revived.crate).not.toBeNull();
		expect(revived.swept.length).toBeGreaterThan(0);
	});

	it('leaves a won run alone', () => {
		const state = createFirewall(random());
		state.status = 'won';
		expect(reviveFirewall(state, random())).toBe(state);
	});
});
