/*
 * Boxfight's canvas: a night at the fights. A camera follows two big cartoon boxers around the
 * ring, their limbs glide between poses, and every hit throws sparks, words and a jolt. Purely
 * visual: the stage reads the fight state and its events and never changes them.
 */
import {
	COUNT_MS,
	RING_WIDTH,
	type FightEvent,
	type FighterState,
	type FightState,
	type Side
} from './fight';
import { MOVES } from './moves';
import type { BoxerLook } from './ladder';

/** The strip the health bars cover, in CSS pixels */
const HUD_HEIGHT = 64;
const INK = '#111111';
const PAPER = '#ffffff';
const YELLOW = '#f5c83a';
const RED = '#e5484d';

/** Words the stage throws, in the player's language */
export interface StageWords {
	counter: string;
	parry: string;
	slip: string;
	guardBreak: string;
	rise: string;
	fight: string;
	round: (number: number) => string;
	combo: (count: number) => string;
}

export interface StageOptions {
	width: number;
	height: number;
	/** Milliseconds since the page opened, for idle bob and the crowd */
	time: number;
	reducedMotion: boolean;
	names: [string, string];
	looks: [BoxerLook, BoxerLook];
	words: StageWords;
	/** Height at the bottom covered by the controls, so the ring floor stays above it */
	bottomInset: number;
}

// -- Poses --------------------------------------------------------------------------------------

/** A boxer's joints, in ring units from the feet, facing right; y is up */
interface Pose {
	/** Sideways and upward shift of the hips */
	hipX: number;
	hipY: number;
	/** The chest against the hips: positive leans into the opponent */
	lean: number;
	headX: number;
	headY: number;
	frontX: number;
	frontY: number;
	backX: number;
	backY: number;
	footFront: number;
	footBack: number;
	/** How far the front foot is off the mat */
	lift: number;
	/** Whole-body tilt in radians: a fighter on the mat lies at about -90 degrees */
	tilt: number;
}

/**
 * The rules let two fighters stand closer than two big cartoon boxers can: each is drawn this much
 * further out, and the punches reach across.
 */
const SPREAD = 26;

const IDLE: Pose = {
	hipX: 0,
	hipY: 46,
	lean: 4,
	headX: 9,
	headY: 108,
	frontX: 30,
	frontY: 92,
	backX: 14,
	backY: 86,
	footFront: 17,
	footBack: -17,
	lift: 0,
	tilt: 0
};

/** How long each move spends reaching its pose, for the swing's easing */
function phaseOf(fighter: FighterState): 'windup' | 'strike' | 'recover' | null {
	const action = fighter.action;
	if (!action) return null;
	const spec = MOVES[action.move];
	if (action.elapsed < spec.windup) return 'windup';
	return action.elapsed < spec.windup + spec.active + 40 ? 'strike' : 'recover';
}

/** The pose a fighter is heading for right now */
function targetPose(fighter: FighterState, state: FightState, side: Side, time: number): Pose {
	const breath = Math.sin(time / 260 + side * 2);
	const pose: Pose = {
		...IDLE,
		hipY: IDLE.hipY + breath * 1.4,
		headY: IDLE.headY + breath * 2,
		frontY: IDLE.frontY + breath * 2.4,
		backY: IDLE.backY - breath * 1.6
	};

	const floored = state.phase === 'count' && state.downSide === side;
	const beaten = state.phase !== 'fight' && state.phase !== 'count' && fighter.health <= 0;
	if (floored || beaten) {
		// On the mat; the rise meter lifts them back onto an elbow and up
		const up = floored ? state.rise / 100 : 0;
		const tremble = floored ? Math.sin(time / 40) * up * 2 : 0;
		return {
			...pose,
			hipX: -8,
			hipY: 30 + tremble,
			lean: -4,
			headX: 2 + up * 10,
			headY: 92 + up * 6,
			frontX: 18,
			frontY: 50,
			backX: -20,
			backY: 60,
			footFront: 14,
			footBack: -6,
			tilt: -1.42 + up * 0.95
		};
	}
	if (state.phase === 'roundEnd' || state.phase === 'matchEnd') {
		const winner = state.phase === 'matchEnd' ? state.matchWinner : state.roundWinner;
		if (winner === side) {
			const hop = Math.abs(Math.sin(time / 170)) * 9;
			return {
				...pose,
				hipY: 48 + hop,
				headY: 112 + hop,
				frontX: 22,
				frontY: 146 + hop,
				backX: -18,
				backY: 146 + hop,
				lift: hop
			};
		}
		return { ...pose, headY: 98, headX: 13, frontY: 58, backY: 54, frontX: 18 };
	}

	const swing = phaseOf(fighter);
	if (swing && fighter.action) {
		const reach = MOVES[fighter.action.move].range;
		switch (fighter.action.move) {
			case 'jab':
				if (swing === 'windup') return { ...pose, lean: 0, frontX: 14, frontY: 94, headX: 6 };
				if (swing === 'strike') {
					return {
						...pose,
						hipX: 6,
						lean: 13,
						headX: 16,
						frontX: reach + 14,
						frontY: 102,
						footFront: 26
					};
				}
				return pose;
			case 'hook':
				if (swing === 'windup') {
					return { ...pose, lean: -9, headX: 2, backX: -30, backY: 90, frontX: 20, hipY: 42 };
				}
				if (swing === 'strike') {
					return {
						...pose,
						hipX: 10,
						hipY: 44,
						lean: 20,
						headX: 22,
						headY: 102,
						frontX: 8,
						frontY: 82,
						backX: reach + 14,
						backY: 106,
						footFront: 30,
						footBack: -22
					};
				}
				return { ...pose, lean: 9, backX: 28, backY: 74 };
			case 'grapple':
				if (swing === 'windup') {
					return {
						...pose,
						hipY: 34,
						lean: 16,
						headY: 92,
						headX: 20,
						frontX: 44,
						frontY: 66,
						backX: 36,
						backY: 56
					};
				}
				if (swing === 'strike') {
					return {
						...pose,
						hipY: 54,
						lean: -8,
						headY: 114,
						frontX: 40,
						frontY: 140,
						backX: 20,
						backY: 144
					};
				}
				return { ...pose, hipY: 36, lean: 20, frontX: 46, frontY: 30, backX: 36, backY: 26 };
			case 'super':
				if (swing === 'windup') {
					const shake = Math.sin(time / 22) * 2.4;
					return {
						...pose,
						hipY: 32,
						lean: 8 + shake,
						headY: 88,
						headX: 12 + shake,
						frontX: 2 + shake,
						frontY: 40,
						backX: 22,
						backY: 78
					};
				}
				if (swing === 'strike') {
					return {
						...pose,
						hipX: 18,
						hipY: 76,
						lean: 18,
						headX: 22,
						headY: 136,
						frontX: 52,
						frontY: 168,
						backX: -12,
						backY: 84,
						footFront: 24,
						footBack: -10,
						lift: 30
					};
				}
				return { ...pose, hipY: 38, lean: 10, frontX: 34, frontY: 70 };
		}
	}

	if (fighter.dodgeMs > 0) {
		const back = fighter.dodgeDir !== fighter.facing;
		return {
			...pose,
			hipY: 34,
			lean: back ? -24 : 18,
			headX: back ? -26 : 24,
			headY: 84,
			frontX: 16,
			frontY: 78,
			backX: 4,
			backY: 74,
			footFront: 26,
			footBack: -26
		};
	}
	if (fighter.downMs > 0) {
		return {
			...pose,
			hipY: 26,
			headY: 66,
			headX: -8,
			lean: -14,
			frontX: 20,
			frontY: 24,
			backX: -26,
			backY: 18,
			tilt: -0.5
		};
	}
	if (fighter.stunMs > 0) {
		const sway = Math.sin(time / 90) * 3;
		return {
			...pose,
			hipX: -5,
			lean: -16 + sway,
			headX: -14 + sway,
			headY: 101,
			frontX: 20,
			frontY: 60,
			backX: -16,
			backY: 58
		};
	}
	if (fighter.blocking) {
		return {
			...pose,
			hipY: 41,
			lean: 0,
			headX: 3,
			headY: 98,
			frontX: 21,
			frontY: 105,
			backX: 14,
			backY: 88
		};
	}
	return pose;
}

