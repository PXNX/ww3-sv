import { describe, expect, it } from 'vitest';
import {
	COOP_FRAME_MS,
	COOP_PEER_TTL_MS,
	CoopSession,
	keeperBefore,
	type CoopCodec,
	type CoopLink
} from './session.svelte';

type Info = { mode: string };
type Me = { x: number };
type Snap = { tick: number };
type Act = { hit: number };

const codec: CoopCodec<Info, Me, Snap, Act> = {
	game: 'test',
	parseInfo: (v) =>
		typeof v === 'object' && v !== null && typeof (v as Info).mode === 'string'
			? { mode: (v as Info).mode }
			: null,
	parseMe: (v) =>
		typeof v === 'object' && v !== null && typeof (v as Me).x === 'number' ? (v as Me) : null,
	parseSnap: (v) =>
		typeof v === 'object' && v !== null && typeof (v as Snap).tick === 'number'
			? (v as Snap)
			: null,
	parseAct: (v) =>
		typeof v === 'object' && v !== null && typeof (v as Act).hit === 'number' ? (v as Act) : null
};

/** A squad relay between sessions in one test: delivers to everyone but the sender */
function hub() {
	let clock = 0;
	const handlers = new Map<string, (payload: unknown, from: string) => void>();
	const muted = new Set<string>();
	const link = (id: string): CoopLink => ({
		you: () => id,
		relay(payload) {
			if (muted.has(id)) return false;
			const copy = JSON.parse(JSON.stringify(payload));
			for (const [other, handler] of handlers) if (other !== id) handler(copy, id);
			return true;
		},
		onRelay(handler) {
			handlers.set(id, handler);
			return () => handlers.delete(id);
		},
		nameOf: (other) => other
	});
	const make = (id: string) => {
		const log = {
			snaps: [] as Snap[],
			mes: [] as [Me, string][],
			acts: [] as [Act, string][],
			gone: [] as string[],
			keeping: [] as boolean[]
		};
		const session = new CoopSession(codec, link(id), () => clock);
		session.open({
			onSnap: (snap) => log.snaps.push(snap),
			onMe: (me, from) => log.mes.push([me, from]),
			onAct: (act, from) => log.acts.push([act, from]),
			onPeerGone: (gone) => log.gone.push(gone),
			onKeeper: (keeping) => log.keeping.push(keeping)
		});
		return { session, log };
	};
	return {
		make,
		mute: (id: string) => muted.add(id),
		advance(ms: number) {
			clock += ms;
		}
	};
}

function frame(
	net: ReturnType<typeof hub>,
	players: { session: CoopSession<Info, Me, Snap, Act> }[],
	tick = 1
) {
	net.advance(COOP_FRAME_MS);
	for (const { session } of players)
		session.tick(
			() => ({ x: 1 }),
			() => ({ tick })
		);
}

