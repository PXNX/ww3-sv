/*
 * Pop the Bubble's store: wraps the pure bubble rules with steering, splitting and feeding,
 * sound, effects and the personal best. The simulation is a plain object the canvas reads every
 * frame; only what the HUD shows is reactive.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { prefersReducedMotion } from '#lib/game/loop.js';
import { FEED_MIN_RADIUS, SPLIT_MIN_RADIUS, START_RADIUS } from '#lib/game/popthebubble/config.js';
import {
	createGame,
	distance,
	feedPlayer,
	playerCells,
	splitPlayer,
	stepGame,
	totalRadius,
	type BubbleEvent,
	type BubbleState
} from '#lib/game/popthebubble/step.js';
import { drawArenaPreview, type Effect } from '#lib/game/popthebubble/render.js';
import { highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';

export type PopthebubbleStatus = 'ready' | 'playing' | 'paused' | 'over';

export const POPTHEBUBBLE_BEST = ['popthebubble', 'score'] as const;

const MAX_EFFECTS = 80;
const SHAKE_MS = 220;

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

	/** Simulation state, deliberately not reactive */
	state: BubbleState;
	effects: Effect[] = [];
	timeMs = 0;
	shakeMs = 0;
	readonly reducedMotion = prefersReducedMotion();

	#random: Random = createRandom(randomSeed());
	#dir = { x: 0, y: 0 };

	constructor() {
		this.bestScore = highscores().get(POPTHEBUBBLE_BEST);
		this.#random = createRandom(randomSeed());
		this.state = createGame(this.#random);
		this.#sync();
	}

	// -- Running --------------------------------------------------------------------------------

	start(): void {
		this.#random = createRandom(randomSeed());
		this.state = createGame(this.#random);
		this.effects = [];
		this.timeMs = 0;
		this.shakeMs = 0;
		this.isNewBest = false;
		this.#dir = { x: 0, y: 0 };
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

	forfeit(): void {
		if (this.status !== 'playing' && this.status !== 'paused') return;
		this.#finish();
	}

	/** Continues a finished run after the result sheet spent a revival token */
	revive(): void {
		if (this.status !== 'over') return;
		const player = this.state.player;
		this.state.status = 'playing';
		this.state.shard = null;
		player.radius = Math.max(START_RADIUS, player.radius * 0.6);
		player.mergeMs = 0;
		// Clear the area so the revival is not instantly lost again
		this.state.ais = this.state.ais.filter((ai) => distance(ai.x, ai.y, player.x, player.y) > 420);
		this.isNewBest = false;
		this.status = 'playing';
		this.#sync();
	}

	// -- Input ----------------------------------------------------------------------------------

	setDirection(x: number, y: number): void {
		this.#dir = { x, y };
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
		if (!feedPlayer(this.state)) return;
		soundManager().play('whoosh', 0.5);
		this.#sync();
	}

	// -- The loop -------------------------------------------------------------------------------

	update(dtMs: number): void {
		if (this.status === 'over') {
			this.#ageEffects(dtMs);
			return;
		}
		if (this.status !== 'playing') return;
		this.timeMs += dtMs;
		const events = stepGame(
			this.state,
			{ dirX: this.#dir.x, dirY: this.#dir.y },
			this.#random,
			dtMs
		);
		for (const event of events) this.#handle(event);
		this.#ageEffects(dtMs);
		this.shakeMs = Math.max(0, this.shakeMs - dtMs);
		this.#sync();
		if (this.state.status === 'over') this.#finish();
	}

	/** Draws the bubble onto the shared score card */
	drawBoard = (context: CanvasRenderingContext2D, x: number, y: number, size: number): void => {
		drawArenaPreview(context, this.state, x, y, size);
	};

	// -- Internals ------------------------------------------------------------------------------

	#handle(event: BubbleEvent): void {
		switch (event.type) {
			case 'eat':
				this.effects.push({
					kind: 'ring',
					x: event.x,
					y: event.y,
					size: 10,
					ageMs: 0,
					durationMs: 220
				});
				this.#popup(event.x, event.y, `+${event.score}`);
				soundManager().play(event.kind === 'gpu' ? 'chime' : 'pickup', 0.5);
				break;
			case 'swallow':
				this.#pop(event.x, event.y, event.radius * 1.5);
				this.effects.push({
					kind: 'ring',
					x: event.x,
					y: event.y,
					size: event.radius * 2,
					ageMs: 0,
					durationMs: 480
				});
				if (event.byPlayer) {
					this.#popup(event.x, event.y, `+${event.score}`);
					if (event.combo > 1) this.#popup(event.x, event.y - 18, `×${event.combo}`);
					this.shakeMs = Math.min(340, 130 + event.radius * 5);
					soundManager().play('pop', Math.min(1, 0.5 + event.radius / 100 + event.combo * 0.05));
				} else {
					soundManager().play('pop', 0.35);
				}
				break;
			case 'merge':
				this.effects.push({
					kind: 'ring',
					x: event.x,
					y: event.y,
					size: event.radius * 1.6,
					ageMs: 0,
					durationMs: 380
				});
				soundManager().play('splash', 0.6);
				break;
			case 'spawn':
				break;
			case 'player-died':
				this.#pop(event.x, event.y, 60);
				this.shakeMs = SHAKE_MS;
				soundManager().play('pop', 1);
				break;
		}
	}

	#pop(x: number, y: number, size: number): void {
		this.effects.push({ kind: 'pop', x, y, size, ageMs: 0, durationMs: 460 });
		this.#trim();
	}

	#popup(x: number, y: number, text: string): void {
		if (!text) return;
		this.effects.push({ kind: 'popup', x, y, size: 1, text, ageMs: 0, durationMs: 650 });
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
		this.canSplit = !this.state.shard && player.radius >= SPLIT_MIN_RADIUS;
		this.canFeed = Math.max(...cells.map((cell) => cell.radius)) >= FEED_MIN_RADIUS;
		const largest = Math.max(...cells.map((cell) => cell.radius));
		this.rank = 1 + this.state.ais.filter((ai) => ai.radius > largest).length;
		this.total = this.state.ais.length + 1;
	}

	#finish(): void {
		this.#sync();
		const result = highscores().submit(POPTHEBUBBLE_BEST, this.state.score);
		this.isNewBest = result.isNewBest;
		this.bestScore = result.best;
		this.#dir = { x: 0, y: 0 };
		this.status = 'over';
	}
}
