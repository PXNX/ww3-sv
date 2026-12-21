/*
 * Steel Arena's store: wraps the pure arena rules with the player's input, hull and stat
 * choices, sound, effects and the personal best. The simulation itself is a plain object the
 * canvas reads every frame; only the numbers the page chrome shows are reactive.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { prefersReducedMotion } from '#lib/game/loop.js';
import { CoopSession, type CoopOffer } from '#lib/game/coop/session.svelte.js';
import { COOP_RENDER_DELAY_MS, Track } from '#lib/game/coop/smooth.js';
import { squad } from '#lib/stores/squad.svelte.js';
import { ArenaDecals } from '#lib/game/steelarena/decals.js';
import { DROP_COLORS } from '#lib/game/steelarena/overlay.js';
import {
	ArenaMirror,
	MAX_SHOTS,
	encodeMe,
	encodeShot,
	encodeWorld,
	steelCodec,
	type SteelAct,
	type SteelInfo,
	type SteelMe,
	type SteelSnap
} from '#lib/game/steelarena/online.js';
import { career } from '#lib/game/career/store.svelte.js';
import {
	ABILITIES,
	CLASSES,
	ENEMY_KINDS,
	FUEL_BLAST_RADIUS,
	FIELD_REWARD_COINS,
	FIELD_REWARD_MS,
	HULL_UPGRADE_POINTS,
	MAX_STAT,
	STAT_CAP_STEPS,
	STAT_IDS,
	defaultStatCaps,
	fieldRewardXp,
	statCapId,
	type AbilityId,
	type ArenaMode,
	type ClassId,
	type DropKindId,
	type StatCaps,
	type StatId,
	type Stats
} from '#lib/game/steelarena/config.js';
import {
	addAllyMine,
	addAllyShots,
	applyClassChoice,
	countKill,
	createGame,
	damagePlayer,
	playerRamDps,
	removeAlly,
	removeDrop,
	reportAlly,
	respawnPlayer,
	spreadFromHome,
	type Ally,
	distance,
	emptyStats,
	grantXp,
	isPlayerCamo,
	nearestEnemyAngle,
	spendStat,
	stepGame,
	type ArenaEvent,
	type ArenaInput,
	type ArenaState
} from '#lib/game/steelarena/step.js';
import { drawArenaPreview, type Effect } from '#lib/game/steelarena/render.js';
import { highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';

export type SteelarenaStatus = 'ready' | 'playing' | 'paused' | 'over';

export const STEELARENA_BEST = ['steelarena', 'score'] as const;

/** The most effects kept at once; older ones are dropped rather than growing without bound */
const MAX_EFFECTS = 90;
const SHAKE_MS = 260;
const CALLOUT_MS = 1700;

/** Something the announcer shouts over the field */
export type Callout =
	| { kind: 'streak'; count: number }
	| { kind: 'boss' }
	| { kind: 'boss-down' }
	| { kind: 'drop'; drop: DropKindId };

export class SteelarenaGame {
	status = $state<SteelarenaStatus>('ready');
	mode = $state<ArenaMode>('ffa');
	score = $state(0);
	bestScore = $state<number | null>(null);
	isNewBest = $state(false);
	/** Kills of the blue and red team, team deathmatch only */
	teamScores = $state<[number, number]>([0, 0]);

