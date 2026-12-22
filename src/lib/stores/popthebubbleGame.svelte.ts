/*
 * Pop the Bubble's store: wraps the pure bubble rules with steering, splitting and feeding,
 * sound, effects and the personal best. The simulation is a plain object the canvas reads every
 * frame; only what the HUD shows is reactive.
 *
 * Squad mates play in one shared world through a CoopSession. Whoever keeps the world runs the
 * full rules (stepWorld) with the mates' bubbles in it and sends snapshots; everyone else mirrors
 * them (stepMirror). Each player moves their own bubble locally and owns their score: what the
 * keeper sees a mate's bubble eat, swallow or lose goes to that mate as an action. Alone, the
 * session simply keeps this player's own world and sends nothing.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { prefersReducedMotion } from '#lib/game/loop.js';
import {
	COOP_PEER_TTL_MS,
	CoopSession,
	type CoopLink,
	type CoopOffer,
	squadLink
} from '#lib/game/coop/session.svelte.js';
import {
	COMBO_MS,
	DASH_COOLDOWN_MS,
	FEED_MIN_RADIUS,
	SPAWN_SHIELD_MS,
	SPLIT_MIN_RADIUS,
	START_RADIUS,
	type PowerKind
} from '#lib/game/popthebubble/config.js';
import { POWER_COLORS } from '#lib/game/popthebubble/props.js';
import {
	BUBBLE_CODEC,
	RUNNING,
	applySnap,
	encodeMe,
	encodeSnap,
	type BubbleAct,
	type BubbleInfo,
	type BubbleMe,
	type BubbleSnap
} from '#lib/game/popthebubble/online.js';
import {
	NO_INPUT,
	addThrownChip,
	createGame,
	creditBurst,
	creditPellet,
	creditSwallow,
	dashPlayer,
	distance,
	grantPower,
	loseCell,
	playerCells,
	removeMate,
	respawnPlayer,
	setMate,
	splitPlayer,
	stepMirror,
	stepWorld,
	takeOverWorld,
	throwChip,
	totalRadius,
	type BubbleEvent,
	type BubbleState,
	type Pellet
} from '#lib/game/popthebubble/step.js';
import { drawArenaPreview, type Effect } from '#lib/game/popthebubble/render.js';
import { highscores, type Highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';

export type PopthebubbleStatus = 'ready' | 'playing' | 'paused' | 'over';

export const POPTHEBUBBLE_BEST = ['popthebubble', 'score'] as const;

const MAX_EFFECTS = 80;
const CALLOUT_MS = 1600;
/** Chips eaten within this time add up in one popup */
const TALLY_MS = 420;
const TRAIL_EVERY_MS = 34;

/** Something worth shouting across the board */
export type Callout =
	| { kind: 'power'; power: PowerKind }
	| { kind: 'golden' }
	| { kind: 'jackpot' }
	| { kind: 'burst' }
	| { kind: 'streak'; count: number };
const SHAKE_MS = 220;
/** Chips this player's bubble covers stay hidden this long while the keeper's word travels */
const CLAIM_MS = 700;
/** A chip this player threw is shown locally until the keeper's copy can be in a snapshot */
const THROWN_MS = 350;

export type BubbleSession = CoopSession<BubbleInfo, BubbleMe, BubbleSnap, BubbleAct>;

export interface PopthebubbleOptions {
	/** Injected for tests; defaults to the browser's local high scores */
	scores?: () => Highscores;
	/** Fixed seeds for tests; a fresh random seed per run otherwise */
	seed?: () => number;
	/** The line to the squad; the squad relay by default, a fake in tests */
	link?: CoopLink;
	/** The clock the session runs on */
	now?: () => number;
}

export class PopthebubbleGame {
	status = $state<PopthebubbleStatus>('ready');
	score = $state(0);
	bestScore = $state<number | null>(null);
	isNewBest = $state(false);

	// The HUD, copied from the rules state after every tick
	radius = $state(START_RADIUS);
	rank = $state(1);
	total = $state(1);
	kills = $state(0);
	/** Score multiplier of the swallow streak */
	combo = $state(1);
	/** How many bubbles the player is spread over, 1 or 2 */
	pieces = $state(1);
	/** The split and feed buttons light up when they would do something */
	canSplit = $state(false);
	canFeed = $state(false);
	/** Seconds left on the running power-ups */
	boosts = $state<Record<PowerKind, number>>({ magnet: 0, shield: 0, turbo: 0 });
	/** 0 to 1: how far the dash has recharged */
	dashReady = $state(1);
	/** 0 to 1: time left to keep the swallow streak going */
	comboLeft = $state(0);
	callout = $state<(Callout & { id: number }) | null>(null);
	/** Biggest size and best streak of the run, for the result */
	peakRadius = $state(START_RADIUS);
	bestCombo = $state(1);

