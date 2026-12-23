/*
 * One shared world between squad mates, without anyone having to host it.
 *
 * Every player in a match sends a small frame over the squad relay a dozen times a second: their
 * own avatar ("me"), any actions meant for the others ("acts"), and, from exactly one of them, the
 * world itself ("snap"). That one is the match's keeper. Nobody picks it: whoever starts a match
 * keeps it, everyone else joins and mirrors the snapshots, and when the keeper goes quiet the
 * synced player with the lowest id takes over from the last snapshot they saw. Two keepers (after
 * a hiccup on the line) settle it the same way: the lower id keeps the world, the other yields.
 *
 * The session only knows frames, players and who keeps the world; each game brings its own
 * payloads and validates every one of them before use. Outside a squad nothing is sent and the
 * player simply keeps their own world, so a game can run through the session all the time.
 */
import { squad } from '#lib/stores/squad.svelte.js';
import { PeerClock } from './smooth.js';

/** How often a player sends a frame while in a match */
export const COOP_FRAME_MS = 80;
/** A player who sent nothing for this long has left the match */
export const COOP_PEER_TTL_MS = 2600;
/** Squads are small; more players than this in one match are ignored */
export const COOP_MAX_PLAYERS = 3;

/** The line a session talks over: the squad relay, or a fake in tests */
export interface CoopLink {
	/** The player's own id, once known */
	you(): string | null;
	/** Sends to every other squad member; false when nothing went out */
	relay(payload: unknown): boolean;
	onRelay(handler: (payload: unknown, from: string) => void): () => void;
	/** A display name for a squad member */
	nameOf(id: string): string;
}

/** The squad relay as a co-op line */
export function squadLink(): CoopLink {
	return {
		you: () => squad().you,
		relay: (payload) => squad().relay(payload),
		onRelay: (handler) => squad().onRelay(handler),
		nameOf: (id) => squad().members.find((member) => member.id === id)?.name ?? 'Mate'
	};
}

export interface CoopCodec<Info, Me, Snap, Act> {
	/** The relay payload kind, one per game */
	game: string;
	/** What a match is (mode, seed, map): shown to players who could join it */
	parseInfo(value: unknown): Info | null;
	/** One player's own avatar */
	parseMe(value: unknown): Me | null;
	/** The world, from the keeper */
	parseSnap(value: unknown): Snap | null;
	/** A discrete action (a shot, a hit, a reward) */
	parseAct(value: unknown): Act | null;
}

export interface CoopHandlers<Info, Me, Snap, Act> {
	/**
	 * The keeper sent the world: mirror it. `at` is when the keeper built it, on this device's
	 * clock (see `now()`), for smoothing what moves in it.
	 */
	onSnap?(snap: Snap, from: string, at: number): void;
	/** A player's own avatar, as it was at `at` (this device's clock) */
	onMe?(me: Me, from: string, at: number): void;
	/** An action meant for this player (or for everyone) */
	onAct?(act: Act, from: string): void;
	/** A player left or went quiet */
	onPeerGone?(id: string): void;
	/** This player started or stopped keeping the world */
	onKeeper?(keeping: boolean): void;
	/** A match this player is not in was heard (or went away) */
	onOffers?(offers: CoopOffer<Info>[]): void;
	/** Info of a newly joined match arrived */
	onJoined?(info: Info): void;
}

/** A running match of squad mates that this player could join */
export interface CoopOffer<Info> {
	matchId: string;
	info: Info;
	/** Who is in it, as far as heard */
	players: string[];
	/** When it was last heard, ms */
	at: number;
}

interface Peer {
	id: string;
	at: number;
	/** Has the world: started it or got a snapshot */
	synced: boolean;
}

