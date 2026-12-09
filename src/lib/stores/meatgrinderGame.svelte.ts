/*
 * Meat Grinder store: real-time 3-lane defense. Soviets march down, player sends soldiers up
 * through gates. Wraps the pure engine with rAF loop, pause and highscores.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { STRIKE_COST } from '#lib/game/meatgrinder/engine.js';
import {
	createState,
	send,
	strike,
	tick,
	type MeatGrinderState
} from '#lib/game/meatgrinder/engine.js';
import { highscores, type Highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

export type MeatGrinderStatus = 'ready' | 'playing' | 'paused' | 'over';

export const SCORE_KEY = ['meatgrinder', 'score'] as const;

/** Minimum gap between two kill cues (sound and haptic) */
const KILL_CUE_MS = 120;

export interface MeatGrinderOptions {
	reducedMotion?: boolean;
	scores?: () => Highscores;
	seed?: () => number;
}

export class MeatGrinderGame {
	status = $state<MeatGrinderStatus>('ready');
	score = $state(0);
	best = $state<number | null>(null);
	isNewBest = $state(false);
	baseHp = $state(100);
	wave = $state(1);
	ready = $state(0);
	kills = $state(0);
	/** Airstrike charge, 0 to 1 */
	strikeCharge = $state(0);
	/** Combo heat, 0 to 1 */
	heat = $state(0);
	// Raw: the engine hands over fresh arrays every frame, so deep proxies would only cost time
	gates = $state.raw<MeatGrinderState['gates']>([]);
	units = $state.raw<MeatGrinderState['units']>([]);

	readonly reducedMotion: boolean;
	#state: MeatGrinderState;
	#random: Random = createRandom(randomSeed());
	#scores: () => Highscores;
	#seed: () => number;
	#raf: number | null = null;
	#last = 0;
	/** When the last kill pop played; a grind kills every frame, so the cue is throttled */
	#lastPopAt = -Infinity;

	constructor({
		reducedMotion = false,
		scores = highscores,
		seed = randomSeed
	}: MeatGrinderOptions = {}) {
		this.reducedMotion = reducedMotion;
		this.#scores = scores;
		this.#seed = seed;
		this.#state = createState(createRandom(this.#seed()));
		this.#sync();
	}

	loadBest() {
		this.best = this.#scores().get(SCORE_KEY);
	}

	start() {
		this.stopLoop();
		this.#random = createRandom(this.#seed());
		this.#state = createState(this.#random);
		this.isNewBest = false;
		this.status = 'playing';
		this.#sync();
		this.#last = performance.now();
		this.#loop();
	}

	pause() {
		if (this.status !== 'playing') return;
		this.status = 'paused';
		this.stopLoop();
	}

	resume() {
		if (this.status !== 'paused') return;
		this.status = 'playing';
		this.#last = performance.now();
		this.#loop();
	}

	togglePause() {
		if (this.status === 'paused') this.resume();
		else this.pause();
	}

	sendLane(lane: number) {
		if (this.status !== 'playing') return;
		const before = this.#state.ready;
		this.#state = send(this.#state, lane);
		if (this.#state.ready !== before) soundManager().play('click');
		this.#sync();
	}

	/** Calls in the airstrike once it is charged; it hits every Soviet crowd on the field */
	airstrike() {
		if (this.status !== 'playing' || this.strikeCharge < 1) return;
		this.#state = strike(this.#state);
		soundManager().play('explosion-big');
		haptic().play(0.3);
		this.#sync();
	}

	forfeit() {
		if (this.status === 'over' || this.status === 'ready') return;
		this.#finish();
	}

	destroy() {
		this.stopLoop();
	}

	#loop = () => {
		if (this.status !== 'playing') return;
		const now = performance.now();
		const dt = Math.min(50, now - this.#last);
		this.#last = now;
		const prevKills = this.#state.kills;
		const prevWave = this.#state.wave;
		this.#state = tick(this.#state, dt, this.#random);
		if (this.#state.kills > prevKills && now - this.#lastPopAt >= KILL_CUE_MS) {
			this.#lastPopAt = now;
			soundManager().play('pop');
			haptic().play(0.04);
		}
		if (this.#state.wave > prevWave) {
			soundManager().play('chime');
			haptic().play(0.12);
		}
		this.#sync();
		if (this.#state.status === 'over') {
			haptic().play(0.35);
			this.#finish();
			return;
		}
		this.#raf = requestAnimationFrame(this.#loop);
	};

	#finish() {
		this.stopLoop();
		this.status = 'over';
		const result = this.#scores().submit(SCORE_KEY, this.#state.score);
		this.best = result.best;
		this.isNewBest = result.isNewBest;
		this.#sync();
	}

	#sync() {
		this.score = this.#state.score;
		this.baseHp = this.#state.baseHp;
		this.strikeCharge = this.#state.strike / STRIKE_COST;
		this.heat = this.#state.heat;
		this.wave = this.#state.wave;
		this.ready = this.#state.ready;
		this.kills = this.#state.kills;
		this.gates = this.#state.gates;
		this.units = this.#state.units;
	}

	private stopLoop() {
		if (this.#raf !== null) {
			cancelAnimationFrame(this.#raf);
			this.#raf = null;
		}
	}
}