	// The HUD, copied from the rules state after every tick
	hp = $state(0);
	maxHp = $state(0);
	level = $state(1);
	xp = $state(0);
	xpNext = $state(1);
	statPoints = $state(0);
	kills = $state(0);
	classId = $state<ClassId>('scout');
	stats = $state<Stats>(emptyStats());
	/** Hulls waiting for a pick, or null */
	choice = $state<ClassId[] | null>(null);
	/** The stat card is up; the arena waits while it is open */
	panelOpen = $state(false);
	/** The player stands in the enemy spawn zone, under its missile guard */
	inEnemyZone = $state(false);
	/** A camo hull is hidden right now */
	camouflaged = $state(false);
	/** The hull's ability, and how far it has cooled down (1 is ready) */
	ability = $state<AbilityId>('dash');
	abilityReady = $state(1);
	/** Running boosts, in whole seconds left; 0 when off */
	overdriveLeft = $state(0);
	shieldLeft = $state(0);
	/** Kills in a row that are still warm */
	streak = $state(0);
	/** The boss on the field, or null */
	boss = $state<{ hp: number; maxHp: number } | null>(null);
	/** What the announcer is shouting; `id` changes with every new shout */
	callout = $state<(Callout & { id: number }) | null>(null);
	/** How many points each stat may hold in this run */
	statCaps = $state<StatCaps>(defaultStatCaps());
	/** The next cap raise for sale, per stat */
	capOffers = $state<Partial<Record<StatId, { id: string; cap: number; price: number }>>>({});
	/** The small reward paid for time on the field */
	bonus = $state<{ xp: number; coins: number } | null>(null);
	bonusMs = $state(0);
	/** How often the field bonus pays; a test can shorten it */
	rewardEveryMs = FIELD_REWARD_MS;

	/** Simulation state, deliberately not reactive */
	state: ArenaState;
	effects: Effect[] = [];
	/** Tread and scorch marks, for the canvas */
	readonly decals = new ArenaDecals();
	timeMs = 0;
	shakeMs = 0;
	readonly reducedMotion = prefersReducedMotion();
	/**
	 * The shared match with squad mates. Whoever starts a match keeps its world; mates who join
	 * mirror it and drive their own tank. Outside a squad it just runs the player's own match.
	 */
	readonly coop = new CoopSession<SteelInfo, SteelMe, SteelSnap, SteelAct>(steelCodec);
	/** Squad mates on the field, for the canvas */
	get mates(): readonly Ally[] {
		return this.state.allies.filter((ally) => ally.hp > 0);
	}

	#random: Random = createRandom(randomSeed());
	#move = { x: 0, y: 0 };
	#aim = { x: 1, y: 0 };
	#ability = false;
	#calloutMs = 0;
	#calloutId = 0;
	#rewardMs = 0;
	/** The seed of this match, so every squad member builds the same map */
	#seed = 0;
	/** This player's copy of the keeper's world, while a mate keeps it */
	#mirror = new ArenaMirror();
	/** Damage and XP the keeper owes each mate, sent once per frame instead of per hit */
	#owed = new Map<string, { hurt: number; xp: number; kills: number }>();
	/** Where each mate's tank was when, from their frames, so it is drawn gliding instead of jumping */
	#mateTracks = new Map<string, Track>();