describe('co-op session', () => {
	it('orders keepers by id the same way on every device', () => {
		expect(keeperBefore('9', '10')).toBe(true);
		expect(keeperBefore('10', '9')).toBe(false);
		expect(keeperBefore('abc', 'abd')).toBe(true);
	});

	it('keeps the world when the squad link learns the player id after hosting', () => {
		// The relay connects late: the match is hosted before the link knows who the player is
		let id: string | null = null;
		const link: CoopLink = {
			you: () => id,
			relay: () => true,
			onRelay: () => () => {},
			nameOf: (other) => other
		};
		const keeping: boolean[] = [];
		const session = new CoopSession(codec, link, () => 0);
		session.open({ onKeeper: (now) => keeping.push(now) });
		session.host({ mode: 'solo' });
		expect(session.keeping).toBe(true);
		id = 'real-id';
		session.tick(
			() => ({ x: 1 }),
			() => ({ tick: 1 })
		);
		expect(session.keeper).toBe('real-id');
		expect(session.keeping).toBe(true);
		expect(keeping.every(Boolean)).toBe(true);
	});

	it('offers a started match to mates, who join and mirror the keeper', () => {
		const net = hub();
		const a = net.make('200');
		const b = net.make('100');
		a.session.host({ mode: 'tdm' });
		expect(a.session.keeping).toBe(true);
		frame(net, [a, b]);
		expect(b.session.offers).toHaveLength(1);
		expect(b.session.bestOffer()?.info).toEqual({ mode: 'tdm' });

		b.session.join(b.session.bestOffer()!);
		expect(b.session.keeping).toBe(false);
		frame(net, [a, b], 7);
		// a heard b and now sends the world; b takes it although its id is lower
		frame(net, [a, b], 8);
		expect(b.log.snaps.at(-1)).toEqual({ tick: 8 });
		expect(b.session.keeper).toBe('200');
		expect(b.session.synced).toBe(true);
		expect(a.session.peers).toEqual(['100']);
		expect(a.log.mes.at(-1)).toEqual([{ x: 1 }, '100']);
	});

	it('hands the world to the next synced player when the keeper goes quiet', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		const c = net.make('3');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b, c]);
		b.session.join(b.session.bestOffer()!);
		c.session.join(c.session.bestOffer()!);
		frame(net, [a, b, c]);
		frame(net, [a, b, c]);
		frame(net, [a, b, c]);
		expect(b.session.keeper).toBe('1');
		expect(c.session.keeper).toBe('1');

		net.mute('1');
		for (let t = 0; t <= COOP_PEER_TTL_MS; t += COOP_FRAME_MS) frame(net, [a, b, c]);
		expect(b.session.keeper).toBe('2');
		expect(b.session.keeping).toBe(true);
		expect(c.session.keeper).toBe('2');
		expect(b.log.gone).toContain('1');
		expect(b.log.keeping).toContain(true);
	});

	it('lets a keeper back from a hidden tab follow the keeper the mates picked meanwhile', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		const c = net.make('3');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b, c]);
		b.session.join(b.session.bestOffer()!);
		c.session.join(c.session.bestOffer()!);
		for (let i = 0; i < 3; i++) frame(net, [a, b, c]);
		expect(c.session.keeper).toBe('1');

		// a's tab is hidden: its frame loop stops, but relayed frames still reach it
		for (let t = 0; t <= COOP_PEER_TTL_MS + COOP_FRAME_MS; t += COOP_FRAME_MS) {
			frame(net, [b, c], 50);
		}
		expect(b.session.keeping).toBe(true);
		expect(a.session.keeping).toBe(true);

		// a comes back: it gives up its stale world and mirrors b's
		frame(net, [a, b, c], 60);
		expect(a.session.keeping).toBe(false);
		frame(net, [a, b, c], 61);
		frame(net, [a, b, c], 62);
		expect(a.session.keeper).toBe('2');
		expect(a.log.snaps.at(-1)).toEqual({ tick: 62 });
		expect(b.session.keeper).toBe('2');
		expect(c.session.keeper).toBe('2');
		expect(a.log.keeping).toContain(false);
	});

	it('keeps its own world after a hidden tab when the mates are gone', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b]);
		b.session.join(b.session.bestOffer()!);
		for (let i = 0; i < 3; i++) frame(net, [a, b]);
		// Both tabs sleep; only a comes back
		net.advance(COOP_PEER_TTL_MS * 2);
		frame(net, [a]);
		frame(net, [a]);
		expect(a.session.peers).toEqual([]);
		expect(a.session.keeping).toBe(true);
		expect(a.session.synced).toBe(true);
	});

	it('lets a joiner whose keeper vanished before the first snapshot run the match itself', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b]);
		net.mute('1');
		b.session.join(b.session.bestOffer()!);
		for (let t = COOP_FRAME_MS; t < COOP_PEER_TTL_MS; t += COOP_FRAME_MS) frame(net, [b]);
		expect(b.session.keeper).toBe(null);
		frame(net, [b]);
		frame(net, [b]);
		expect(b.session.keeping).toBe(true);
		expect(b.log.keeping).toContain(true);
	});

	it('settles two keepers on the lower id', () => {
		const net = hub();
		const a = net.make('5');
		const b = net.make('4');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b]);
		b.session.join(b.session.bestOffer()!);
		frame(net, [a, b]);
		frame(net, [a, b]);
		// b got the world and, by a glitch, believes it keeps it too
		expect(b.session.synced).toBe(true);
		(b.session as unknown as { keeper: string }).keeper = '4';
		frame(net, [a, b]);
		frame(net, [a, b]);
		expect(a.session.keeper).toBe('4');
		expect(b.session.keeper).toBe('4');
		expect(a.log.keeping).toContain(false);
	});

	it('delivers acts only to the player they are meant for', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		const c = net.make('3');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b, c]);
		b.session.join(b.session.bestOffer()!);
		c.session.join(c.session.bestOffer()!);
		frame(net, [a, b, c]);
		a.session.send({ hit: 5 }, '2');
		a.session.send({ hit: 9 });
		frame(net, [a, b, c]);
		expect(b.log.acts.map(([act]) => act.hit)).toEqual([5, 9]);
		expect(c.log.acts.map(([act]) => act.hit)).toEqual([9]);
	});

	it('lets a player leave without ending the match for the others', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		a.session.host({ mode: 'ffa' });
		frame(net, [a, b]);
		b.session.join(b.session.bestOffer()!);
		frame(net, [a, b]);
		b.session.leave();
		expect(a.log.gone).toEqual(['2']);
		expect(a.session.inMatch).toBe(true);
		expect(a.session.shared).toBe(false);
		frame(net, [a, b]);
		// The match is still on offer to b
		expect(b.session.offers.map((offer) => offer.matchId)).toEqual([a.session.matchId]);
	});

	it('ignores frames of other games and malformed payloads', () => {
		const net = hub();
		const a = net.make('1');
		const b = net.make('2');
		a.session.host({ mode: 'ffa' });
		const other = new CoopSession({ ...codec, game: 'other' }, undefined, () => 0);
		expect(other.inMatch).toBe(false);
		frame(net, [a, b]);
		expect(b.session.offers).toHaveLength(1);
		b.session.join(b.session.bestOffer()!);
		a.session.tick(
			() => ({ x: 1 }),
			() => null
		);
		expect(b.log.snaps).toHaveLength(0);
	});
});