interface WireAct {
	to?: string;
	v: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isId = (value: unknown): value is string =>
	typeof value === 'string' && value.length > 0 && value.length <= 64;

/** A short random match id */
function matchId(): string {
	return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** The keeper order: everyone compares ids the same way, so they agree without talking */
export function keeperBefore(a: string, b: string): boolean {
	return a.length !== b.length ? a.length < b.length : a < b;
}

export class CoopSession<Info, Me, Snap, Act> {
	/** The match this player is in, or null */
	matchId = $state<string | null>(null);
	info = $state<Info | null>(null);
	/** Who keeps the world; null until known */
	keeper = $state<string | null>(null);
	/** The other players in the match */
	peers = $state<string[]>([]);
	/** Matches of squad mates this player is not in */
	offers = $state<CoopOffer<Info>[]>([]);

	readonly #codec: CoopCodec<Info, Me, Snap, Act>;
	readonly #link: CoopLink;
	readonly #now: () => number;
	#handlers: CoopHandlers<Info, Me, Snap, Act> = {};
	#off: (() => void) | null = null;
	#peers = new Map<string, Peer>();
	#offers = new Map<string, CoopOffer<Info>>();
	#synced = false;
	#lastFrame = Number.NEGATIVE_INFINITY;
	/** When tick last ran; a long gap (a hidden tab) means the mates moved on without this player */
	#lastTick = Number.NEGATIVE_INFINITY;
	/** When this player joined a match; a joiner who never hears the world takes it over itself */
	#joinedAt = 0;
	#acts: WireAct[] = [];
	#seq = 0;
	/** The newest snapshot number seen from the keeper, so an old one never rolls the world back */
	#snapSeq = new Map<string, number>();
	/** Each peer's clock mapped onto this device's, for the send time of their frames */
	#clocks = new Map<string, PeerClock>();
	/** The id the keeper was last recorded under, to follow the player's id once it is known */
	#you = 'me';

	constructor(
		codec: CoopCodec<Info, Me, Snap, Act>,
		link: CoopLink = squadLink(),
		now: () => number = () => Date.now()
	) {
		this.#codec = codec;
		this.#link = link;
		this.#now = now;
	}

	/** This device's clock, the one the `at` of received frames is on */
	now(): number {
		return this.#now();
	}

	get you(): string {
		return this.#link.you() ?? 'me';
	}

	get inMatch(): boolean {
		return this.matchId !== null;
	}

	/** True when this player runs the world: alone, or as the match's keeper */
	get keeping(): boolean {
		return this.matchId !== null && this.keeper === this.you;
	}

	/** In a match with at least one other player */
	get shared(): boolean {
		return this.matchId !== null && this.peers.length > 0;
	}

	/** True once this player has the world (started it or got a snapshot) */
	get synced(): boolean {
		return this.#synced;
	}

	nameOf(id: string): string {
		return this.#link.nameOf(id);
	}

	/** Starts listening to the squad: matches of mates show up as offers */
	open(handlers: CoopHandlers<Info, Me, Snap, Act>): void {
		this.#handlers = handlers;
		if (this.#off) return;
		this.#off = this.#link.onRelay(this.#receive);
	}

	close(): void {
		this.leave();
		this.#off?.();
		this.#off = null;
		this.#offers.clear();
		this.#publishOffers();
	}

	/** Starts a new match that this player keeps; mates hear it and can join */
	host(info: Info): void {
		this.leave();
		this.matchId = matchId();
		this.info = info;
		this.#synced = true;
		this.#setKeeper(this.you);
		this.#offers.clear();
		this.#publishOffers();
		this.#lastFrame = Number.NEGATIVE_INFINITY;
		this.#lastTick = Number.NEGATIVE_INFINITY;
	}

	/** Joins a mate's match; the world arrives with the keeper's next frame */
	join(offer: CoopOffer<Info>): void {
		this.leave();
		this.matchId = offer.matchId;
		this.info = offer.info;
		this.#synced = false;
		this.#setKeeper(null);
		this.#joinedAt = this.#now();
		this.#offers.delete(offer.matchId);
		this.#publishOffers();
		this.#lastFrame = Number.NEGATIVE_INFINITY;
		this.#lastTick = Number.NEGATIVE_INFINITY;
	}

	/** The best match to join right now: the one with the most players, then the freshest */
	bestOffer(): CoopOffer<Info> | null {
		const live = this.offers.filter((offer) => offer.players.length < COOP_MAX_PLAYERS);
		live.sort((a, b) => b.players.length - a.players.length || b.at - a.at);
		return live[0] ?? null;
	}

	/** Leaves the match (the others keep playing) */
	leave(): void {
		if (this.matchId !== null) {
			this.#link.relay({ kind: this.#codec.game, t: 'bye', m: this.matchId });
		}
		const gone = [...this.#peers.keys()];
		this.matchId = null;
		this.info = null;
		this.#synced = false;
		this.#acts = [];
		this.#peers.clear();
		this.#snapSeq.clear();
		this.peers = [];
		this.keeper = null;
		for (const id of gone) this.#handlers.onPeerGone?.(id);
	}

	/** Queues an action for the next frame: for one player, or for everyone */
	send(act: Act, to?: string): void {
		if (this.matchId === null || this.#peers.size === 0) return;
		this.#acts.push(to === undefined ? { v: act } : { to, v: act });
		// Keep frames small: a flood of acts is cut rather than the frame refused by the server
		if (this.#acts.length > 64) this.#acts.splice(0, this.#acts.length - 64);
	}

	/**
	 * Called every frame by the game: drops players who went quiet, settles the keeper, and sends
	 * this player's frame when it is due. The snapshot is only built when this player keeps the
	 * world and someone is there to see it. Both come in their wire form (whatever the codec's
	 * parseMe and parseSnap read back), which may be more compact than the parsed types.
	 */
	tick(me: () => unknown, snap: () => unknown): void {
		const now = this.#now();
		// The squad link may learn who this player is only after the match started (the relay
		// connects late): a keeper recorded under the placeholder id follows the real one.
		const you = this.you;
		if (you !== this.#you) {
			if (this.keeper === this.#you) this.#setKeeper(you);
			this.#you = you;
		}
		const gap = now - this.#lastTick;
		this.#lastTick = now;
		// The mates dropped this player and picked a keeper of their own meanwhile: follow theirs
		if (gap > COOP_PEER_TTL_MS && gap < Number.POSITIVE_INFINITY && this.matchId !== null) {
			if (this.#peers.size > 0) {
				this.#synced = false;
				this.#snapSeq.clear();
				this.#setKeeper(null);
			}
		}
		this.#expire(now);
		if (this.matchId === null) return;
		if (now - this.#lastFrame < COOP_FRAME_MS) return;
		this.#lastFrame = now;
		const frame: Record<string, unknown> = {
			kind: this.#codec.game,
			t: 'f',
			m: this.matchId,
			i: this.info,
			n: ++this.#seq,
			ts: Math.round(now),
			ok: this.#synced
		};
		const mine = me();
		if (mine !== null && mine !== undefined) frame.me = mine;
		if (this.keeping && this.#peers.size > 0) {
			const world = snap();
			if (world !== null && world !== undefined) frame.s = world;
		}
		if (this.#acts.length > 0) {
			frame.a = this.#acts;
			this.#acts = [];
		}
		this.#link.relay(frame);
	}

	// -- Receiving ----------------------------------------------------------------------------

	#receive = (payload: unknown, from: string): void => {
		if (!isRecord(payload) || payload.kind !== this.#codec.game || !isId(from)) return;
		if (from === this.you) return;
		const id = payload.m;
		if (!isId(id)) return;
		if (payload.t === 'bye') {
			if (id === this.matchId) this.#drop(from);
			else this.#forgetOffer(id, from);
			return;
		}
		if (payload.t !== 'f') return;
		const info = this.#codec.parseInfo(payload.i);
		if (info === null) return;
		const now = this.#now();

		if (id !== this.matchId) {
			this.#hearOffer(id, info, from, now);
			return;
		}

		let peer = this.#peers.get(from);
		if (!peer) {
			if (this.#peers.size + 1 >= COOP_MAX_PLAYERS) return;
			peer = { id: from, at: now, synced: false };
			this.#peers.set(from, peer);
			this.peers = [...this.#peers.keys()];
		}
		peer.at = now;
		peer.synced = payload.ok === true;
		const at = this.#sentAt(payload, from, now);

		if ('s' in payload) this.#takeSnap(payload, from, at);
		if ('me' in payload) {
			const me = this.#codec.parseMe(payload.me);
			if (me !== null) this.#handlers.onMe?.(me, from, at);
		}
		if (Array.isArray(payload.a)) {
			for (const wire of payload.a.slice(0, 64)) {
				if (!isRecord(wire)) continue;
				if (wire.to !== undefined && wire.to !== this.you) continue;
				const act = this.#codec.parseAct(wire.v);
				if (act !== null) this.#handlers.onAct?.(act, from);
			}
		}
	};

	/** When a frame was built, on this device's clock; its arrival when it carries no send time */
	#sentAt(payload: Record<string, unknown>, from: string, now: number): number {
		const ts = payload.ts;
		if (typeof ts !== 'number' || !Number.isFinite(ts)) return now;
		let clock = this.#clocks.get(from);
		if (!clock) {
			clock = new PeerClock();
			this.#clocks.set(from, clock);
		}
		return Math.min(now, clock.observe(ts, now));
	}

	#takeSnap(payload: Record<string, unknown>, from: string, at: number): void {
		const seq = typeof payload.n === 'number' ? payload.n : 0;
		if (seq <= (this.#snapSeq.get(from) ?? -1)) return;
		// Two keepers: the lower id keeps the world, so everyone settles on the same one
		if (this.keeper !== null && this.keeper !== from && keeperBefore(this.keeper, from)) {
			if (this.#peers.has(this.keeper) || this.keeper === this.you) return;
		}
		const snap = this.#codec.parseSnap(payload.s);
		if (snap === null) return;
		this.#snapSeq.set(from, seq);
		this.#setKeeper(from);
		const first = !this.#synced;
		this.#synced = true;
		this.#handlers.onSnap?.(snap, from, at);
		if (first && this.info !== null) this.#handlers.onJoined?.(this.info);
	}

	#hearOffer(id: string, info: Info, from: string, now: number): void {
		const offer = this.#offers.get(id);
		const players = offer ? [...new Set([...offer.players, from])] : [from];
		this.#offers.set(id, { matchId: id, info, players, at: now });
		if (!offer || offer.players.length !== players.length) this.#publishOffers();
		else this.#offers.get(id)!.at = now;
	}

	#forgetOffer(id: string, from: string): void {
		const offer = this.#offers.get(id);
		if (!offer) return;
		const players = offer.players.filter((player) => player !== from);
		if (players.length === 0) this.#offers.delete(id);
		else this.#offers.set(id, { ...offer, players });
		this.#publishOffers();
	}

	#publishOffers(): void {
		this.offers = [...this.#offers.values()];
		this.#handlers.onOffers?.(this.offers);
	}

	#expire(now: number): void {
		for (const peer of [...this.#peers.values()]) {
			if (now - peer.at > COOP_PEER_TTL_MS) this.#drop(peer.id);
		}
		let changed = false;
		for (const offer of [...this.#offers.values()]) {
			if (now - offer.at > COOP_PEER_TTL_MS) {
				this.#offers.delete(offer.matchId);
				changed = true;
			}
		}
		if (changed) this.#publishOffers();
		// Nobody left who has the world: back from a gap, carry on with this player's own one; a
		// joiner whose keeper vanished before the first snapshot runs the match the game built from
		// its info (the seed) instead of waiting forever. Two such joiners settle like two keepers.
		const stranded =
			this.matchId !== null &&
			!this.#synced &&
			this.keeper === null &&
			![...this.#peers.values()].some((peer) => peer.synced) &&
			now - this.#joinedAt > COOP_PEER_TTL_MS;
		if (stranded) {
			this.#synced = true;
			this.#setKeeper(this.you);
		}
		if (this.matchId !== null && this.keeper === null && this.#synced) this.#elect();
	}

	#drop(id: string): void {
		if (!this.#peers.delete(id)) return;
		this.#snapSeq.delete(id);
		this.#clocks.delete(id);
		this.peers = [...this.#peers.keys()];
		this.#handlers.onPeerGone?.(id);
		if (this.keeper === id) this.#elect();
	}

	/** The keeper left: the synced player with the lowest id takes over */
	#elect(): void {
		const candidates = [...this.#peers.values()].filter((peer) => peer.synced).map((p) => p.id);
		if (this.#synced) candidates.push(this.you);
		candidates.sort((a, b) => (keeperBefore(a, b) ? -1 : keeperBefore(b, a) ? 1 : 0));
		this.#setKeeper(candidates[0] ?? null);
	}

	#setKeeper(id: string | null): void {
		const was = this.keeping;
		this.keeper = id;
		if (was !== this.keeping) this.#handlers.onKeeper?.(this.keeping);
	}
}