	constructor() {
		this.bestScore = highscores().get(STEELARENA_BEST);
		this.#random = createRandom(randomSeed());
		this.state = createGame(this.#random, 'ffa', this.#statCapsNow());
		this.#sync();
		this.#refreshStatCaps();
	}

	/**
	 * Whether the loop should run: while playing, and whenever a squad may be watching. A shared
	 * world goes on for the mates while this player is paused, picking a hull or out, and a match
	 * without mates yet keeps telling the squad that it is there to join.
	 */
	get ticking(): boolean {
		if (this.status === 'playing') return true;
		return this.status !== 'ready' && (this.coop.shared || squad().inSquad);
	}

	// -- Running --------------------------------------------------------------------------------

	/**
	 * Starts a new match that this player keeps; squad mates see it and can join. The seed makes
	 * every device build the same map.
	 */
	start(mode: ArenaMode = this.mode): void {
		this.#begin(mode, randomSeed());
		this.coop.host({ mode, seed: this.#seed });
	}

	/** Joins a squad mate's running match: same map, and the world follows their snapshots */
	join(offer: CoopOffer<SteelInfo>): void {
		this.#begin(offer.info.mode, offer.info.seed);
		spreadFromHome(this.state, Math.random() * Math.PI * 2);
		this.coop.join(offer);
		this.state.persist = true;
	}

	/**
	 * Another go after falling: back into the running shared match while mates are in it,
	 * otherwise a new match of the same kind.
	 */
	retry(): void {
		if (this.coop.inMatch && this.coop.shared && this.status === 'over') {
			respawnPlayer(this.state, Math.random() * Math.PI * 2);
			this.isNewBest = false;
			this.choice = null;
			this.panelOpen = false;
			this.#rewardMs = 0;
			this.releaseInputs();
			this.#sync();
			this.status = 'playing';
			return;
		}
		this.start(this.mode);
	}

	#begin(mode: ArenaMode, seed: number): void {
		this.mode = mode;
		this.#seed = seed;
		this.#random = createRandom(this.#seed);
		this.state = createGame(this.#random, mode, this.#statCapsNow());
		this.effects = [];
		this.decals.reset();
		this.callout = null;
		this.boss = null;
		this.timeMs = 0;
		this.shakeMs = 0;
		this.isNewBest = false;
		this.choice = null;
		this.panelOpen = false;
		this.#rewardMs = 0;
		this.bonus = null;
		this.bonusMs = 0;
		this.#mirror.reset();
		this.#owed.clear();
		this.#mateTracks.clear();
		this.releaseInputs();
		this.#sync();
		this.#refreshStatCaps();
		this.status = 'playing';
	}

	pause(): void {
		if (this.status === 'playing') this.status = 'paused';
		this.releaseInputs();
	}

	resume(): void {
		if (this.status === 'paused') this.status = 'playing';
	}

	togglePause(): void {
		if (this.status === 'playing') this.pause();
		else if (this.status === 'paused') this.resume();
	}

	/** The back link during a run: ends it as a loss */
	forfeit(): void {
		if (this.status !== 'playing' && this.status !== 'paused') return;
		this.#finish();
	}

	/** Continues a finished run after the result sheet spent a revival token */
	revive(): void {
		if (this.status !== 'over') return;
		const player = this.state.player;
		this.state.status = 'playing';
		this.state.choice = null;
		player.hp = player.maxHp;
		player.lastHitMs = this.state.timeMs;
		// Clear the immediate area, so the revival is not instantly lost again
		this.state.bullets = this.state.bullets.filter(
			(bullet) => distance(bullet.x, bullet.y, player.x, player.y) > 280
		);
		this.state.enemies = this.state.enemies.filter(
			(enemy) => distance(enemy.x, enemy.y, player.x, player.y) > 340
		);
		this.isNewBest = false;
		this.status = 'playing';
		this.#sync();
	}

	// -- Input ----------------------------------------------------------------------------------

	setMove(x: number, y: number): void {
		this.#move = { x, y };
	}

	setAim(x: number, y: number): void {
		if (x === 0 && y === 0) return;
		this.#aim = { x, y };
	}

	/** Direction to the closest enemy, for touch play without an aim stick */
	autoAim(): number {
		return nearestEnemyAngle(this.state);
	}

	/** Asks for the hull's ability in the next step; ignored while it cools down */
	useAbility(): void {
		if (this.status !== 'playing' || this.panelOpen || this.choice) return;
		if (this.state.player.abilityMs > 0) {
			soundManager().play('click', 0.4);
			return;
		}
		this.#ability = true;
	}

	/** The controls of this step; a press counts once */
	#takeInput(): ArenaInput {
		const ability = this.#ability;
		this.#ability = false;
		return {
			moveX: this.#move.x,
			moveY: this.#move.y,
			aimX: this.#aim.x,
			aimY: this.#aim.y,
			ability
		};
	}

	releaseInputs(): void {
		this.#ability = false;
		this.#move = { x: 0, y: 0 };
	}

	// -- Choices --------------------------------------------------------------------------------

	spend(stat: StatId): void {
		if (!STAT_IDS.includes(stat)) return;
		if (!spendStat(this.state, stat)) return;
		soundManager().play('ui-tap');
		this.#sync();
	}

	choose(id: ClassId): void {
		if (!this.state.choice?.includes(id)) return;
		applyClassChoice(this.state, id);
		soundManager().play('chime-big');
		this.#popup(this.state.player.x, this.state.player.y - 28, `+${HULL_UPGRADE_POINTS}`);
		this.effects.push({
			kind: 'explosion',
			x: this.state.player.x,
			y: this.state.player.y,
			size: 40,
			ageMs: 0,
			durationMs: 500
		});
		this.#sync();
	}

	togglePanel(open = !this.panelOpen): void {
		this.panelOpen = open;
		if (open) this.releaseInputs();
	}

	// -- Stat cap and the field bonus ---------------------------------------------------------

	/** Fake News in the wallet, for the cap offer */
	get coins(): number {
		return career().profile.coins;
	}

	#statCapsNow(): StatCaps {
		const owned = career().profile.unlocked;
		const caps = defaultStatCaps();
		for (const stat of STAT_IDS) {
			for (const step of STAT_CAP_STEPS) {
				if (owned.includes(statCapId(stat, step.cap))) caps[stat] = step.cap;
			}
		}
		return caps;
	}

	#refreshStatCaps(): void {
		this.statCaps = { ...this.state.statCaps };
		const offers: Partial<Record<StatId, { id: string; cap: number; price: number }>> = {};
		for (const stat of STAT_IDS) {
			const next = STAT_CAP_STEPS.find((step) => step.cap > this.state.statCaps[stat]);
			if (next) offers[stat] = { id: statCapId(stat, next.cap), cap: next.cap, price: next.price };
		}
		this.capOffers = offers;
	}

