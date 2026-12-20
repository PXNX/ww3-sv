/*
 * Steel Arena's store: wraps the pure arena rules with the player's input, hull and stat
 * choices, sound, effects and the personal best. The simulation itself is a plain object the
 * canvas reads every frame; only the numbers the page chrome shows are reactive.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { prefersReducedMotion } from '#lib/game/loop.js';
import {
	MATE_SEND_MS,
	MATE_TTL_MS,
	parseSteelarenaMessage,
	type SteelMate
} from '#lib/game/steelarena/online.js';
import { career } from '#lib/game/career/store.svelte.js';
import { squad } from '#lib/stores/squad.svelte.js';
import {
	CLASSES,
	FIELD_REWARD_COINS,
	FIELD_REWARD_MS,
	HULL_UPGRADE_POINTS,
	MAX_STAT,
	STAT_CAP_STEPS,
	STAT_IDS,
	defaultStatCaps,
	fieldRewardXp,
	statCapId,
	type ArenaMode,
	type ClassId,
	type StatCaps,
	type StatId,
	type Stats
} from '#lib/game/steelarena/config.js';
import {
	applyClassChoice,
	createGame,
	distance,
	emptyStats,
	grantXp,
	isPlayerCamo,
	nearestEnemyAngle,
	spendStat,
	stepGame,
	type ArenaEvent,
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
	timeMs = 0;
	shakeMs = 0;
	readonly reducedMotion = prefersReducedMotion();
	/** Squad mates in this match, from the relay: drawn, but simulated on their own device */
	mates: SteelMate[] = [];

	#random: Random = createRandom(randomSeed());
	#move = { x: 0, y: 0 };
	#aim = { x: 1, y: 0 };
	#rewardMs = 0;
	/** The seed of this match, so every squad member builds the same map */
	#seed = 0;
	/** The squad relay subscription, while this page listens */
	#relayOff: (() => void) | null = null;
	/** Time since the last position went out */
	#relayMs = 0;

	constructor() {
		this.bestScore = highscores().get(STEELARENA_BEST);
		this.#random = createRandom(randomSeed());
		this.state = createGame(this.#random, 'ffa', this.#statCapsNow());
		this.#sync();
		this.#refreshStatCaps();
	}

	// -- Running --------------------------------------------------------------------------------

	/**
	 * Starts a match. A seed makes every squad member build the same map, and the match is
	 * relayed to the squad unless it came from one (share=false).
	 */
	start(mode: ArenaMode = this.mode, seed?: number, share = true): void {
		this.mode = mode;
		this.#seed = seed ?? randomSeed();
		this.#random = createRandom(this.#seed);
		this.state = createGame(this.#random, mode, this.#statCapsNow());
		this.effects = [];
		this.timeMs = 0;
		this.shakeMs = 0;
		this.isNewBest = false;
		this.choice = null;
		this.panelOpen = false;
		this.#rewardMs = 0;
		this.bonus = null;
		this.bonusMs = 0;
		this.mates = [];
		this.#relayMs = 0;
		this.releaseInputs();
		this.#sync();
		this.#refreshStatCaps();
		this.status = 'playing';
		if (share) this.#shareMatch();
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

	releaseInputs(): void {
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

	// -- The squad relay ------------------------------------------------------------------------

	/** Listens to the squad relay while the page is open: a mate's match opens the same map */
	online(): void {
		if (this.#relayOff) return;
		this.#relayOff = squad().onRelay(this.#onRelay);
	}

	offline(): void {
		this.#relayOff?.();
		this.#relayOff = null;
		this.mates = [];
	}

	#shareMatch(): void {
		squad().relay({ kind: 'steelarena', t: 'match', mode: this.mode, seed: this.#seed });
	}

	#shareState(): void {
		const player = this.state.player;
		squad().relay({
			kind: 'steelarena',
			t: 'state',
			x: Math.round(player.x),
			y: Math.round(player.y),
			angle: player.angle,
			turret: player.turret,
			classId: player.classId,
			hp: player.hp,
			maxHp: player.maxHp,
			level: player.level
		});
	}

	#onRelay = (payload: unknown, from: string): void => {
		const message = parseSteelarenaMessage(payload);
		if (!message) return;
		if (message.t === 'match') {
			// A mate started: on the start screen the same mode and seed open, so the map matches
			if (this.status === 'ready') this.start(message.mode, message.seed, false);
			return;
		}
		if (message.t === 'bye') {
			this.mates = this.mates.filter((mate) => mate.id !== from);
			return;
		}
		if (this.status !== 'playing' && this.status !== 'paused') return;
		const name = squad().members.find((member) => member.id === from)?.name ?? 'Mate';
		const mate: SteelMate = {
			id: from,
			name,
			x: message.x,
			y: message.y,
			angle: message.angle,
			turret: message.turret,
			classId: message.classId,
			hp: message.hp,
			maxHp: message.maxHp,
			level: message.level,
			at: Date.now()
		};
		this.mates = [...this.mates.filter((entry) => entry.id !== from), mate];
	};

	/** Sends this vehicle a few times a second and drops mates that went quiet */
	#relayStep(dtMs: number): void {
		if (this.mates.length > 0) {
			const at = Date.now();
			this.mates = this.mates.filter((mate) => at - mate.at <= MATE_TTL_MS);
		}
		if (this.status !== 'playing' || this.choice || this.panelOpen) return;
		this.#relayMs += dtMs;
		if (this.#relayMs < MATE_SEND_MS) return;
		this.#relayMs = 0;
		this.#shareState();
	}

	// -- The loop -------------------------------------------------------------------------------

	update(dtMs: number): void {
		this.#relayStep(dtMs);
		if (this.status === 'over') {
			this.#ageEffects(dtMs);
			return;
		}
		if (this.status !== 'playing' || this.choice || this.panelOpen) return;
		this.timeMs += dtMs;
		const events = stepGame(
			this.state,
			{ moveX: this.#move.x, moveY: this.#move.y, aimX: this.#aim.x, aimY: this.#aim.y },
			this.#random,
			dtMs
		);
		for (const event of events) this.#handle(event);
		this.#ageEffects(dtMs);
		this.shakeMs = Math.max(0, this.shakeMs - dtMs);
		this.#reward(dtMs);
		this.#sync();
		if (this.state.status === 'over') this.#finish();
	}

	/** Draws the player's hull onto the shared score card */
	drawBoard = (context: CanvasRenderingContext2D, x: number, y: number, size: number): void => {
		drawArenaPreview(context, this.state, x, y, size);
	};

	// -- Internals ------------------------------------------------------------------------------

	#handle(event: ArenaEvent): void {
		switch (event.type) {
			case 'shot':
				this.#spark(event.x, event.y, event.angle, CLASSES[event.classId].splash > 0);
				soundManager().play('fire', event.heavy ? 1 : 0.6);
				break;
			case 'hit':
				this.#spark(event.x, event.y, (event.x * 0.37 + event.y * 0.11) % (Math.PI * 2), false);
				soundManager().play('hit', 0.4);
				break;
			case 'shape-destroyed':
				this.#explode(event.x, event.y, event.kind === 'crate' ? 20 : 32, 380);
				this.#popup(event.x, event.y - 10, `+${event.xp}`);
				soundManager().play('explosion-small', 0.7);
				break;
			case 'enemy-destroyed':
				this.#explode(event.x, event.y, 44, 520);
				if (event.byPlayer) {
					this.#popup(event.x, event.y - 14, `+${event.xp}`);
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
			case 'player-hit':
				this.shakeMs = Math.max(this.shakeMs, 120);
				soundManager().play('thud', 0.6);
				break;
			case 'player-died':
				this.#explode(event.x, event.y, 70, 800);
				this.shakeMs = SHAKE_MS;
				soundManager().play('explosion-big', 1);
				break;
			case 'level-up':
				soundManager().play('chime', 0.8);
				break;
			case 'class-choice':
				soundManager().play('chime-big', 0.7);
				break;
			case 'spawn':
				break;
		}
	}

	#explode(x: number, y: number, size: number, durationMs: number): void {
		this.effects.push({ kind: 'explosion', x, y, size, ageMs: 0, durationMs });
		this.#trim();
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

	#popup(x: number, y: number, text: string): void {
		this.effects.push({
			kind: 'popup',
			x,
			y,
			size: 1,
			text,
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
		this.inEnemyZone = this.state.zones.some(
			(zone) =>
				zone.team !== this.state.playerTeam &&
				distance(zone.x, zone.y, player.x, player.y) <= zone.radius
		);
	}

	#finish(): void {
		this.#sync();
		squad().relay({ kind: 'steelarena', t: 'bye' });
		this.mates = [];
		const result = highscores().submit(STEELARENA_BEST, this.state.score);
		this.isNewBest = result.isNewBest;
		this.bestScore = result.best;
		this.choice = null;
		this.panelOpen = false;
		this.releaseInputs();
		this.status = 'over';
	}
}
