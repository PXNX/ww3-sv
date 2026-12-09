/*
 * AGI Foundry store: wraps the pure rules with the animation loop, pause, sounds and highscores.
 * The page draws the state on a canvas and sends taps and keys back here.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import {
	attack as swing,
	build as placeBuilding,
	createFoundry,
	pointAt,
	press,
	release,
	tick,
	toggleTraining,
	type BuildKind,
	type FoundryEvent,
	type FoundryState
} from '#lib/game/agifoundry/foundry.js';
import { highscores, type Highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

export type FoundryStatus = 'ready' | 'playing' | 'paused' | 'over';

export const SCORE_KEY = ['agifoundry', 'score'] as const;

export interface FoundryOptions {
	reducedMotion?: boolean;
	scores?: () => Highscores;
	seed?: () => number;
}

export class AgiFoundryGame {
	status = $state<FoundryStatus>('ready');
	score = $state(0);
	best = $state<number | null>(null);
	isNewBest = $state(false);
	gpu = $state(0);
	compute = $state(0);
	integrity = $state(100);
	agiLevel = $state(0);
	agiProgress = $state(0);
	training = $state(false);
	wave = $state(0);
	carrying = $state(0);
	state = $state.raw<FoundryState | null>(null);
	/** An AGI level was reached: the page shows its celebration until dismissed */
	celebrating = $state(false);

	readonly reducedMotion: boolean;
	#scores: () => Highscores;
	#seed: () => number;
	#random: Random;
	#raf: number | null = null;
	#last = 0;
	/** Events of the last frames, for the page's effects */
	pending: FoundryEvent[] = [];

	constructor({
		reducedMotion = false,
		scores = highscores,
		seed = randomSeed
	}: FoundryOptions = {}) {
		this.reducedMotion = reducedMotion;
		this.#scores = scores;
		this.#seed = seed;
		this.#random = createRandom(this.#seed());
	}

	loadBest() {
		this.best = this.#scores().get(SCORE_KEY);
	}

	start() {
		this.stopLoop();
		this.#random = createRandom(this.#seed());
		this.state = createFoundry(this.#random);
		this.pending = [];
		this.isNewBest = false;
		this.celebrating = false;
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
		this.celebrating = false;
		this.status = 'playing';
		this.#last = performance.now();
		this.#loop();
	}

	togglePause() {
		if (this.status === 'paused') this.resume();
		else this.pause();
	}

	press(dx: number, dy: number) {
		if (!this.state) return;
		this.state = press(this.state, dx, dy);
	}

	release() {
		if (!this.state) return;
		this.state = release(this.state);
	}

	pointAt(x: number, y: number) {
		if (!this.state) return;
		this.state = pointAt(this.state, x, y);
	}

	/** Swings at the nearest saboteur in reach */
	attack() {
		if (!this.state || this.status !== 'playing') return;
		const next = swing(this.state);
		if (next === this.state) return;
		this.pending.push(...next.events);
		this.state = next;
		this.#sync();
		this.#react(next.events);
	}

	/** Places one building; false when the tile or the GPUs do not allow it */
	build(kind: BuildKind, x: number, y: number): boolean {
		if (!this.state || this.status !== 'playing') return false;
		const next = placeBuilding(this.state, kind, { x, y });
		if (next === this.state) return false;
		this.pending.push(...next.events);
		this.state = next;
		this.#sync();
		this.#react(next.events);
		return true;
	}

	toggleTraining() {
		if (!this.state) return;
		this.state = toggleTraining(this.state);
		this.training = this.state.training;
		soundManager().play('ui-toggle');
	}

	/** Closes the AGI celebration and picks the run up where it stopped */
	dismissCelebration() {
		this.celebrating = false;
		this.resume();
	}

	forfeit() {
		if (this.status === 'over' || this.status === 'ready') return;
		this.#finish();
	}

	destroy() {
		this.stopLoop();
	}

	#loop = () => {
		if (this.status !== 'playing' || !this.state) return;
		const now = performance.now();
		const dt = Math.min(50, now - this.#last);
		this.#last = now;
		const next = tick(this.state, dt, this.#random);
		this.pending.push(...next.events);
		this.state = next;
		this.#sync();
		this.#react(next.events);
		if (next.status === 'over') {
			this.#finish();
			return;
		}
		// The celebration covers the field and its controls, so the run waits behind it
		if (this.celebrating) {
			this.pause();
			return;
		}
		this.#raf = requestAnimationFrame(this.#loop);
	};

	#react(events: FoundryEvent[]) {
		for (const event of events) {
			switch (event.kind) {
				case 'collect':
					soundManager().play('pickup');
					haptic().play(0.05);
					break;
				case 'deliver':
					soundManager().play('chime');
					haptic().play(0.1);
					break;
				case 'build':
					soundManager().play('ui-tap');
					haptic().play(0.08);
					break;
				case 'agi':
					this.celebrating = true;
					soundManager().play('chime-big');
					haptic().play(0.25);
					break;
				case 'swing':
					soundManager().play('hit');
					haptic().play(0.08);
					break;
				case 'miss':
					soundManager().play('whoosh');
					break;
				case 'boss':
					soundManager().play('alarm');
					haptic().play(0.2);
					break;
				case 'boss-down':
					soundManager().play('explosion-big');
					haptic().play(0.4);
					break;
				case 'wave':
					soundManager().play('alarm');
					haptic().play(0.15);
					break;
				case 'hurt':
					soundManager().play('explosion-small');
					haptic().play(0.35);
					break;
				case 'wall-broken':
					soundManager().play('thud');
					break;
				case 'kill':
					soundManager().play('pop');
					break;
				default:
					break;
			}
		}
	}

	#finish() {
		this.stopLoop();
		this.status = 'over';
		const score = this.state?.score ?? 0;
		const result = this.#scores().submit(SCORE_KEY, score);
		this.best = result.best;
		this.isNewBest = result.isNewBest;
		this.#sync();
	}

	#sync() {
		const state = this.state;
		if (!state) return;
		this.score = state.score;
		this.gpu = state.gpu;
		this.compute = state.compute;
		this.integrity = state.integrity;
		this.agiLevel = state.agi.level;
		this.agiProgress = state.agi.progress;
		this.training = state.training;
		this.wave = state.wave;
		this.carrying = state.player.carrying;
	}

	private stopLoop() {
		if (this.#raf !== null) {
			cancelAnimationFrame(this.#raf);
			this.#raf = null;
		}
	}
}