	/** Buys the next raise of one stat's cap with Fake News; false when it is too expensive */
	buyStatCap(stat: StatId): boolean {
		const offer = this.capOffers[stat];
		if (!offer) return false;
		if (!career().buyUnlock(offer.id, offer.price)) return false;
		this.state.statCaps[stat] = offer.cap;
		this.#refreshStatCaps();
		soundManager().play('chime-big');
		return true;
	}

	// -- The shared match ----------------------------------------------------------------------

	/** Listens to the squad while the page is open: mates' matches show up to join */
	online(): void {
		this.coop.open({
			onSnap: (snap, _from, at) => this.#onSnap(snap, at),
			onMe: (me, from, at) => {
				if (!this.coop.inMatch) return;
				const known = this.state.allies.some((ally) => ally.id === from);
				reportAlly(this.state, from, this.coop.nameOf(from), me);
				let track = known ? this.#mateTracks.get(from) : undefined;
				if (!track) {
					track = new Track();
					this.#mateTracks.set(from, track);
				}
				track.push(at, me.x, me.y, [me.angle, me.turret]);
			},
			onAct: (act, from) => this.#onAct(act, from),
			onPeerGone: (id) => {
				removeAlly(this.state, id);
				this.#owed.delete(id);
				this.#mateTracks.delete(id);
			},
			onKeeper: (keeping) => {
				if (!keeping) return;
				// The keeper left: this device runs the world on from its last snapshot
				this.#mirror.reset();
				const you = this.coop.you;
				for (const bullet of this.state.bullets) if (bullet.by === you) delete bullet.by;
				for (const mine of this.state.mines) if (mine.by === you) delete mine.by;
			}
		});
	}

	offline(): void {
		this.coop.close();
		this.state.allies = [];
	}