const POSE_KEYS = Object.keys(IDLE) as (keyof Pose)[];

// -- Effects -------------------------------------------------------------------------------------

interface Spark {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	max: number;
	size: number;
	color: string;
	/** Sweat falls and splashes, confetti flutters */
	kind: 'spark' | 'sweat' | 'confetti';
}

interface Word {
	text: string;
	x: number;
	y: number;
	life: number;
	max: number;
	size: number;
	color: string;
	tilt: number;
	/** Drawn on a spiky star */
	star: boolean;
	/** Announced over the ring, in screen space, instead of at a spot in it */
	banner?: boolean;
}

interface Ring {
	x: number;
	y: number;
	life: number;
	max: number;
	color: string;
	size: number;
}

const POWS = ['POW!', 'BAM!', 'WHAM!', 'BONK!', 'THWACK!'];

/** Everything that moves on the stage between two frames of the fight */
export class FightStage {
	#poses: [Pose, Pose] = [{ ...IDLE }, { ...IDLE }];
	#xs: [number, number] = [RING_WIDTH / 2 - 110, RING_WIDTH / 2 + 110];
	#walk: [number, number] = [0, 0];
	#moving: [number, number] = [0, 0];
	#ghosts: { side: Side; pose: Pose; x: number; facing: number; life: number }[] = [];
	#sparks: Spark[] = [];
	#words: Word[] = [];
	#rings: Ring[] = [];
	#cameraX = RING_WIDTH / 2;
	#zoom = 0;
	#shake = 0;
	#flash = 0;
	/** The crowd's mood: jumps on big hits, settles again */
	#cheer = 0;
	#last = 0;
	#round = 0;
	#count = 0;
	#countLife = 0;
	#pow = 0;

	/** Forgets the last bout */
	reset(): void {
		this.#sparks = [];
		this.#words = [];
		this.#rings = [];
		this.#ghosts = [];
		this.#round = 0;
		this.#shake = 0;
		this.#flash = 0;
		this.#countLife = 0;
		this.#zoom = 0;
	}