	/** Simulation state, deliberately not reactive */
	state: BubbleState;
	effects: Effect[] = [];
	timeMs = 0;
	shakeMs = 0;
	readonly reducedMotion = prefersReducedMotion();
	/** The shared world with squad mates; alone it just keeps this player's own world */
	readonly session: BubbleSession;

	#random: Random;
	#dir = { x: 0, y: 0 };
	#scores: () => Highscores;
	#seed: () => number;
	/** Seed of the current match, which joiners build the starting board from */
	#matchSeed = 0;
	/** A clock that never resets, for the hidden and thrown chips below */
	#clock = 0;
	/** Chips this player's bubble covers on a mirrored world: id to when they may show again */
	#claimed = new Map<number, number>();
	/** Chips this player threw on a mirrored world, shown until the keeper's copy arrives */
	#thrown: { pellet: Pellet; until: number }[] = [];
	/** How long this player has waited in a joined world for its first snapshot */
	#waitedMs = 0;
	#calloutMs = 0;
	#calloutId = 0;
	#trailMs = 0;
	#tally: { effect: Effect; count: number } | null = null;

	constructor({
		scores = highscores,
		seed = randomSeed,
		link = squadLink(),
		now = () => Date.now()
	}: PopthebubbleOptions = {}) {
		this.#scores = scores;
		this.#seed = seed;
		this.session = new CoopSession(BUBBLE_CODEC, link, now);
		this.bestScore = this.#scores().get(POPTHEBUBBLE_BEST);
		this.#random = createRandom(this.#seed());
		this.state = createGame(this.#random);
		this.#sync();
	}

	/**
	 * Whether the world should keep running: while playing, and also while paused or out as long
	 * as mates are in the same world (only this player idles then).
	 */
	get ticking(): boolean {
		if (this.status === 'playing') return true;
		return this.session.shared && (this.status === 'paused' || this.status === 'over');
	}

	// -- Running --------------------------------------------------------------------------------

	/** Starts a new world; with a squad, mates can join it */
	start(): void {
		this.#matchSeed = this.#seed();
		this.#random = createRandom(this.#matchSeed);
		this.state = createGame(this.#random);
		this.timeMs = 0;
		this.#fresh();
		this.session.host({ seed: this.#matchSeed });
	}

	/** Joins a mate's running world: the board from its seed until the keeper's snapshot lands */
	join(offer: CoopOffer<BubbleInfo>): void {
		this.session.join(offer);
		this.#matchSeed = offer.info.seed;
		this.#random = createRandom(this.#matchSeed);
		this.state = createGame(this.#random);
		// A spot of this player's own, not the middle where the keeper started
		respawnPlayer(this.state, createRandom(this.#seed()));
		this.#fresh();
	}

	/** Another go: back into the running world while mates are in it, a new world otherwise */
	retry(): void {
		if (!this.session.shared) {
			this.start();
			return;
		}
		respawnPlayer(this.state, createRandom(this.#seed()));
		this.#fresh();
	}

	#fresh(): void {
		this.effects = [];
		this.shakeMs = 0;
		this.isNewBest = false;
		this.#dir = { x: 0, y: 0 };
		this.#claimed.clear();
		this.#thrown = [];
		this.#waitedMs = 0;
		this.callout = null;
		this.#tally = null;
		this.peakRadius = START_RADIUS;
		this.bestCombo = 1;
		this.#sync();
		this.status = 'playing';
	}

	pause(): void {
		if (this.status === 'playing') this.status = 'paused';
		this.#dir = { x: 0, y: 0 };
	}

	resume(): void {
		if (this.status === 'paused') this.status = 'playing';
	}

	togglePause(): void {
		if (this.status === 'playing') this.pause();
		else if (this.status === 'paused') this.resume();
	}

	/** Quits the run and leaves the shared world (the mates play on) */
	forfeit(): void {
		if (this.status !== 'playing' && this.status !== 'paused') return;
		this.#finish();
		this.session.leave();
	}

	/** Continues a finished run after the result sheet spent a revival token */
	revive(): void {
		if (this.status !== 'over') return;
		const { score, kills } = this.state;
		const radius = Math.max(START_RADIUS, this.state.player.radius * 0.6);
		if (this.session.shared) {
			// The world is shared: rather than clearing rivals for everyone, come back somewhere safe
			respawnPlayer(this.state, createRandom(this.#seed()));
			this.state.score = score;
			this.state.kills = kills;
			this.state.player.radius = radius;
		} else {
			const player = this.state.player;
			this.state.status = 'playing';
			this.state.shard = null;
			player.radius = radius;
			player.mergeMs = 0;
			this.state.boosts.shield = SPAWN_SHIELD_MS;
			// Clear the area so the revival is not instantly lost again
			this.state.ais = this.state.ais.filter(
				(ai) => distance(ai.x, ai.y, player.x, player.y) > 420
			);
		}
		this.isNewBest = false;
		this.status = 'playing';
		this.#sync();
	}

	// -- The shared world -----------------------------------------------------------------------

	/** Starts listening to the squad (the page calls this on mount): mates' worlds become offers */
	online(): void {
		this.session.open({
			onSnap: (snap) => this.#onSnap(snap),
			onMe: (me, from) => this.#onMe(me, from),
			onAct: (act, from) => this.#onAct(act, from),
			onPeerGone: (id) => removeMate(this.state, id),
			onKeeper: (keeping) => {
				if (keeping) takeOverWorld(this.state, this.#random);
			}
		});
	}

	/** Leaves the shared world and stops listening (the page calls this on destroy) */
	offline(): void {
		this.session.close();
		this.state.mates = [];
	}

	#onSnap(snap: BubbleSnap): void {
		if (this.status === 'ready' || this.session.keeping) return;
		const gone = applySnap(this.state, snap, (id) => this.#claimed.has(id));
		for (const ai of gone) this.#pop(ai.x + (ai.ox ?? 0), ai.y + (ai.oy ?? 0), ai.radius * 1.2);
		for (const { pellet } of this.#thrown) this.state.pellets.push(pellet);
	}

	#onMe(me: BubbleMe, from: string): void {
		if (this.status === 'ready') return;
		const cells: [number, number, number][] = [];
		for (let at = 0; at < me.c.length; at += 3) cells.push([me.c[at], me.c[at + 1], me.c[at + 2]]);
		setMate(this.state, from, this.session.nameOf(from), cells, me.d[0], me.d[1], {
			shield: ((me.b ?? 0) & RUNNING.shield) !== 0,
			magnet: ((me.b ?? 0) & RUNNING.magnet) !== 0,
			fast: ((me.b ?? 0) & RUNNING.fast) !== 0
		});
	}

	#onAct(act: BubbleAct, from: string): void {
		if (this.status === 'ready') return;
		if (act.t === 'feed') {
			// Only the keeper's world takes the chip; everyone else sees it in the next snapshot
			if (this.session.keeping)
				addThrownChip(this.state, { x: act.x, y: act.y, vx: act.vx, vy: act.vy, area: act.a });
			return;
		}
		// What the keeper saw is the keeper's call: from anyone else it is stale news
		if (from !== this.session.keeper) return;
		for (const event of this.#credit(act)) this.#handle(event);
		this.#sync();
		if (this.state.status === 'over' && this.status !== 'over') this.#finish();
	}

	#credit(act: Exclude<BubbleAct, { t: 'feed' }>): BubbleEvent[] {
		switch (act.t) {
			case 'eat':
				return creditPellet(this.state, act.c, act.k, act.a, act.x, act.y);
			case 'kill':
				return creditSwallow(this.state, act.c, act.r, act.x, act.y, act.g === 1);
			case 'power':
				return grantPower(this.state, act.k, act.x, act.y);
			case 'burst':
				return creditBurst(this.state, act.c, act.x, act.y);
			case 'lost':
				return loseCell(this.state, act.c, act.x, act.y);
		}
	}

	/** Turns what the keeper's world did to a mate's bubble into an action for that mate */
	#tell(event: BubbleEvent): void {
		switch (event.type) {
			case 'mate-eat':
				this.session.send(
					{
						t: 'eat',
						c: event.cell,
						k: event.kind,
						a: round1(event.area),
						x: r(event.x),
						y: r(event.y)
					},
					event.owner
				);
				break;
			case 'mate-swallow':
				this.session.send(
					{
						t: 'kill',
						c: event.cell,
						r: round1(event.radius),
						x: r(event.x),
						y: r(event.y),
						...(event.golden ? { g: 1 as const } : {})
					},
					event.owner
				);
				break;
			case 'mate-power':
				this.session.send({ t: 'power', k: event.kind, x: r(event.x), y: r(event.y) }, event.owner);
				break;
			case 'mate-burst':
				this.session.send({ t: 'burst', c: event.cell, x: r(event.x), y: r(event.y) }, event.owner);
				break;
			case 'mate-lost':
				this.session.send({ t: 'lost', c: event.cell, x: r(event.x), y: r(event.y) }, event.owner);
				break;
		}
	}

	// -- Input ----------------------------------------------------------------------------------

	setDirection(x: number, y: number): void {
		this.#dir = { x, y };
	}

	/** A burst of speed along the heading */
	dash(): void {
		if (this.status !== 'playing' || !dashPlayer(this.state)) return;
		soundManager().play('whoosh', 0.9);
		const { x, y, radius } = this.state.player;
		this.#ring(x, y, radius * 1.3, 320, '#ffffff');
		this.#sync();
	}

	/** Splits the bubble in two; both halves are smaller and faster */
	split(): void {
		if (this.status !== 'playing') return;
		if (!splitPlayer(this.state)) return;
		soundManager().play('ability-split', 0.8);
		this.#sync();
	}

	/** Throws a chip ahead, shrinking the bubble */
	feed(): void {
		if (this.status !== 'playing') return;
		const chip = throwChip(this.state);
		if (!chip) return;
		if (this.#mirroring) {
			// The keeper's world gets the real chip; this one is only shown until it arrives
			this.session.send({
				t: 'feed',
				x: r(chip.x),
				y: r(chip.y),
				vx: r(chip.vx),
				vy: r(chip.vy),
				a: round1(chip.area)
			});
			chip.id = -chip.id - 1000;
			this.#thrown.push({ pellet: chip, until: this.#clock + THROWN_MS });
		}
		soundManager().play('whoosh', 0.5);
		this.#sync();
	}

	/** In someone else's world: this device mirrors their snapshots */
	get #mirroring(): boolean {
		return this.session.inMatch && !this.session.keeping;
	}

	// -- The loop -------------------------------------------------------------------------------

	update(dtMs: number): void {
		if (this.status === 'ready') return;
		if (!this.ticking) {
			// Alone, a pause or the end freezes the world
			if (this.status === 'over') this.#ageEffects(dtMs);
			return;
		}
		this.timeMs += dtMs;
		this.#clock += dtMs;
		this.#adoptOrphanedWorld(dtMs);
		// Paused or out, this player only idles; the shared world runs on
		const input =
			this.status === 'playing' ? { dirX: this.#dir.x, dirY: this.#dir.y } : { ...NO_INPUT };
		if (this.#mirroring) {
			const events: BubbleEvent[] = [];
			for (const id of stepMirror(this.state, input, dtMs, events)) {
				this.#claimed.set(id, this.#clock + CLAIM_MS);
			}
			for (const event of events) this.#handle(event);
			this.#expireLocal();
		} else {
			for (const event of stepWorld(this.state, input, this.#random, dtMs)) this.#handle(event);
		}
		this.session.tick(
			() => encodeMe(this.state, input.dirX, input.dirY),
			() => encodeSnap(this.state)
		);
		this.#trail(dtMs);
		if (this.#calloutMs > 0) {
			this.#calloutMs -= dtMs;
			if (this.#calloutMs <= 0) this.callout = null;
		}
		this.#ageEffects(dtMs);
		this.shakeMs = Math.max(0, this.shakeMs - dtMs);
		this.#sync();
		if (this.state.status === 'over' && this.status !== 'over') this.#finish();
	}

	/**
	 * Joined a world whose keeper vanished before a single snapshot came: nobody can hand it over,
	 * so this player keeps the board they built from the seed.
	 */
	#adoptOrphanedWorld(dtMs: number): void {
		const session = this.session;
		if (!session.inMatch || session.synced || session.keeper !== null || session.peers.length > 0) {
			this.#waitedMs = 0;
			return;
		}
		this.#waitedMs += dtMs;
		if (this.#waitedMs < COOP_PEER_TTL_MS) return;
		session.host({ seed: this.#matchSeed });
		takeOverWorld(this.state, this.#random);
	}

	#expireLocal(): void {
		for (const [id, until] of this.#claimed) if (until <= this.#clock) this.#claimed.delete(id);
		if (this.#thrown.length === 0) return;
		const keep = this.#thrown.filter((entry) => entry.until > this.#clock);
		if (keep.length === this.#thrown.length) return;
		const gone = new Set(
			this.#thrown.filter((e) => e.until <= this.#clock).map((e) => e.pellet.id)
		);
		this.state.pellets = this.state.pellets.filter((pellet) => !gone.has(pellet.id));
		this.#thrown = keep;
	}

	/** Draws the bubble onto the shared score card */
	drawBoard = (context: CanvasRenderingContext2D, x: number, y: number, size: number): void => {
		drawArenaPreview(context, this.state, x, y, size);
	};

	// -- Internals ------------------------------------------------------------------------------

	#handle(event: BubbleEvent): void {
		switch (event.type) {
			case 'eat':
				this.#ring(event.x, event.y, 10, 220);
				this.#tallyChip(event.score);
				soundManager().play(event.kind === 'gpu' ? 'chime' : 'pickup', 0.5);
				break;
			case 'swallow':
				this.#pop(event.x, event.y, event.radius * 1.5, event.golden ? '#f5c83a' : undefined);
				this.#ring(event.x, event.y, event.radius * 2, 480);
				if (event.byPlayer) {
					this.#popup(event.x, event.y, `+${event.score}`, Math.min(2.2, 1.3 + event.combo * 0.15));
					this.bestCombo = Math.max(this.bestCombo, event.combo);
					if (event.golden) {
						this.#shout({ kind: 'jackpot' });
						this.#ring(event.x, event.y, event.radius * 6, 700, '#f5c83a');
						soundManager().play('chime', 1);
					} else if (event.combo > 1) this.#shout({ kind: 'streak', count: event.combo });
					this.shakeMs = Math.min(340, 130 + event.radius * 5);
					soundManager().play('pop', Math.min(1, 0.5 + event.radius / 100 + event.combo * 0.05));
				} else {
					soundManager().play('pop', 0.35);
				}
				break;
			case 'merge':
				this.#ring(event.x, event.y, event.radius * 1.6, 380);
				soundManager().play('splash', 0.6);
				break;
			case 'spawn':
				break;
			case 'golden':
				this.#shout({ kind: 'golden' });
				soundManager().play('chime', 0.8);
				break;
			case 'power':
				this.#shout({ kind: 'power', power: event.kind });
				this.#ring(event.x, event.y, 70, 450, POWER_COLORS[event.kind]);
				soundManager().play('pickup', 1);
				break;
			case 'burst':
				this.effects.push({
					kind: 'shards',
					x: event.x,
					y: event.y,
					size: 60,
					ageMs: 0,
					durationMs: 620
				});
				this.#trim();
				if (event.byPlayer) {
					this.#shout({ kind: 'burst' });
					this.shakeMs = 320;
				}
				soundManager().play('pop', event.byPlayer ? 1 : 0.3);
				break;
			case 'mate-power':
				this.#tell(event);
				this.#ring(event.x, event.y, 70, 450, POWER_COLORS[event.kind]);
				break;
			case 'mate-burst':
				this.#tell(event);
				this.effects.push({
					kind: 'shards',
					x: event.x,
					y: event.y,
					size: 60,
					ageMs: 0,
					durationMs: 620
				});
				this.#trim();
				break;
			case 'player-died':
				this.#pop(event.x, event.y, 60);
				this.shakeMs = SHAKE_MS;
				soundManager().play('pop', 1);
				break;
			case 'mate-eat':
				this.#tell(event);
				break;
			case 'mate-swallow':
				this.#tell(event);
				this.#pop(event.x, event.y, event.radius * 1.5);
				soundManager().play('pop', 0.35);
				break;
			case 'mate-lost':
				this.#tell(event);
				this.#pop(event.x, event.y, event.radius * 1.5);
				soundManager().play('pop', 0.4);
				break;
		}
	}

	#shout(callout: Callout): void {
		this.callout = { ...callout, id: ++this.#calloutId };
		this.#calloutMs = CALLOUT_MS;
	}

	#ring(x: number, y: number, size: number, durationMs: number, color?: string): void {
		this.effects.push({ kind: 'ring', x, y, size, color, ageMs: 0, durationMs });
		this.#trim();
	}

	/** Chips come in handfuls: they add up in one number over the bubble instead of a flurry */
	#tallyChip(score: number): void {
		const { x, y, radius } = this.state.player;
		const tally = this.#tally;
		if (tally && tally.effect.ageMs < TALLY_MS && this.effects.includes(tally.effect)) {
			tally.count += score;
			Object.assign(tally.effect, { x, y: y - radius - 8, ageMs: 120, text: `+${tally.count}` });
			tally.effect.size = Math.min(1.6, 0.9 + tally.count / 40);
			return;
		}
		this.#popup(x, y - radius - 8, `+${score}`, 0.9);
		this.#tally = { effect: this.effects[this.effects.length - 1], count: score };
	}

	/** Dashing and turbo leave a string of little bubbles behind */
	#trail(dtMs: number): void {
		const { dash, turbo } = this.state.boosts;
		if (this.reducedMotion || this.status !== 'playing' || (dash <= 0 && turbo <= 0)) return;
		this.#trailMs += dtMs;
		if (this.#trailMs < TRAIL_EVERY_MS) return;
		this.#trailMs = 0;
		for (const { x, y, radius } of playerCells(this.state)) {
			this.effects.push({
				kind: 'trail',
				x,
				y,
				size: radius * (dash > 0 ? 0.95 : 0.6),
				color: dash > 0 ? '#4fa8d8' : POWER_COLORS.turbo,
				ageMs: 0,
				durationMs: 380
			});
		}
		this.#trim();
	}

	#pop(x: number, y: number, size: number, color?: string): void {
		this.effects.push({ kind: 'pop', x, y, size, color, ageMs: 0, durationMs: 460 });
		this.#trim();
	}

	#popup(x: number, y: number, text: string, size = 1): void {
		if (!text) return;
		this.effects.push({ kind: 'popup', x, y, size, text, ageMs: 0, durationMs: 800 });
		this.#trim();
	}

	#trim(): void {
		if (this.effects.length > MAX_EFFECTS)
			this.effects.splice(0, this.effects.length - MAX_EFFECTS);
	}

	#ageEffects(dtMs: number): void {
		for (const effect of this.effects) effect.ageMs += dtMs;
		this.effects = this.effects.filter((effect) => effect.ageMs < effect.durationMs);
	}

	#sync(): void {
		const player = this.state.player;
		const cells = playerCells(this.state);
		this.score = this.state.score;
		this.radius = totalRadius(this.state);
		this.kills = this.state.kills;
		this.combo = this.state.combo;
		this.pieces = cells.length;
		this.peakRadius = Math.max(this.peakRadius, this.radius);
		const { magnet, shield, turbo, dashCooldown } = this.state.boosts;
		this.boosts.magnet = Math.ceil(magnet / 1000);
		this.boosts.shield = Math.ceil(shield / 1000);
		this.boosts.turbo = Math.ceil(turbo / 1000);
		// In steps, so the HUD does not redraw every frame; full only once it really is
		this.dashReady =
			dashCooldown > 0 ? Math.floor((1 - dashCooldown / DASH_COOLDOWN_MS) * 40) / 41 : 1;
		this.comboLeft = Math.round((this.state.comboMs / COMBO_MS) * 30) / 30;
		this.canSplit = !this.state.shard && player.radius >= SPLIT_MIN_RADIUS;
		this.canFeed = Math.max(...cells.map((cell) => cell.radius)) >= FEED_MIN_RADIUS;
		const largest = Math.max(...cells.map((cell) => cell.radius));
		const mates = this.state.mates.filter((mate) => mate.cells.length > 0);
		const rivals = this.state.ais.filter((ai) => !ai.golden);
		this.rank =
			1 +
			rivals.filter((ai) => ai.radius > largest).length +
			mates.filter((mate) => mate.cells.some((cell) => cell.radius > largest)).length;
		this.total = rivals.length + 1 + mates.length;
	}

	#finish(): void {
		this.#sync();
		const result = this.#scores().submit(POPTHEBUBBLE_BEST, this.state.score);
		this.isNewBest = result.isNewBest;
		this.bestScore = result.best;
		this.#dir = { x: 0, y: 0 };
		this.status = 'over';
	}
}

const r = (value: number) => Math.round(value);
const round1 = (value: number) => Math.round(value * 10) / 10;