	#onSnap(snap: SteelSnap, at: number): void {
		if (this.coop.keeping) return;
		const vanished = this.#mirror.apply(this.state, snap, this.coop.you, at);
		for (const puff of vanished) {
			if (!this.reducedMotion || puff.size > 40) this.#explode(puff.x, puff.y, puff.size, 420);
		}
		this.#sync();
	}

	#onAct(act: SteelAct, from: string): void {
		switch (act.t) {
			case 'fire':
				if (this.coop.keeping) addAllyShots(this.state, from, act.b);
				break;
			case 'mine':
				if (this.coop.keeping) addAllyMine(this.state, from, act);
				break;
			case 'take':
				if (this.coop.keeping) removeDrop(this.state, act.id);
				break;
			case 'hurt':
				if (this.status !== 'playing' && this.status !== 'paused') return;
				for (const event of damagePlayer(this.state, act.d)) this.#handle(event);
				this.#sync();
				if (this.state.player.hp <= 0) this.#finish();
				break;
			case 'xp':
				if (this.status !== 'playing' && this.status !== 'paused') return;
				this.#credit(act.xp, act.kills);
				break;
		}
	}

	/** XP for something this player destroyed in a world the keeper runs */
	#credit(xp: number, kills: number): void {
		const events: ArenaEvent[] = [];
		// The keeper sends plain XP; the streak is this player's own and pays on top
		let worth = kills > 0 ? 0 : xp;
		for (let i = 0; i < kills; i++) worth += countKill(this.state, xp / kills, events);
		worth = Math.round(worth);
		events.push(...grantXp(this.state, worth));
		for (const event of events) this.#handle(event);
		if (worth > 0) this.#popup(this.state.player.x, this.state.player.y - 22, `+${worth}`);
		this.#sync();
	}

	/** The keeper owes a mate damage or XP: summed up and sent with the next frame */
	#owe(id: string, hurt: number, xp: number, kill: boolean): void {
		if (id === this.coop.you) {
			// A shell of this device's own, fired before it took over the world
			this.#credit(xp, kill ? 1 : 0);
			return;
		}
		const owed = this.#owed.get(id) ?? { hurt: 0, xp: 0, kills: 0 };
		owed.hurt += hurt;
		owed.xp += xp;
		owed.kills += kill ? 1 : 0;
		this.#owed.set(id, owed);
	}

	#payOwed(): void {
		for (const [id, owed] of this.#owed) {
			if (owed.hurt > 0) this.coop.send({ t: 'hurt', d: Math.round(owed.hurt * 10) / 10 }, id);
			if (owed.xp > 0 || owed.kills > 0) {
				this.coop.send({ t: 'xp', xp: owed.xp, kills: owed.kills }, id);
			}
		}
		this.#owed.clear();
	}

	/** Sends this player's frame: their tank, and the world when they keep it */
	#coopTick(): void {
		if (!this.coop.inMatch) return;
		this.#payOwed();
		this.coop.tick(
			() =>
				encodeMe(
					this.state,
					isPlayerCamo(this.state),
					this.state.player.hp > 0 ? playerRamDps(this.state) : 0
				),
			() => encodeWorld(this.state, this.coop.you)
		);
	}

	// -- The loop -------------------------------------------------------------------------------

	update(dtMs: number): void {
		// With mates in the match the world never waits: not for a menu, a pick or a fallen player
		const shared = this.coop.shared;
		this.state.persist = shared;
		if (shared && this.status !== 'ready') {
			this.#updateShared(dtMs);
			return;
		}
		if (this.status === 'over') {
			this.#ageEffects(dtMs);
			this.#coopTick();
			return;
		}
		if (this.status !== 'playing' || this.choice || this.panelOpen) {
			this.#coopTick();
			return;
		}
		this.timeMs += dtMs;
		const events = stepGame(this.state, this.#takeInput(), this.#random, dtMs);
		for (const event of events) this.#handle(event);
		this.#coopTick();
		this.#ageEffects(dtMs);
		this.shakeMs = Math.max(0, this.shakeMs - dtMs);
		this.#reward(dtMs);
		this.#sync();
		if (this.state.status === 'over') this.#finish();
	}

	/** One frame of a match shared with squad mates, kept here or mirrored from the keeper */
	#updateShared(dtMs: number): void {
		const active = this.status === 'playing' && !this.panelOpen;
		const input = active
			? this.#takeInput()
			: { moveX: 0, moveY: 0, aimX: this.#aim.x, aimY: this.#aim.y };
		this.timeMs += dtMs;
		const alive = this.state.player.hp > 0;
		let events: ArenaEvent[];
		if (this.coop.keeping) {
			events = stepGame(this.state, input, this.#random, dtMs);
		} else {
			events = [];
			const fired = this.#mirror.step(this.state, input, dtMs, events, this.coop.now());
			// A barrage is more than one act may carry
			for (let i = 0; i < fired.shots.length && this.coop.keeper; i += MAX_SHOTS) {
				const shells = fired.shots.slice(i, i + MAX_SHOTS).map(encodeShot);
				this.coop.send({ t: 'fire', b: shells }, this.coop.keeper);
			}
			if (fired.mine && this.coop.keeper) {
				const { x, y, damage } = fired.mine;
				this.coop.send({ t: 'mine', x, y, damage }, this.coop.keeper);
			}
		}
		this.#placeMates();
		for (const event of events) this.#handle(event);
		this.#ageEffects(dtMs);
		this.shakeMs = Math.max(0, this.shakeMs - dtMs);
		if (alive && this.status === 'playing') this.#reward(dtMs);
		this.#sync();
		this.#coopTick();
		if (alive && this.state.player.hp <= 0 && this.status !== 'over') this.#finish();
	}

	/** Puts each mate's tank where their frames had it a moment ago, between two real positions */
	#placeMates(): void {
		const drawnAt = this.coop.now() - COOP_RENDER_DELAY_MS;
		for (const ally of this.state.allies) {
			const pose = this.#mateTracks.get(ally.id)?.sample(drawnAt);
			if (!pose) continue;
			ally.x = ally.tx = pose.x;
			ally.y = ally.ty = pose.y;
			ally.vx = ally.vy = 0;
			ally.angle = pose.angles[0] ?? ally.angle;
			ally.turret = pose.angles[1] ?? ally.turret;
		}
	}

	/** Draws the player's hull onto the shared score card */
	drawBoard = (context: CanvasRenderingContext2D, x: number, y: number, size: number): void => {
		drawArenaPreview(context, this.state, x, y, size);
	};

	// -- Internals ------------------------------------------------------------------------------

	#handle(event: ArenaEvent): void {
		switch (event.type) {
			case 'shot':
				if (CLASSES[event.classId].splash > 0) {
					const muzzle = CLASSES[event.classId].radius + CLASSES[event.classId].barrelLength;
					this.effects.push({
						kind: 'smoke',
						x: event.x + Math.cos(event.angle) * muzzle,
						y: event.y + Math.sin(event.angle) * muzzle,
						size: 9,
						ageMs: 0,
						durationMs: 480
					});
					this.#trim();
				}
				soundManager().play('fire', event.heavy ? 1 : 0.6);
				break;
			case 'hit':
				this.#spark(event.x, event.y, (event.x * 0.37 + event.y * 0.11) % (Math.PI * 2), false);
				if (event.damage) {
					this.#popup(event.x, event.y - 8, `${Math.round(event.damage)}`, '#ffffff', 0.72);
				}
				soundManager().play('hit', 0.4);
				break;
			case 'shape-destroyed':
				this.#explode(event.x, event.y, event.kind === 'crate' ? 20 : 32, 380);
				this.#popup(event.x, event.y - 10, `+${event.xp}`);
				soundManager().play('explosion-small', 0.7);
				break;
			case 'enemy-destroyed':
				this.#wreck(event.x, event.y, ENEMY_KINDS[event.kind].boss ? 120 : 44);
				if (event.byPlayer) {
					this.#popup(event.x, event.y - 14, `+${event.xp}`, undefined, 1.15);
					this.shakeMs = SHAKE_MS;
					soundManager().play('explosion-big', 0.8);
				} else {
					soundManager().play('explosion-small', 0.5);
				}
				break;
			case 'kamikaze':
				this.#explode(event.x, event.y, 38, 460);
				this.shakeMs = SHAKE_MS;
				soundManager().play('shahed-impact', 0.8);
				break;
			case 'ram':
				this.#spark(event.x, event.y, (event.x * 0.37 + event.y * 0.11) % (Math.PI * 2), true);
				this.#popup(event.x, event.y - 8, `${Math.max(1, Math.round(event.damage))}`);
				soundManager().play('impact-stone', 0.5);
				break;
			case 'mine-laid':
				this.effects.push({
					kind: 'smoke',
					x: event.x,
					y: event.y,
					size: 8,
					ageMs: 0,
					durationMs: 420
				});
				soundManager().play('click', 0.6);
				break;
			case 'mine-exploded':
				this.#explode(event.x, event.y, 52, 500);
				this.shakeMs = Math.max(this.shakeMs, 140);
				soundManager().play('mine-explosion', 0.8);
				break;
			case 'zone-strike':
				this.effects.push({
					kind: 'strike',
					x: event.x,
					y: event.y,
					size: 1,
					angle: event.angle,
					team: event.zone,
					ageMs: 0,
					durationMs: 520
				});
				this.#trim();
				if (event.onPlayer) {
					this.shakeMs = SHAKE_MS;
					soundManager().play('alarm', 0.8);
				} else {
					soundManager().play('explosion-small', 0.6);
				}
				break;
			case 'fuel-blast':
				this.#wreck(event.x, event.y, FUEL_BLAST_RADIUS * 0.8);
				this.#ring(event.x, event.y, FUEL_BLAST_RADIUS, '#f5a53a');
				this.shakeMs = SHAKE_MS;
				soundManager().play('explosion-big', 0.7);
				break;
			case 'blocked':
				this.#spark(event.x, event.y, (event.x + event.y) % (Math.PI * 2), true);
				soundManager().play('impact-stone', 0.35);
				break;
			case 'ability':
				this.#abilityFx(event.id, event.x, event.y);
				break;
			case 'streak':
				this.#shout({ kind: 'streak', count: event.count });
				soundManager().play('combo-up', 0.8);
				break;
			case 'pickup':
				this.#ring(event.x, event.y, 60, DROP_COLORS[event.kind]);
				this.#shout({ kind: 'drop', drop: event.kind });
				soundManager().play('pickup', 0.9);
				if (!this.coop.keeping && this.coop.keeper) {
					this.coop.send({ t: 'take', id: event.id }, this.coop.keeper);
				}
				break;
			case 'player-hit':
				this.shakeMs = Math.max(this.shakeMs, 120);
				soundManager().play('thud', 0.6);
				break;
			case 'player-died':
				this.#wreck(event.x, event.y, 70);
				this.shakeMs = SHAKE_MS;
				soundManager().play('explosion-big', 1);
				break;
			case 'level-up':
				this.#ring(this.state.player.x, this.state.player.y, 70, '#f5c83a');
				soundManager().play('chime', 0.8);
				break;
			case 'class-choice':
				soundManager().play('chime-big', 0.7);
				break;
			case 'spawn':
				break;
			case 'ally-hit':
				this.#owe(event.id, event.damage, 0, false);
				break;
			case 'ally-score':
				this.#owe(event.id, 0, event.xp, event.kill);
				break;
		}
	}

	#explode(x: number, y: number, size: number, durationMs: number): void {
		this.effects.push({ kind: 'explosion', x, y, size, ageMs: 0, durationMs });
		this.#trim();
	}

	/** Something heavy blew up: the blast, its shock wave and the mark it leaves */
	#wreck(x: number, y: number, size: number): void {
		this.#explode(x, y, size, 420 + size * 4);
		this.#ring(x, y, size * 1.5, 'rgba(255,255,255,0.9)');
		this.decals.scorch(x, y, size * 0.75, this.timeMs);
	}

	#ring(x: number, y: number, size: number, color: string): void {
		this.effects.push({ kind: 'ring', x, y, size, color, ageMs: 0, durationMs: 420 });
		this.#trim();
	}

	#abilityFx(id: AbilityId, x: number, y: number): void {
		switch (id) {
			case 'dash':
				soundManager().play('ability-dash', 0.8);
				break;
			case 'shield':
				this.#ring(x, y, 60, DROP_COLORS.shield);
				soundManager().play('zap', 0.6);
				break;
			case 'barrage':
				this.#ring(x, y, 80, '#f5c83a');
				this.shakeMs = Math.max(this.shakeMs, 140);
				soundManager().play('ability-blast', 0.8);
				break;
			case 'smoke':
				for (let i = 0; i < 9; i++) {
					const angle = (i / 9) * Math.PI * 2;
					this.effects.push({
						kind: 'smoke',
						x: x + Math.cos(angle) * 22,
						y: y + Math.sin(angle) * 22,
						size: 24,
						ageMs: 0,
						durationMs: 1300
					});
				}
				this.#trim();
				soundManager().play('whoosh', 0.7);
				break;
		}
	}

	#shout(callout: Callout): void {
		this.callout = { ...callout, id: ++this.#calloutId };
		this.#calloutMs = CALLOUT_MS;
	}

	#spark(x: number, y: number, angle: number, heavy: boolean): void {
		this.effects.push({
			kind: 'spark',
			x,
			y,
			size: heavy ? 26 : 14,
			angle,
			ageMs: 0,
			durationMs: 180
		});
		this.#trim();
	}

	#popup(x: number, y: number, text: string, color?: string, size = 1): void {
		this.effects.push({
			kind: 'popup',
			x,
			y,
			size,
			text,
			color,
			ageMs: 0,
			durationMs: 700
		});
		this.#trim();
	}

	#trim(): void {
		if (this.effects.length > MAX_EFFECTS)
			this.effects.splice(0, this.effects.length - MAX_EFFECTS);
	}

	#ageEffects(dtMs: number): void {
		for (const effect of this.effects) effect.ageMs += dtMs;
		this.effects = this.effects.filter((effect) => effect.ageMs < effect.durationMs);
		if (this.#calloutMs > 0) {
			this.#calloutMs -= dtMs;
			if (this.#calloutMs <= 0) this.callout = null;
		}
	}

	/** Every few minutes on the field pays a small bonus: a bit of XP and a Fake News coin */
	#reward(dtMs: number): void {
		if (this.bonusMs > 0) {
			this.bonusMs = Math.max(0, this.bonusMs - dtMs);
			if (this.bonusMs === 0) this.bonus = null;
		}
		this.#rewardMs += dtMs;
		if (this.#rewardMs < this.rewardEveryMs) return;
		this.#rewardMs -= this.rewardEveryMs;
		const xp = fieldRewardXp(this.state.player.level);
		const coins = career().grantCoins(FIELD_REWARD_COINS);
		for (const event of grantXp(this.state, xp)) this.#handle(event);
		this.bonus = { xp, coins };
		this.bonusMs = 4200;
		this.#popup(this.state.player.x, this.state.player.y - 26, `+${xp}`);
		soundManager().play('chime-big', 0.7);
	}

	#sync(): void {
		const player = this.state.player;
		this.score = this.state.score;
		this.hp = player.hp;
		this.maxHp = player.maxHp;
		this.level = player.level;
		this.xp = player.xp;
		this.xpNext = player.xpNext;
		this.statPoints = player.statPoints;
		this.kills = this.state.kills;
		this.classId = player.classId;
		this.stats = { ...player.stats };
		this.choice = this.state.choice ? [...this.state.choice] : null;
		this.teamScores = [...this.state.teamScores];
		this.camouflaged = isPlayerCamo(this.state);
		this.ability = CLASSES[player.classId].ability;
		// In coarse steps, so the button does not redraw sixty times a second
		const cooling = player.abilityMs / ABILITIES[this.ability].cooldownMs;
		this.abilityReady = Math.round((1 - Math.min(1, cooling)) * 40) / 40;
		if (player.abilityMs > 0 && this.abilityReady === 1) this.abilityReady = 0.975;
		this.overdriveLeft = Math.ceil(player.overdriveMs / 1000);
		this.shieldLeft = Math.ceil(player.shieldMs / 1000);
		this.streak = player.streak;
		this.#syncBoss();
		this.inEnemyZone = this.state.zones.some(
			(zone) =>
				zone.team !== this.state.playerTeam &&
				distance(zone.x, zone.y, player.x, player.y) <= zone.radius
		);
	}

	/** The boss bar, and a shout when one rolls in or goes down, for the keeper and mates alike */
	#syncBoss(): void {
		const boss = this.state.enemies.find((enemy) => ENEMY_KINDS[enemy.kind].boss);
		const live = this.status === 'playing' || this.status === 'paused';
		if (!boss) {
			if (this.boss && live) {
				this.#shout({ kind: 'boss-down' });
				soundManager().play('chime-big', 0.9);
			}
			if (this.boss) this.boss = null;
			return;
		}
		if (!this.boss && live) {
			this.#shout({ kind: 'boss' });
			soundManager().play('patrol-siren', 0.7);
		}
		const hp = Math.max(0, Math.round(boss.hp));
		if (this.boss?.hp !== hp) this.boss = { hp, maxHp: boss.maxHp };
	}

	#finish(): void {
		this.#sync();
		const result = highscores().submit(STEELARENA_BEST, this.state.score);
		this.isNewBest = result.isNewBest;
		this.bestScore = result.best;
		this.choice = null;
		this.panelOpen = false;
		this.releaseInputs();
		this.status = 'over';
	}
}
