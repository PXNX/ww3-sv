/*
 * Meat Grinder game store: wraps the pure rules in engine.ts with pause, sounds and personal bests.
 *
 * Gameplay: walk through a row of three gates (blue = positive add/multiply, red = negative
 * subtract/divide), then a Soviet wave charges. Survivors carry over to the next round.
 * Score = total soldiers surviving across all completed rounds.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import {
	applyGate,
	chooseGate,
	createRun,
	enemyCount,
	generateWave,
	isPositive,
	resolveBattle,
	type Gate,
	type GateEvent,
	type RunState
} from '#lib/game/meatgrinder/engine.js';
import { highscores, type Highscores } from '#lib/services/highscore.js';
import { localStore } from '#lib/services/storage.js';

export type MeatGrinderStatus = 'ready' | 'playing' | 'paused' | 'over';

export const SCORE_KEY = ['meatgrinder', 'score'] as const;
const SAVE_KEY = 'meatgrinder:game';

/** Gates shown per round */
export const GATES_PER_ROUND = 3;

/** Starting soldier count */
export const STARTING_SOLDIER_COUNT = 12;

export interface MeatGrinderOptions {
	reducedMotion?: boolean;
	/** Injected for tests; defaults to the browser's local high scores */
	scores?: () => Highscores;
	/** Fixed seed for tests; a fresh random seed per run otherwise */
	seed?: () => number;
}

export class MeatGrinderGame {
	status = $state<MeatGrinderStatus>('ready');
	score = $state(0);
	round = $state(1);
	soldiers = $state(STARTING_SOLDIER_COUNT);
	enemies = $state(0);
	gates: Gate[] = [];
	lastEvent: GateEvent | null = null;
	isNewBest = $state(false);
	best = $state<number | null>(null);
	totalLost = $state(0);

	/** Simulation state, deliberately not reactive */
	state: RunState;

	readonly reducedMotion: boolean;
	#random: Random = createRandom(randomSeed());
	#scores: () => Highscores;
	#seed: () => number;

	constructor({
		reducedMotion = false,
		scores = highscores,
		seed = randomSeed
	}: MeatGrinderOptions = {}) {
		this.reducedMotion = reducedMotion;
		this.#scores = scores;
		this.#seed = seed;
		this.state = createRun(this.#random);
		this.#syncChrome();
	}

	/** Reads the stored best; call in the browser only */
	loadBest() {
		this.best = this.#scores().get(SCORE_KEY);
	}

	/** Start a fresh run */
	start() {
		this.#random = createRandom(this.#seed());
		this.state = createRun(this.#random);
		this.status = 'playing';
		this.score = STARTING_SOLDIER_COUNT;
		this.round = 1;
		this.soldiers = STARTING_SOLDIER_COUNT;
		this.enemies = this.state.enemies;
		this.gates = this.state.gates;
		this.lastEvent = null;
		this.isNewBest = false;
		this.totalLost = 0;
		this.#syncChrome();
	}

	pause() {
		if (this.status === 'playing') this.status = 'paused';
	}

	resume() {
		if (this.status === 'paused') this.status = 'playing';
	}

	togglePause() {
		if (this.status === 'paused') this.resume();
		else this.pause();
	}

	/** Player chose a gate by its index (0, 1, 2) */
	chooseGate(gateIndex: number) {
		if (this.state.over) return;
		const gate = this.state.gates.find((g) => g.id === String(gateIndex));
		if (!gate) return;

		const result = chooseGate(this.state, gate.id, this.#random);
		this.lastEvent = result.event;
		this.state = result.state;

		// Sync chrome
		this.score = this.state.score;
		this.round = this.state.round;
		this.soldiers = this.state.soldiers;
		this.enemies = this.state.enemies;
		this.totalLost = this.state.totalLost;

		if (this.state.over) {
			this.status = 'over';
			const result = this.#scores().submit(SCORE_KEY, this.score);
			this.isNewBest = result.isNewBest;
			this.best = result.best;
			localStore().remove(SAVE_KEY);
		} else {
			this.#syncChrome();
		}
	}

	#syncChrome() {
		localStore().write(SAVE_KEY, this.state);
	}

	/** Ends the run as a loss instead of leaving the page */
	forfeit() {
		if (this.state.over) return;
		this.finish();
	}

	destroy() {}

	/** Submit the final score and mark a new best if one was set */
	private finish() {
		this.state.over = true;
		this.status = 'over';
		this.score = this.state.score;
		const result = this.#scores().submit(SCORE_KEY, this.score);
		this.isNewBest = result.isNewBest;
		this.best = result.best;
		localStore().remove(SAVE_KEY);
	}

	get paused(): boolean {
		return this.status === 'paused';
	}
}