	/** Turns what happened in the fight into sparks, words and jolts */
	react(events: readonly FightEvent[], state: FightState, options: StageOptions): void {
		const { words } = options;
		for (const event of events) {
			switch (event.type) {
				case 'hit': {
					const target = this.#head(event.on);
					const force = event.move === 'super' ? 3 : event.move === 'jab' ? 1 : 2;
					this.#burst(target.x, target.y, 8 + force * 9, force);
					this.#rings.push({
						...target,
						life: 260,
						max: 260,
						size: 26 + force * 22,
						color: event.counter ? YELLOW : PAPER
					});
					this.#jolt(event.counter ? force * 4 + 4 : force * 3.4);
					this.#cheer = Math.min(1, this.#cheer + 0.14 * force);
					if (event.counter)
						this.#say(
							words.counter,
							target.x + 14 * (event.on === 0 ? -this.#side : this.#side),
							target.y + 38,
							YELLOW,
							14,
							true
						);
					else if (event.move !== 'jab') {
						this.#pow = (this.#pow + 1) % POWS.length;
						this.#say(
							POWS[this.#pow],
							target.x + 14 * (event.on === 0 ? -this.#side : this.#side),
							target.y + 36,
							PAPER,
							11 + force * 2,
							true
						);
					}
					if (event.combo > 2) {
						const from = this.#head(event.by);
						this.#say(words.combo(event.combo), from.x, from.y + 48, '#ffd6a0', 14, false);
					}
					if (event.move === 'super') this.#flash = 1;
					break;
				}
				case 'block': {
					const at = this.#guard(event.on);
					this.#burst(at.x, at.y, 6, 0.6, '#bcd4e6');
					this.#jolt(2);
					break;
				}
				case 'parry': {
					const at = this.#guard(event.on);
					this.#burst(at.x, at.y, 22, 1.6, '#8fe3ff');
					this.#rings.push({ ...at, life: 380, max: 380, size: 90, color: '#8fe3ff' });
					this.#say(words.parry, at.x, at.y + 44, '#8fe3ff', 15, true);
					this.#jolt(6);
					this.#cheer = Math.min(1, this.#cheer + 0.4);
					break;
				}
				case 'slip': {
					const at = this.#head(event.on);
					this.#say(words.slip, at.x, at.y + 34, '#c9f2b0', 14, false);
					break;
				}
				case 'guardBreak': {
					const at = this.#guard(event.on);
					this.#burst(at.x, at.y, 24, 1.8, '#d7e6f2');
					this.#say(words.guardBreak, at.x, at.y + 44, '#ff9d8a', 13, true);
					this.#jolt(8);
					break;
				}
				case 'super':
					this.#cheer = 1;
					break;
				case 'knockdown':
					this.#jolt(14);
					this.#cheer = 1;
					this.#count = 0;
					break;
				case 'count':
					this.#count = event.number;
					this.#countLife = 480;
					break;
				case 'rise': {
					const at = this.#head(event.side);
					this.#say(words.rise, at.x, at.y + 40, '#c9f2b0', 15, true);
					this.#cheer = 1;
					break;
				}
				case 'ko':
					this.#jolt(18);
					this.#flash = 1;
					this.#cheer = 1;
					this.#announce('K.O.!', RED, 0.3, 1900);
					break;
				case 'matchEnd':
					if (event.winner !== null) this.#confetti(options.reducedMotion ? 20 : 90);
					break;
				default:
					break;
			}
		}
		if (state.phase === 'fight' && state.round !== this.#round) {
			this.#round = state.round;
			this.#announce(words.round(state.round), PAPER, 0.13, 1100);
			this.#announce(words.fight, YELLOW, 0.2, 1300);
		}
	}

	#head(side: Side): { x: number; y: number } {
		const facing = side === 0 ? this.#side : -this.#side;
		return { x: this.#xs[side] + this.#poses[side].headX * facing, y: this.#poses[side].headY };
	}

	#guard(side: Side): { x: number; y: number } {
		const facing = side === 0 ? this.#side : -this.#side;
		return { x: this.#xs[side] + 26 * facing, y: 98 };
	}

	/** 1 while the red corner stands on the left */
	get #side(): 1 | -1 {
		return this.#xs[0] <= this.#xs[1] ? 1 : -1;
	}

	#jolt(strength: number): void {
		this.#shake = Math.min(20, Math.max(this.#shake, strength));
	}

	#say(
		text: string,
		x: number,
		y: number,
		color: string,
		size: number,
		star: boolean,
		max = 760
	): void {
		const tilt = ((this.#words.length % 3) - 1) * 0.1;
		this.#words.push({ text, x, y, life: max, max, size, color, tilt, star });
		if (this.#words.length > 7) this.#words.shift();
	}

	/** A line across the ring; `size` is a share of the canvas height */
	#announce(text: string, color: string, size: number, max: number): void {
		const row = this.#words.filter((word) => word.banner).length;
		this.#words.push({
			text,
			x: 0,
			y: row,
			life: max,
			max,
			size,
			color,
			tilt: -0.04,
			star: false,
			banner: true
		});
	}

	#burst(x: number, y: number, count: number, force: number, color?: string): void {
		const colors = [YELLOW, PAPER, '#ff8a4c'];
		for (let i = 0; i < count; i++) {
			const angle = Math.random() * Math.PI * 2;
			const speed = (90 + Math.random() * 190) * (0.7 + force * 0.4);
			const sweat = !color && i % 3 === 0;
			const max = 260 + Math.random() * 320;
			this.#sparks.push({
				x,
				y,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed + 60,
				life: max,
				max,
				size: 2 + Math.random() * 2.6 * force ** 0.5,
				color: color ?? (sweat ? '#a9dcf5' : colors[i % colors.length]),
				kind: sweat ? 'sweat' : 'spark'
			});
		}
		if (this.#sparks.length > 220) this.#sparks.splice(0, this.#sparks.length - 220);
	}

	#confetti(count: number): void {
		const colors = [YELLOW, RED, '#4fa8d8', '#7c8c5c', PAPER];
		for (let i = 0; i < count; i++) {
			const max = 2200 + Math.random() * 1600;
			this.#sparks.push({
				x: this.#cameraX + (Math.random() - 0.5) * 520,
				y: 260 + Math.random() * 160,
				vx: (Math.random() - 0.5) * 60,
				vy: -20 - Math.random() * 40,
				life: max,
				max,
				size: 3 + Math.random() * 3,
				color: colors[i % colors.length],
				kind: 'confetti'
			});
		}
	}

	/** Lets time pass for everything only the stage knows about */
	#advance(state: FightState, options: StageOptions): void {
		const elapsed = this.#last === 0 ? 16 : Math.min(50, options.time - this.#last);
		this.#last = options.time;
		const dt = elapsed / 1000;

		for (const side of [0, 1] as const) {
			const fighter = state.fighters[side];
			const target = targetPose(fighter, state, side, options.reducedMotion ? 0 : options.time);
			const swing = phaseOf(fighter);
			// Punches snap out, everything else flows
			const rate = swing === 'strike' ? 34 : swing === 'windup' ? 20 : fighter.stunMs > 0 ? 18 : 12;
			const blend = 1 - Math.exp(-rate * dt);
			const pose = this.#poses[side];
			for (const key of POSE_KEYS) pose[key] += (target[key] - pose[key]) * blend;

			const before = this.#xs[side];
			const x = fighter.x + (fighter.x < state.fighters[side === 0 ? 1 : 0].x ? -SPREAD : SPREAD);
			const jump = Math.abs(x - before) > 160;
			this.#xs[side] = jump ? x : before + (x - before) * (1 - Math.exp(-26 * dt));
			const moved = this.#xs[side] - before;
			this.#walk[side] += moved * 0.11;
			this.#moving[side] += (Math.min(1, Math.abs(moved)) - this.#moving[side]) * 0.2;

			const fast = fighter.dodgeMs > 0 || (swing === 'strike' && fighter.action?.move === 'super');
			const last = this.#ghosts.findLast((ghost) => ghost.side === side);
			if (fast && !options.reducedMotion && (!last || last.life < 170)) {
				this.#ghosts.push({
					side,
					pose: { ...pose },
					x: this.#xs[side],
					facing: fighter.facing,
					life: 210
				});
			}
		}
		for (const ghost of this.#ghosts) ghost.life -= elapsed;
		this.#ghosts = this.#ghosts.filter((ghost) => ghost.life > 0);

		for (const spark of this.#sparks) {
			spark.life -= elapsed;
			spark.vy -= (spark.kind === 'confetti' ? 14 : 620) * dt;
			if (spark.kind === 'confetti') spark.vx += Math.sin(options.time / 200 + spark.max) * 40 * dt;
			spark.x += spark.vx * dt;
			spark.y += spark.vy * dt;
			if (spark.y < 1) {
				spark.y = 1;
				spark.vy *= -0.35;
				spark.vx *= 0.6;
			}
		}
		this.#sparks = this.#sparks.filter((spark) => spark.life > 0);
		for (const word of this.#words) word.life -= elapsed;
		this.#words = this.#words.filter((word) => word.life > 0);
		for (const ring of this.#rings) ring.life -= elapsed;
		this.#rings = this.#rings.filter((ring) => ring.life > 0);
		this.#countLife = Math.max(0, this.#countLife - elapsed);
		this.#shake = Math.max(0, this.#shake - dt * 42);
		this.#flash = Math.max(0, this.#flash - dt * 4.5);
		this.#cheer = Math.max(0, this.#cheer - dt * 0.45);
	}

	/** Everything on the canvas for one frame */
	draw(ctx: CanvasRenderingContext2D, state: FightState, options: StageOptions): void {
		this.#advance(state, options);
		const { width, height, time, reducedMotion } = options;

		// The camera keeps both fighters in view and moves in when they trade up close
		const gap = Math.abs(this.#xs[0] - this.#xs[1]);
		const ground = height - options.bottomInset - Math.max(10, height * 0.05);
		const close = Math.min((ground * 0.7) / 128, width / 260);
		const heavy = state.freezeMs > 60 || state.phase === 'count' ? 1.1 : 1;
		const wanted = Math.min(close * heavy, width / (gap + 190));
		const middle = (this.#xs[0] + this.#xs[1]) / 2;
		const follow = this.#zoom === 0 ? 1 : 0.085;
		this.#zoom += (wanted - this.#zoom) * follow;
		const half = width / this.#zoom / 2;
		const edge = 70;
		const low = Math.min(RING_WIDTH / 2, half - edge);
		const high = Math.max(RING_WIDTH / 2, RING_WIDTH - half + edge);
		this.#cameraX += (Math.min(high, Math.max(low, middle)) - this.#cameraX) * follow;

		const zoom = this.#zoom;
		const jolt = reducedMotion ? 0 : this.#shake;
		const offsetX = Math.sin(time * 0.09) * jolt;
		const offsetY = Math.cos(time * 0.13) * jolt * 0.6;

		ctx.save();
		ctx.clearRect(0, 0, width, height);
		this.#drawHall(ctx, options, ground);
		ctx.translate(width / 2 + offsetX, ground + offsetY);
		ctx.scale(zoom, zoom);
		ctx.translate(-this.#cameraX, 0);
		this.#drawRing(ctx, false);

		for (const ghost of this.#ghosts) {
			ctx.globalAlpha = (ghost.life / 210) * 0.28;
			this.#drawBoxer(ctx, ghost.side, state, options, ghost);
			ctx.globalAlpha = 1;
		}
		// Whoever swings is drawn in front, so the glove lands on the face
		const back: Side = state.fighters[0].action && !state.fighters[1].action ? 1 : 0;
		this.#drawBoxer(ctx, back, state, options);
		this.#drawBoxer(ctx, back === 0 ? 1 : 0, state, options);
		this.#drawEffects(ctx);
		this.#drawRing(ctx, true);
		this.#drawWords(ctx, width);
		ctx.restore();
		this.#drawBanners(ctx, width, ground);

		if (this.#flash > 0 && !reducedMotion) {
			ctx.fillStyle = `rgba(255,255,255,${this.#flash * 0.55})`;
			ctx.fillRect(0, 0, width, height);
		}
		if (state.phase === 'count') this.#drawCount(ctx, state, options);
	}

	// -- The hall --------------------------------------------------------------------------------

	#drawHall(ctx: CanvasRenderingContext2D, options: StageOptions, ground: number): void {
		const { width, height, time, reducedMotion } = options;
		const sky = ctx.createLinearGradient(0, 0, 0, ground);
		sky.addColorStop(0, '#171225');
		sky.addColorStop(0.7, '#3a2440');
		sky.addColorStop(1, '#5b2f3e');
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, width, height);

		// Three rows of heads: the nearer, the bigger, and the more they jump
		const drift = (this.#cameraX - RING_WIDTH / 2) * this.#zoom;
		for (let row = 0; row < 3; row++) {
			const radius = height * (0.026 + row * 0.009);
			const y = ground - height * (0.4 - row * 0.085);
			const gap = radius * 2.7;
			const shift = drift * (0.12 + row * 0.1) + (row % 2) * gap * 0.5;
			const first = Math.floor(shift / gap) - 1;
			const count = Math.ceil(width / gap) + 3;
			for (let i = first; i < first + count; i++) {
				const seed = Math.abs((i * 7919 + row * 104729) % 97);
				const x = i * gap - shift;
				const mood = reducedMotion ? 0 : this.#cheer;
				const hop = Math.abs(Math.sin(time / (190 - mood * 60) + seed)) * radius * (0.12 + mood);
				ctx.fillStyle = ['#4a3558', '#5d4168', '#724e78'][row];
				ctx.beginPath();
				ctx.arc(x, y - hop, radius, 0, Math.PI * 2);
				ctx.fill();
				ctx.beginPath();
				ctx.ellipse(x, y - hop + radius * 2.2, radius * 1.35, radius * 1.5, 0, 0, Math.PI * 2);
				ctx.fill();
				if (mood > 0.35 && seed % 3 === 0) {
					// Arms up
					ctx.strokeStyle = ctx.fillStyle;
					ctx.lineWidth = radius * 0.5;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(x - radius, y - hop + radius);
					ctx.lineTo(x - radius * 1.5, y - hop - radius * 1.5);
					ctx.moveTo(x + radius, y - hop + radius);
					ctx.lineTo(x + radius * 1.5, y - hop - radius * 1.5);
					ctx.stroke();
				}
				// A camera goes off somewhere in the stands
				if (!reducedMotion && (Math.floor(time / 90) + seed * 31) % 701 < 2 + mood * 16) {
					ctx.fillStyle = 'rgba(255,255,255,0.9)';
					ctx.beginPath();
					ctx.arc(x + radius, y - hop, radius * 0.7, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}

		// Spotlights from the rig, swaying a little
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		for (let i = 0; i < 4; i++) {
			const top = width * (0.14 + i * 0.24);
			const sway = reducedMotion ? 0 : Math.sin(time / 1900 + i * 1.7) * width * 0.06;
			const beam = ctx.createLinearGradient(0, 0, 0, ground);
			beam.addColorStop(0, i % 2 ? 'rgba(120,170,255,0.2)' : 'rgba(255,214,140,0.24)');
			beam.addColorStop(1, 'rgba(255,220,160,0)');
			ctx.fillStyle = beam;
			ctx.beginPath();
			ctx.moveTo(top - 8, 0);
			ctx.lineTo(top + 8, 0);
			ctx.lineTo(top + sway + width * 0.13, ground);
			ctx.lineTo(top + sway - width * 0.13, ground);
			ctx.fill();
		}
		ctx.restore();
	}

	/** The ring in world units, y up as negative; the front rope is drawn over the fighters */
	#drawRing(ctx: CanvasRenderingContext2D, front: boolean): void {
		const left = -26;
		const right = RING_WIDTH + 26;
		ctx.lineJoin = 'round';
		if (front) {
			// Only the apron's edge covers the feet: ropes across the faces would hide the fight
			ctx.fillStyle = '#7d2230';
			ctx.fillRect(left - 40, 26, right - left + 80, 190);
			ctx.strokeStyle = INK;
			ctx.lineWidth = 3;
			ctx.strokeRect(left - 40, 26, right - left + 80, 190);
			ctx.fillStyle = 'rgba(255,255,255,0.12)';
			for (let x = left - 40; x < right + 40; x += 74) ctx.fillRect(x, 26, 37, 190);
			return;
		}
		// The mat, lit in the middle
		const mat = ctx.createLinearGradient(left, 0, right, 0);
		mat.addColorStop(0, '#b9ad86');
		mat.addColorStop(0.5, '#f3ecd0');
		mat.addColorStop(1, '#b9ad86');
		ctx.fillStyle = mat;
		ctx.beginPath();
		ctx.moveTo(left + 30, -22);
		ctx.lineTo(right - 30, -22);
		ctx.lineTo(right + 40, 27);
		ctx.lineTo(left - 40, 27);
		ctx.closePath();
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		ctx.stroke();
		ctx.save();
		ctx.translate(RING_WIDTH / 2, 3);
		ctx.scale(1, 0.26);
		ctx.strokeStyle = 'rgba(163,44,51,0.5)';
		ctx.lineWidth = 9;
		ctx.beginPath();
		ctx.arc(0, 0, 76, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = 'rgba(163,44,51,0.45)';
		star(ctx, 0, 0, 54, 24, 5);
		ctx.fill();
		ctx.restore();

		// Ropes and corner posts at the back
		const ropes = [
			{ y: -58, color: RED },
			{ y: -88, color: PAPER },
			{ y: -118, color: '#4fa8d8' }
		];
		for (const rope of ropes) {
			ctx.lineWidth = 7;
			ctx.strokeStyle = INK;
			ctx.beginPath();
			ctx.moveTo(left + 30, rope.y);
			ctx.quadraticCurveTo(RING_WIDTH / 2, rope.y + 9, right - 30, rope.y);
			ctx.stroke();
			ctx.lineWidth = 3.6;
			ctx.strokeStyle = rope.color;
			ctx.stroke();
		}
		for (const [x, color] of [
			[left + 30, RED],
			[right - 30, '#4fa8d8']
		] as const) {
			ctx.fillStyle = '#5c6470';
			ctx.lineWidth = 3;
			ctx.strokeStyle = INK;
			ctx.beginPath();
			ctx.roundRect(x - 6, -138, 12, 120, 4);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = color;
			ctx.beginPath();
			ctx.roundRect(x - 11, -126, 22, 78, 6);
			ctx.fill();
			ctx.stroke();
		}
	}

	// -- The boxers ------------------------------------------------------------------------------

	#drawBoxer(
		ctx: CanvasRenderingContext2D,
		side: Side,
		state: FightState,
		options: StageOptions,
		ghost?: { pose: Pose; x: number; facing: number }
	): void {
		const fighter = state.fighters[side];
		const look = options.looks[side];
		const pose = ghost?.pose ?? this.#poses[side];
		const x = ghost?.x ?? this.#xs[side];
		const facing = ghost?.facing ?? fighter.facing;
		const { time } = options;
		const bulk = look.bulk;
		const hurt = fighter.stunMs > 0 || fighter.downMs > 0 || fighter.health <= 0;
		const flash = !ghost && fighter.flashMs > 0 && state.phase === 'fight';

		// The shadow stays on the mat
		ctx.fillStyle = 'rgba(17,17,17,0.26)';
		ctx.beginPath();
		const lying = Math.min(1, Math.abs(pose.tilt) / 1.4);
		ctx.ellipse(x - facing * lying * 44, 3, 32 * bulk + lying * 30, 7, 0, 0, Math.PI * 2);
		ctx.fill();

		if (!ghost && fighter.action?.move === 'super' && phaseOf(fighter) !== 'recover') {
			this.#drawAura(ctx, x, time, options.reducedMotion);
		}

		ctx.save();
		ctx.translate(x, 0);
		ctx.scale(facing, 1);
		ctx.rotate(pose.tilt);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';

		const hip = { x: pose.hipX, y: -pose.hipY };
		const chest = { x: pose.hipX + pose.lean, y: -pose.hipY - 38 };
		const stride = Math.sin(this.#walk[side] * 2.2);
		const moving = this.#moving[side];
		const lift = Math.max(0, pose.lift);
		const footBack = { x: pose.footBack - stride * 7 * moving, y: -lift - moving * 3 };
		const footFront = { x: pose.footFront + stride * 7 * moving, y: -lift };
		const skin = flash ? PAPER : look.skin;
		const kit = flash ? PAPER : look.kit;
		const kitDark = flash ? PAPER : look.kitDark;
		const shade = flash ? PAPER : shaded(look.skin);

		// Back to front: far arm, legs, body, head, near arm
		const farShoulder = { x: chest.x - 9 * bulk, y: chest.y + 3 };
		const farGlove = { x: pose.backX, y: -pose.backY };
		const farInFront = pose.backX > 40;
		if (!farInFront) {
			limb(ctx, farShoulder, farGlove, 27, 'elbow', 10 * bulk, shade);
			glove(ctx, farGlove, 11.5, kitDark, 0);
		}
		limb(ctx, { x: hip.x - 7 * bulk, y: hip.y + 4 }, footBack, 26, 'knee', 12 * bulk, shade);
		boot(ctx, footBack, kitDark);
		limb(ctx, { x: hip.x + 7 * bulk, y: hip.y + 4 }, footFront, 26, 'knee', 12.5 * bulk, skin);
		boot(ctx, footFront, kit);

		// Torso
		ctx.lineWidth = 3;
		ctx.strokeStyle = INK;
		ctx.fillStyle = skin;
		ctx.beginPath();
		ctx.moveTo(hip.x - 12 * bulk, hip.y);
		ctx.quadraticCurveTo(chest.x - 23 * bulk, chest.y + 14, chest.x - 17 * bulk, chest.y - 5);
		ctx.quadraticCurveTo(chest.x, chest.y - 14, chest.x + 17 * bulk, chest.y - 5);
		ctx.quadraticCurveTo(chest.x + 22 * bulk, chest.y + 14, hip.x + 12 * bulk, hip.y);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = 'rgba(17,17,17,0.28)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(chest.x + 7, chest.y + 7, 7 * bulk, 0.3, 2.3);
		ctx.stroke();

		// Trunks with a white belt
		ctx.lineWidth = 3;
		ctx.strokeStyle = INK;
		ctx.fillStyle = kit;
		ctx.beginPath();
		ctx.moveTo(hip.x - 14 * bulk, hip.y - 6);
		ctx.lineTo(hip.x + 14 * bulk, hip.y - 6);
		ctx.lineTo(hip.x + 17 * bulk, hip.y + 17);
		ctx.lineTo(hip.x + 2, hip.y + 19);
		ctx.lineTo(hip.x, hip.y + 11);
		ctx.lineTo(hip.x - 2, hip.y + 19);
		ctx.lineTo(hip.x - 17 * bulk, hip.y + 17);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.roundRect(hip.x - 15 * bulk, hip.y - 11, 30 * bulk, 8, 3);
		ctx.fill();
		ctx.stroke();

		const head = { x: pose.headX, y: -pose.headY };
		drawHead(ctx, head, look, skin, {
			hurt,
			out: fighter.health <= 0,
			swinging: fighter.action !== null,
			blink: Math.floor(time / 130 + side * 11) % 31 === 0,
			swell: 1 - fighter.health / 100
		});

		if (farInFront) {
			limb(ctx, farShoulder, farGlove, 30, 'elbow', 11 * bulk, skin);
			glove(ctx, farGlove, 14.5, kit, 0.2);
		}
		const shoulder = { x: chest.x + 11 * bulk, y: chest.y + 3 };
		const nearGlove = { x: pose.frontX, y: -pose.frontY };
		limb(ctx, shoulder, nearGlove, 28, 'elbow', 11.5 * bulk, skin);
		glove(ctx, nearGlove, pose.frontX > 50 || pose.frontY > 130 ? 15 : 13, kit, 0);
		ctx.restore();

		if (ghost) return;
		// Stars circle a stunned head
		if (hurt && !options.reducedMotion) {
			const at = this.#head(side);
			const flat = Math.abs(pose.tilt) > 0.7;
			const cx = flat ? x - facing * 92 : at.x;
			const cy = flat ? -34 : -at.y - 26;
			for (let i = 0; i < 3; i++) {
				const angle = time / 190 + (i / 3) * Math.PI * 2;
				ctx.fillStyle = YELLOW;
				ctx.strokeStyle = INK;
				ctx.lineWidth = 1.6;
				star(ctx, cx + Math.cos(angle) * 21, cy + Math.sin(angle) * 6, 6, 2.6, 5);
				ctx.fill();
				ctx.stroke();
			}
		}
		// A ready counter glows on the gloves
		if (fighter.counterMs > 0) {
			ctx.strokeStyle = `rgba(245,200,58,${0.45 + Math.sin(time / 50) * 0.3})`;
			ctx.lineWidth = 4;
			ctx.beginPath();
			ctx.arc(x + pose.frontX * facing, -pose.frontY, 20, 0, Math.PI * 2);
			ctx.stroke();
		}
		if (fighter.blocking && fighter.parryMs > 0) {
			ctx.strokeStyle = 'rgba(143,227,255,0.85)';
			ctx.lineWidth = 4;
			ctx.beginPath();
			ctx.arc(
				x + 6 * facing,
				-92,
				40,
				facing > 0 ? -1.1 : Math.PI - 1.1,
				facing > 0 ? 1.1 : Math.PI + 1.1
			);
			ctx.stroke();
		}
	}

	#drawAura(ctx: CanvasRenderingContext2D, x: number, time: number, still: boolean): void {
		ctx.save();
		ctx.translate(x, -70);
		ctx.globalCompositeOperation = 'lighter';
		const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
		glow.addColorStop(0, 'rgba(255,196,60,0.65)');
		glow.addColorStop(1, 'rgba(255,90,40,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(-110, -110, 220, 220);
		ctx.restore();
		ctx.save();
		ctx.translate(x, -70);
		ctx.rotate(still ? 0 : time / 420);
		ctx.fillStyle = 'rgba(245,200,58,0.55)';
		star(ctx, 0, 0, 96, 52, 11);
		ctx.fill();
		ctx.restore();
	}

	// -- Effects ---------------------------------------------------------------------------------

	#drawEffects(ctx: CanvasRenderingContext2D): void {
		for (const ring of this.#rings) {
			const age = 1 - ring.life / ring.max;
			ctx.globalAlpha = 1 - age;
			ctx.strokeStyle = ring.color;
			ctx.lineWidth = 9 * (1 - age) + 1;
			ctx.beginPath();
			ctx.arc(ring.x, -ring.y, 8 + ring.size * Math.sqrt(age), 0, Math.PI * 2);
			ctx.stroke();
		}
		for (const spark of this.#sparks) {
			ctx.globalAlpha = Math.min(1, (spark.life / spark.max) * 1.8);
			ctx.fillStyle = spark.color;
			if (spark.kind === 'confetti') {
				ctx.save();
				ctx.translate(spark.x, -spark.y);
				ctx.rotate(spark.life / 160);
				ctx.fillRect(-spark.size, -spark.size / 2, spark.size * 2, spark.size);
				ctx.restore();
				continue;
			}
			if (spark.kind === 'spark') {
				// A streak along its flight
				ctx.strokeStyle = spark.color;
				ctx.lineWidth = spark.size;
				ctx.lineCap = 'round';
				ctx.beginPath();
				ctx.moveTo(spark.x, -spark.y);
				ctx.lineTo(spark.x - spark.vx * 0.035, -spark.y + spark.vy * 0.035);
				ctx.stroke();
				continue;
			}
			ctx.beginPath();
			ctx.arc(spark.x, -spark.y, spark.size, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	#drawWords(ctx: CanvasRenderingContext2D, width: number): void {
		// Everything above this line, in canvas pixels, belongs to the health bars
		const ceiling = (HUD_HEIGHT * ctx.canvas.width) / width;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		for (const word of this.#words) {
			if (word.banner) continue;
			const age = word.max - word.life;
			// Pops in past its size, hangs, then fades up and away
			const pop = age < 90 ? (age / 90) * 1.25 : age < 170 ? 1.25 - ((age - 90) / 80) * 0.25 : 1;
			ctx.save();
			ctx.globalAlpha = Math.min(1, word.life / 220);
			ctx.translate(word.x, -word.y - (age / word.max) * 16);
			const { a: zoom, f: top } = ctx.getTransform();
			const hidden = ceiling + word.size * zoom * 0.8 - top;
			if (hidden > 0) ctx.translate(0, hidden / zoom);
			ctx.rotate(word.tilt);
			ctx.scale(pop, pop);
			ctx.font = `800 ${word.size}px "Baloo 2", system-ui, sans-serif`;
			if (word.star) {
				const reach = ctx.measureText(word.text).width / 2 + word.size * 0.75;
				ctx.save();
				ctx.scale(1, Math.min(1, (word.size * 1.35) / reach));
				ctx.fillStyle = word.color;
				ctx.strokeStyle = INK;
				ctx.lineWidth = 3;
				star(ctx, 0, 0, reach, reach * 0.74, 13);
				ctx.fill();
				ctx.stroke();
				ctx.restore();
				ctx.fillStyle = INK;
				ctx.fillText(word.text, 0, 1);
			} else {
				ctx.lineWidth = word.size * 0.26;
				ctx.strokeStyle = INK;
				ctx.strokeText(word.text, 0, 0);
				ctx.fillStyle = word.color;
				ctx.fillText(word.text, 0, 0);
			}
			ctx.restore();
		}
	}

	#drawBanners(ctx: CanvasRenderingContext2D, width: number, ground: number): void {
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		for (const word of this.#words) {
			if (!word.banner) continue;
			const age = word.max - word.life;
			const slam = age < 160 ? 2.2 - (age / 160) * 1.2 : 1;
			const size = ground * word.size;
			ctx.save();
			ctx.globalAlpha = Math.min(1, age / 90, word.life / 220);
			ctx.translate(width / 2, ground * (word.size > 0.25 ? 0.46 : 0.36 + word.y * 0.19));
			ctx.rotate(word.tilt);
			ctx.scale(slam, slam);
			ctx.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`;
			ctx.lineWidth = size * 0.2;
			ctx.strokeStyle = INK;
			ctx.strokeText(word.text, 0, 0);
			ctx.fillStyle = word.color;
			ctx.fillText(word.text, 0, 0);
			ctx.restore();
		}
	}

	/** The referee's number, big over the ring, and what is left of the ten seconds */
	#drawCount(ctx: CanvasRenderingContext2D, state: FightState, options: StageOptions): void {
		const { width, height } = options;
		ctx.fillStyle = 'rgba(17,12,28,0.34)';
		ctx.fillRect(0, 0, width, height);
		const number = Math.min(10, Math.max(1, this.#count || 1));
		const pulse = 1 + (this.#countLife / 480) ** 2 * 0.5;
		const size = height * 0.26;
		ctx.save();
		ctx.translate(width / 2, height * 0.32);
		ctx.scale(pulse, pulse);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`;
		ctx.lineWidth = size * 0.16;
		ctx.strokeStyle = INK;
		ctx.strokeText(String(number), 0, 0);
		ctx.fillStyle = state.phaseMs < COUNT_MS * 0.35 ? RED : PAPER;
		ctx.fillText(String(number), 0, 0);
		ctx.restore();
	}
}

// -- Drawing helpers -----------------------------------------------------------------------------

interface Point {
	x: number;
	y: number;
}

/** An arm or a leg: two segments with the joint folded like a `bend`, thick skin over ink */
function limb(
	ctx: CanvasRenderingContext2D,
	from: Point,
	to: Point,
	segment: number,
	bend: 'elbow' | 'knee',
	thickness: number,
	color: string
): void {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.hypot(dx, dy) || 1;
	const out = Math.sqrt(Math.max(0, segment ** 2 - (length / 2) ** 2));
	// Of the two ways a joint can fold, an elbow hangs down and a knee points forward
	const flip = bend === 'elbow' ? (dx >= -length * 0.25 ? 1 : -1) : dy > 0 ? -1 : 1;
	const joint = {
		x: (from.x + to.x) / 2 - (dy / length) * out * flip,
		y: (from.y + to.y) / 2 + (dx / length) * out * flip
	};
	ctx.beginPath();
	ctx.moveTo(from.x, from.y);
	ctx.lineTo(joint.x, joint.y);
	ctx.lineTo(to.x, to.y);
	ctx.lineWidth = thickness + 5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.lineWidth = thickness;
	ctx.strokeStyle = color;
	ctx.stroke();
}

function glove(
	ctx: CanvasRenderingContext2D,
	at: Point,
	radius: number,
	color: string,
	turn: number
): void {
	ctx.save();
	ctx.translate(at.x, at.y);
	ctx.rotate(turn);
	ctx.lineWidth = 3;
	ctx.strokeStyle = INK;
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.roundRect(-radius * 1.25, -radius * 0.6, radius * 0.8, radius * 1.25, 3);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.ellipse(0, 0, radius * 1.06, radius, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	// Thumb and shine
	ctx.beginPath();
	ctx.ellipse(-radius * 0.05, -radius * 0.72, radius * 0.52, radius * 0.36, -0.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = 'rgba(255,255,255,0.5)';
	ctx.beginPath();
	ctx.ellipse(radius * 0.4, -radius * 0.3, radius * 0.26, radius * 0.16, 0.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function boot(ctx: CanvasRenderingContext2D, at: Point, color: string): void {
	ctx.fillStyle = color;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(at.x - 7, at.y - 14);
	ctx.lineTo(at.x + 6, at.y - 14);
	ctx.quadraticCurveTo(at.x + 8, at.y - 7, at.x + 15, at.y - 5);
	ctx.quadraticCurveTo(at.x + 18, at.y + 2, at.x + 12, at.y + 2);
	ctx.lineTo(at.x - 7, at.y + 2);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
}

interface Mood {
	hurt: boolean;
	out: boolean;
	swinging: boolean;
	blink: boolean;
	/** 0 fresh to 1 beaten up */
	swell: number;
}

/** A big head in three-quarter view, looking right */
function drawHead(
	ctx: CanvasRenderingContext2D,
	at: Point,
	look: BoxerLook,
	skin: string,
	mood: Mood
): void {
	const r = 20;
	ctx.save();
	ctx.translate(at.x, at.y);
	ctx.lineWidth = 3;
	ctx.strokeStyle = INK;

	if (look.prop === 'ears') {
		for (const x of [-12, 9]) {
			ctx.fillStyle = skin;
			ctx.beginPath();
			ctx.arc(x, -16, 7.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
		}
	}
	if (look.prop === 'bun') {
		ctx.fillStyle = look.hair;
		ctx.beginPath();
		ctx.arc(-15, -16, 9, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}

	ctx.fillStyle = skin;
	ctx.beginPath();
	ctx.ellipse(0, 0, r, r * 1.04, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.save();
	ctx.beginPath();
	ctx.ellipse(0, 0, r - 1, r * 1.04 - 1, 0, 0, Math.PI * 2);
	ctx.clip();
	ctx.fillStyle = look.prop === 'mask' ? look.kitDark : look.hair;
	ctx.beginPath();
	if (look.prop === 'mask') {
		ctx.rect(-r, -r * 1.2, r * 2, r * 0.75);
		ctx.rect(-r, r * 0.42, r * 2, r);
	} else {
		ctx.ellipse(-6, -15, r * 1.05, r * 0.62, -0.2, 0, Math.PI * 2);
	}
	ctx.fill();
	if (look.prop === 'ears') {
		ctx.strokeStyle = look.hair;
		ctx.lineWidth = 3;
		for (const y of [-2, 5, 12]) {
			ctx.beginPath();
			ctx.moveTo(-r, y);
			ctx.lineTo(-r + 11, y + 1);
			ctx.stroke();
		}
	}
	// Bruises come with the punches
	if (mood.swell > 0.35) {
		ctx.fillStyle = `rgba(120,40,110,${Math.min(0.5, (mood.swell - 0.3) * 0.7)})`;
		ctx.beginPath();
		ctx.arc(12, 1, 8, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();

	// Headband in the corner's colour, except where something else sits up there
	if (look.prop !== 'crown' && look.prop !== 'mask') {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 8;
		ctx.beginPath();
		ctx.arc(0, 6, r * 0.98, Math.PI * 1.22, Math.PI * 1.86);
		ctx.stroke();
		ctx.strokeStyle = look.kit;
		ctx.lineWidth = 4;
		ctx.stroke();
	}

	// The ear
	ctx.fillStyle = skin;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.4;
	ctx.beginPath();
	ctx.ellipse(-9, 3, 4, 5.4, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	// Eyes: angry when swinging, crosses when out, squeezed when hurt
	ctx.strokeStyle = INK;
	ctx.fillStyle = INK;
	ctx.lineCap = 'round';
	for (const x of [5, 14]) {
		if (mood.out) {
			ctx.lineWidth = 2.4;
			ctx.beginPath();
			ctx.moveTo(x - 3, -3);
			ctx.lineTo(x + 3, 3);
			ctx.moveTo(x + 3, -3);
			ctx.lineTo(x - 3, 3);
			ctx.stroke();
		} else if (mood.hurt || mood.blink) {
			ctx.lineWidth = 2.4;
			ctx.beginPath();
			ctx.moveTo(x - 3, 1);
			ctx.lineTo(x + 3, mood.hurt ? -1 : 1);
			ctx.stroke();
		} else {
			ctx.fillStyle = PAPER;
			ctx.lineWidth = 1.8;
			ctx.beginPath();
			ctx.ellipse(x, 0, 3.6, 4.6, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = INK;
			ctx.beginPath();
			ctx.arc(x + 1.2, 0.6, 1.9, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	if (!mood.hurt && !mood.out) {
		ctx.lineWidth = 2.8;
		const angry = mood.swinging ? 3 : 1;
		ctx.beginPath();
		ctx.moveTo(1, -7 - angry * 0.4);
		ctx.lineTo(8, -6 + angry * 0.6);
		ctx.moveTo(18, -7 - angry * 0.4);
		ctx.lineTo(12, -6 + angry * 0.6);
		ctx.stroke();
	}
	if (look.prop === 'glasses') {
		ctx.lineWidth = 2.2;
		ctx.fillStyle = 'rgba(190,225,240,0.35)';
		for (const x of [4.5, 15]) {
			ctx.beginPath();
			ctx.arc(x, 0, 5.8, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
		}
	}
	if (look.prop === 'moustache') {
		ctx.fillStyle = look.hair;
		ctx.beginPath();
		ctx.ellipse(6, 9, 6, 3.2, 0.25, 0, Math.PI * 2);
		ctx.ellipse(15, 9, 5, 3, -0.25, 0, Math.PI * 2);
		ctx.fill();
	}

	// Mouth: gritted, or a yelp
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	if (mood.hurt) {
		ctx.fillStyle = '#5a1620';
		ctx.ellipse(10, 12, 4, 3.4, 0, 0, Math.PI * 2);
		ctx.fill();
	} else if (mood.swinging) {
		ctx.fillStyle = PAPER;
		ctx.roundRect(4, 9.5, 11, 5, 2);
		ctx.fill();
	} else {
		ctx.moveTo(5, 12);
		ctx.lineTo(14, 11);
	}
	ctx.stroke();

	if (look.prop === 'crown') {
		ctx.fillStyle = YELLOW;
		ctx.lineWidth = 2.6;
		ctx.beginPath();
		ctx.moveTo(-15, -13);
		ctx.lineTo(-18, -30);
		ctx.lineTo(-8, -22);
		ctx.lineTo(0, -34);
		ctx.lineTo(8, -22);
		ctx.lineTo(17, -30);
		ctx.lineTo(14, -13);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

/** Traces a star with `points` spikes */
function star(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	outer: number,
	inner: number,
	points: number
): void {
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
		const reach = i % 2 === 0 ? outer : inner;
		ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
	}
	ctx.closePath();
}

const shades = new Map<string, string>();

/** A darker tone of a #rrggbb colour, for the limbs on the far side */
function shaded(color: string): string {
	const known = shades.get(color);
	if (known) return known;
	const value = Number.parseInt(color.slice(1, 7), 16);
	const dark = (shift: number) => Math.round(((value >> shift) & 255) * 0.78);
	const result = `rgb(${dark(16)},${dark(8)},${dark(0)})`;
	shades.set(color, result);
	return result;
}

/** A contender's head for the ladder cards */
export function drawPortrait(ctx: CanvasRenderingContext2D, look: BoxerLook, size: number): void {
	ctx.save();
	ctx.clearRect(0, 0, size, size);
	ctx.translate(size / 2, size * 0.6);
	const scale = size / 62;
	ctx.scale(scale, scale);
	ctx.lineJoin = 'round';
	drawHead(ctx, { x: 0, y: 0 }, look, look.skin, {
		hurt: false,
		out: false,
		swinging: true,
		blink: false,
		swell: 0
	});
	ctx.restore();
}
