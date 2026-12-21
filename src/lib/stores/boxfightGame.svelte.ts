/*
 * Boxfight's store: a bout against the computer or a friend. Against the computer the page runs
 * the simulation with the AI's controls; against a friend the challenger is the host and runs
 * it, while the guest sends its controls over the squad relay and draws the host's snapshots.
 * Scores only count against the computer, where the fight is fair.
 */
import {
	AI_PROFILES,
	aiInput,
	createAi,
	type AiProfile,
	type AiState,
	type Difficulty
} from '#lib/game/boxfight/ai.js';
import {
	createFight,
	MAX_GUARD,
	MAX_HEALTH,
	MAX_STAMINA,
	NO_INPUT,
	ROUND_MS,
	stepFight,
	TICK_MS,
	type FightEvent,
	type FightInput,
	type FightPhase,
	type FightState,
	type Side
} from '#lib/game/boxfight/fight.js';
import { contenderOf, LADDER, type ContenderId } from '#lib/game/boxfight/ladder.js';
import { MOVE_IDS, type MoveId } from '#lib/game/boxfight/moves.js';
import { parseBoxfightMessage } from '#lib/game/boxfight/online.js';
import { createRandom, randomSeed } from '#lib/game/random.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';
import { highscores } from '#lib/services/highscore.js';
import { localStore } from '#lib/services/storage.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { squad } from './squad.svelte.js';

/** Personal-best key of the score */
export const BOXFIGHT_BEST = ['boxfight', 'score'] as const;
/** Points per point of damage landed on the opponent */
export const SCORE_PER_DAMAGE = 6;
export const ROUND_BONUS = 150;
export const MATCH_BONUS = 400;
/** The host publishes its fight this often (every N ticks, about 15 a second) */
const SNAPSHOT_EVERY = 4;
/** Style points: timing is worth more than mashing */
export const COUNTER_POINTS = 40;
export const PARRY_POINTS = 30;
export const COMBO_POINTS = 10;
export const RISE_POINTS = 100;
/** A friend who sent nothing for this long has left the ring */
export const PEER_GONE_MS = 7000;
const BEAT_MS = 1000;
/** A member who announced themselves at the ring counts as there for this long */
const HERE_MS = 5000;
/** The guest repeats held controls this often, in case one got lost on the line */
const INPUT_REPEAT_TICKS = 15;
/** How long the guest keeps showing its own swing while the host has not confirmed it */
const PREDICT_MS = 260;
/** How many contenders of the ladder were beaten */
const LADDER_KEY = 'ww3:boxfight:ladder';

const isRung = (value: unknown): value is number =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= LADDER.length;

/** Local record of the fights against the computer */
const RECORD_KEY = 'ww3:boxfight:record';

export interface BoxfightRecord {
	wins: number;
	losses: number;
	streak: number;
	bestStreak: number;
}

const EMPTY_RECORD: BoxfightRecord = { wins: 0, losses: 0, streak: 0, bestStreak: 0 };

function isBoxfightRecord(value: unknown): value is BoxfightRecord {
	if (typeof value !== 'object' || value === null) return false;
	const record = value as Record<string, unknown>;
	return (['wins', 'losses', 'streak', 'bestStreak'] as const).every(
		(key) => typeof record[key] === 'number' && Number.isFinite(record[key])
	);
}

export type BoxfightScreen = 'select' | 'play';
export type BoxfightMode = 'ai' | 'friend';
/** Who is at the ring: free to fight, or busy with a bout */
export type RingPresence = 'free' | 'busy';
export type BoxfightRole = 'host' | 'guest';
export type FriendStatus = 'idle' | 'fighting' | 'done' | 'gone';

export class BoxfightGame {
	screen = $state<BoxfightScreen>('select');
	mode = $state<BoxfightMode>('ai');
	difficulty = $state<Difficulty>('normal');
	paused = $state(false);
	/** The result sheet is up */
	showResult = $state(false);
	isNewBest = $state(false);
	score = $state(0);
	best = $state<number | null>(null);
	record = $state<BoxfightRecord>(EMPTY_RECORD);

	// HUD, copied from the fight after every tick
	health = $state<[number, number]>([MAX_HEALTH, MAX_HEALTH]);
	stamina = $state<[number, number]>([MAX_STAMINA, MAX_STAMINA]);
	guard = $state<[number, number]>([MAX_GUARD, MAX_GUARD]);
	superMeter = $state<[number, number]>([0, 0]);
	round = $state(1);
	roundMs = $state(ROUND_MS);
	roundWins = $state<[number, number]>([0, 0]);
	phase = $state<FightPhase>('fight');
	roundWinner = $state<Side | null>(null);
	matchWinner = $state<Side | null>(null);
	/** The count a floored fighter has to beat */
	downSide = $state<Side | null>(null);
	rise = $state(0);

	// The title ladder
	/** The contender in the other corner, or null for a sparring partner or a friend */
	contender = $state<ContenderId | null>(null);
	/** Contenders beaten so far; the next one is open */
	beaten = $state(0);

	// Friend match
	role = $state<BoxfightRole | null>(null);
	friendStatus = $state<FriendStatus>('idle');
	/** The other player's name in a friend match */
	peerName = $state('');
	/** The friend holds the fight */
	peerPaused = $state(false);
	/** Bouts won against this friend since they met: this player's, theirs */
	tally = $state<[number, number]>([0, 0]);
	/** Squad members who have the ring page open right now */
	atRing = $state<Record<string, RingPresence>>({});

	/** Counts the bouts, so the canvas knows when a new one began */
	bouts = 0;
	#fight: FightState = createFight();
	#ai: AiState = createAi();
	#random = createRandom(randomSeed());
	#held = { left: false, right: false, block: false };
	#queuedMoves: MoveId[] = [];
	#queuedDodge = false;
	/** The guest's latest controls, applied by the host until the next arrive */
	#guestInput: FightInput = NO_INPUT;
	/** Presses of the guest that no tick has used yet */
	#guestMoves: MoveId[] = [];
	#guestDodge = false;
	#guestSeq = -1;
	#inputSeq = 0;
	#lastSent = '';
	#ticks = 0;
	#bout = 0;
	#peerId = '';
	#peerAt = 0;
	#seenAt = new Map<string, number>();
	/** What happened since the canvas last asked, and since the last snapshot went out */
	#fx: FightEvent[] = [];
	#wireFx: FightEvent[] = [];
	/** Slow motion after a knockout */
	#slowMs = 0;
	/** The guest's own swing shown ahead of the host's word */
	#predicted: { action: NonNullable<FightState['fighters'][0]['action']>; at: number } | null =
		null;
	#timer: ReturnType<typeof setInterval> | undefined;
	#relayOff: (() => void) | null = null;

	/** The live fight, for the canvas. Not reactive: the HUD fields carry what the page shows. */
	get fight(): FightState {
		return this.#fight;
	}

	load(): void {
		this.best = highscores().get([...BOXFIGHT_BEST]);
		this.record = localStore().read(RECORD_KEY, EMPTY_RECORD, isBoxfightRecord);
		this.beaten = localStore().read(LADDER_KEY, 0, isRung);
	}

	/** Which corner this player fights in: the guest of a friend's bout stands on the right */
	get mySide(): Side {
		return this.role === 'guest' ? 1 : 0;
	}

	/** Hands the canvas everything that happened since it last asked */
	takeFx(): FightEvent[] {
		if (this.#fx.length === 0) return this.#fx;
		const fx = this.#fx;
		this.#fx = [];
		return fx;
	}

	// -- Input ----------------------------------------------------------------------------------

	setHeld(control: 'left' | 'right' | 'block', down: boolean): void {
		this.#held[control] = down;
	}

	pressMove(move: MoveId): void {
		if (this.screen !== 'play' || this.paused || this.showResult) return;
		if (!MOVE_IDS.includes(move)) return;
		this.#queuedMoves.push(move);
	}

	pressDodge(): void {
		if (this.screen !== 'play' || this.paused || this.showResult) return;
		this.#queuedDodge = true;
	}

	#takeInput(): FightInput {
		const input: FightInput = {
			left: this.#held.left,
			right: this.#held.right,
			block: this.#held.block,
			dodge: this.#queuedDodge,
			moves: [...this.#queuedMoves]
		};
		this.#queuedMoves = [];
		this.#queuedDodge = false;
		return input;
	}

	// -- Starting -------------------------------------------------------------------------------

	startAi(difficulty: Difficulty): void {
		this.difficulty = difficulty;
		this.contender = null;
		this.#beginAi();
	}

	/** The next step of the title ladder; a locked rung is refused */
	startContender(id: ContenderId): void {
		if (LADDER.findIndex((entry) => entry.id === id) > this.beaten) return;
		this.contender = id;
		this.#beginAi();
		this.#fight.fighters[1].super = contenderOf(id).startSuper;
		this.#sync();
	}

	/** Same opponent again */
	retry(): void {
		if (this.contender) this.startContender(this.contender);
		else this.startAi(this.difficulty);
	}

	#beginAi(): void {
		this.mode = 'ai';
		this.role = null;
		this.#reset();
		this.screen = 'play';
	}

	get #profile(): AiProfile {
		return this.contender ? contenderOf(this.contender).profile : AI_PROFILES[this.difficulty];
	}

	#reset(): void {
		this.bouts += 1;
		this.#fight = createFight();
		this.#ai = createAi();
		this.#random = createRandom(randomSeed());
		this.#guestInput = NO_INPUT;
		this.#guestMoves = [];
		this.#guestDodge = false;
		this.#guestSeq = -1;
		this.#inputSeq = 0;
		this.#lastSent = '';
		this.#queuedMoves = [];
		this.#queuedDodge = false;
		this.#fx = [];
		this.#wireFx = [];
		this.#slowMs = 0;
		this.#predicted = null;
		this.peerPaused = false;
		this.#ticks = 0;
		this.score = 0;
		this.showResult = false;
		this.isNewBest = false;
		this.paused = false;
		this.roundWinner = null;
		this.matchWinner = null;
		this.#sync();
	}

	// -- The friend lobby -----------------------------------------------------------------------

	/** Starts the squad line, tells mates this player is at the ring, and listens for theirs */
	openLobby(): void {
		if (this.#relayOff) return;
		this.#relayOff = squad().onRelay(this.#onRelay);
		void squad().start();
		this.#timer = setInterval(() => this.#beat(), BEAT_MS);
	}

	closeFriend(): void {
		clearInterval(this.#timer);
		this.#timer = undefined;
		this.#relayOff?.();
		this.#relayOff = null;
		this.#leaveBout();
		squad().stop();
	}

	/** A squad link was opened on this page: offer to join that squad */
	offerJoin(code: string): void {
		squad().offerJoin(code);
	}

	/** Runs on a timer, not on frames, so a tab in the background still counts as there */
	#beat(): void {
		const now = Date.now();
		if (squad().inSquad) {
			squad().relay({ kind: 'boxfight', t: 'here', busy: this.screen === 'play' });
		}
		let changed = false;
		for (const [id, at] of this.#seenAt) {
			if (now - at <= HERE_MS) continue;
			this.#seenAt.delete(id);
			changed = true;
		}
		if (changed) {
			this.atRing = Object.fromEntries(
				Object.entries(this.atRing).filter(([id]) => this.#seenAt.has(id))
			);
		}
		if (this.friendStatus !== 'fighting' && this.friendStatus !== 'done') return;
		this.#say({ t: 'beat', bout: this.#bout, paused: this.paused });
		if (now - this.#peerAt > PEER_GONE_MS) this.#peerGone();
	}

	/** A message to the friend in the other corner only, so a third member is left alone */
	#say(message: Record<string, unknown>): void {
		if (this.#peerId) squad().relay({ kind: 'boxfight', ...message }, this.#peerId);
	}

	#peerGone(): void {
		if (this.friendStatus === 'idle' || this.friendStatus === 'gone') return;
		this.friendStatus = 'gone';
		if (this.screen === 'play') this.showResult = true;
	}

	/** Challenges a squad member who is at the ring; the challenger hosts the bout */
	challenge(id: string): void {
		const peer = squad().members.find((member) => member.id === id);
		if (!peer || id === squad().you || this.atRing[id] !== 'free') return;
		this.#peerId = id;
		this.#host(peer.name);
	}

	/** Another bout after the result: the host starts it, the guest asks for it */
	rematchFriend(): void {
		if (this.mode !== 'friend' || this.friendStatus === 'gone') return;
		if (this.role === 'host') this.#host(this.peerName);
		else this.#say({ t: 'again', bout: this.#bout });
	}

	#host(peerName: string): void {
		this.#beginFriendFight('host', peerName, Math.floor(Math.random() * 0x7fffffff));
		this.#say({ t: 'start', bout: this.#bout, hostName: squad().selfName });
	}

	#beginFriendFight(role: BoxfightRole, peerName: string, bout: number): void {
		if (this.mode !== 'friend' || this.peerName !== peerName) this.tally = [0, 0];
		this.mode = 'friend';
		this.contender = null;
		this.role = role;
		this.peerName = peerName;
		this.friendStatus = 'fighting';
		this.#bout = bout;
		this.#peerAt = Date.now();
		this.#reset();
		this.screen = 'play';
	}

	#onRelay = (payload: unknown, from: string): void => {
		const message = parseBoxfightMessage(payload);
		if (!message) return;
		if (message.t === 'here') {
			this.#seenAt.set(from, Date.now());
			const presence = message.busy ? 'busy' : 'free';
			if (this.atRing[from] !== presence) this.atRing = { ...this.atRing, [from]: presence };
			return;
		}
		if (message.t === 'start') {
			// Busy with someone else, or with the computer: the challenge is not taken
			const free = this.screen === 'select' || (this.mode === 'friend' && from === this.#peerId);
			if (!free) {
				squad().relay({ kind: 'boxfight', t: 'end', bout: message.bout }, from);
				return;
			}
			this.#peerId = from;
			this.#beginFriendFight('guest', message.hostName, message.bout);
			return;
		}
		if (from !== this.#peerId || message.bout !== this.#bout || !this.role) return;
		this.#peerAt = Date.now();
		switch (message.t) {
			case 'input':
				if (this.role !== 'host' || message.seq <= this.#guestSeq) return;
				this.#guestSeq = message.seq;
				this.#guestInput = message.input;
				this.#guestMoves.push(...message.input.moves);
				if (this.#guestMoves.length > 8) this.#guestMoves.splice(0, this.#guestMoves.length - 8);
				this.#guestDodge ||= message.input.dodge;
				break;
			case 'snapshot':
				if (this.role === 'guest') this.#takeSnapshot(message.state, message.fx);
				break;
			case 'beat':
				this.peerPaused = message.paused;
				break;
			case 'again':
				if (this.role === 'host' && this.showResult) this.#host(this.peerName);
				break;
			case 'end':
				this.#peerGone();
				break;
		}
	};

	#takeSnapshot(state: FightState, fx: FightEvent[]): void {
		this.#fight = state;
		// The host has not heard of this player's swing yet: keep showing it instead of a flicker
		const me = state.fighters[1];
		const ahead = this.#predicted;
		if (ahead && !me.action && state.phase === 'fight' && Date.now() - ahead.at < PREDICT_MS) {
			if (me.stunMs <= 0 && me.downMs <= 0 && me.dodgeMs <= 0) me.action = ahead.action;
		} else if (me.action || me.stunMs > 0) {
			this.#predicted = null;
		}
		this.#handleEvents(fx);
		this.#sync();
		if (state.phase === 'matchEnd' && !this.showResult) this.#finish();
	}

	// -- The loop -------------------------------------------------------------------------------

	/** True while the fight stands still for a menu, here or on the friend's side */
	get held(): boolean {
		return this.paused || (this.mode === 'friend' && this.peerPaused);
	}

	/** One fixed tick; the canvas calls it from its loop while a fight runs */
	update(): void {
		if (this.screen !== 'play' || this.held || this.showResult) return;
		// A knockout plays in slow motion: only every third tick runs
		if (this.#slowMs > 0) {
			this.#slowMs -= TICK_MS;
			if (Math.floor(this.#slowMs / TICK_MS) % 3 !== 0) return;
		}
		const player = this.#takeInput();
		if (this.mode === 'ai') {
			const opponent = aiInput(this.#fight, 1, this.#ai, this.#profile, this.#random);
			this.#tick([player, opponent]);
		} else if (this.role === 'host') {
			const guest: FightInput = {
				...this.#guestInput,
				moves: this.#guestMoves,
				dodge: this.#guestDodge
			};
			this.#guestMoves = [];
			this.#guestDodge = false;
			const phase = this.#fight.phase;
			this.#tick([player, guest]);
			// A change of phase goes out at once: the loop stops after the last one
			if (this.#ticks % SNAPSHOT_EVERY === 0 || this.#fight.phase !== phase) {
				this.#say({
					t: 'snapshot',
					bout: this.#bout,
					state: this.#fight,
					fx: this.#wireFx.splice(0)
				});
			}
		} else if (this.role === 'guest') {
			this.#guestTick(player);
		}
	}

	/** The guest sends its controls, and runs the fight on between the host's snapshots */
	#guestTick(input: FightInput): void {
		this.#ticks += 1;
		const serialized = JSON.stringify(input);
		const holding = input.left || input.right || input.block;
		if (
			serialized !== this.#lastSent ||
			input.moves.length > 0 ||
			(holding && this.#ticks % INPUT_REPEAT_TICKS === 0)
		) {
			this.#lastSent = serialized;
			this.#say({ t: 'input', bout: this.#bout, seq: ++this.#inputSeq, input });
		}
		if (this.#fight.phase !== 'fight') return;
		const before = this.#fight.fighters[1].action;
		const host = this.#fight.fighters[0];
		const health = this.#fight.fighters.map((fighter) => fighter.health);
		stepFight(this.#fight, [{ ...NO_INPUT, block: host.blocking, soft: true }, input]);
		// Damage and rounds are the host's call; only the motion runs ahead
		this.#fight.fighters.forEach((fighter, side) => (fighter.health = health[side]));
		this.#fight.phase = 'fight';
		this.#fight.downSide = null;
		const action = this.#fight.fighters[1].action;
		if (action && action !== before && action.elapsed <= TICK_MS * 2) {
			this.#predicted = { action, at: Date.now() };
		}
	}

	#tick(inputs: [FightInput, FightInput]): void {
		this.#ticks += 1;
		const events = stepFight(this.#fight, inputs);
		if (this.role === 'host') this.#wireFx.push(...events);
		this.#handleEvents(events);
		this.#sync();
		if (this.#fight.phase === 'matchEnd' && !this.showResult) this.#finish();
	}

	#handleEvents(events: FightEvent[]): void {
		if (events.length > 0) this.#fx.push(...events);
		if (this.#fx.length > 60) this.#fx.splice(0, this.#fx.length - 60);
		const me = this.mySide;
		const scoring = this.mode === 'ai';
		for (const event of events) {
			switch (event.type) {
				case 'hit': {
					const heavy = event.move === 'super' || event.move === 'grapple';
					soundManager().play(
						event.move === 'super' ? 'explosion-small' : event.move === 'jab' ? 'thud' : 'hit',
						heavy ? 1 : event.counter ? 0.9 : 0.6
					);
					if (event.counter) soundManager().play('impact-stone', 0.8);
					haptic().play(heavy || event.counter ? 0.8 : event.on === me ? 0.5 : 0.25);
					if (!scoring || event.by !== me) break;
					this.score += Math.round(event.damage * SCORE_PER_DAMAGE);
					if (event.counter) this.score += COUNTER_POINTS;
					if (event.combo > 1) this.score += COMBO_POINTS * event.combo;
					break;
				}
				case 'block':
					soundManager().play('ui-toggle');
					break;
				case 'parry':
					soundManager().play('ding');
					haptic().play(0.6);
					if (scoring && event.on === me) this.score += PARRY_POINTS;
					break;
				case 'slip':
					soundManager().play('whoosh', 0.6);
					break;
				case 'guardBreak':
					soundManager().play('ui-error');
					break;
				case 'super':
					soundManager().play('whoosh');
					break;
				case 'knockdown':
					soundManager().play('explosion-big', 0.8);
					haptic().play(1);
					this.#slowMs = 420;
					break;
				case 'count':
					soundManager().play('click', 0.5 + event.number * 0.05);
					break;
				case 'rise':
					soundManager().play('chime');
					if (scoring && event.side === me) this.score += RISE_POINTS;
					break;
				case 'ko':
					soundManager().play('explosion-big');
					haptic().play(1);
					this.#slowMs = 700;
					break;
				case 'roundEnd':
					if (event.winner === me) this.score += ROUND_BONUS;
					soundManager().play('chime');
					break;
				case 'matchEnd':
					if (event.winner === me) this.score += MATCH_BONUS;
					break;
				default:
					break;
			}
		}
	}

	#finish(): void {
		this.showResult = true;
		const won = this.#fight.matchWinner === this.mySide;
		const draw = this.#fight.matchWinner === null;
		if (this.mode === 'friend') {
			this.friendStatus = 'done';
			if (!draw)
				this.tally = won ? [this.tally[0] + 1, this.tally[1]] : [this.tally[0], this.tally[1] + 1];
			soundManager().play(won ? 'chime-big' : 'game-over');
			return;
		}
		if (won && this.contender) {
			const rung = LADDER.findIndex((entry) => entry.id === this.contender);
			this.score += LADDER[rung].purse;
			if (rung === this.beaten) {
				this.beaten = rung + 1;
				localStore().write(LADDER_KEY, this.beaten);
			}
		}
		const result = highscores().submit([...BOXFIGHT_BEST], this.score);
		this.isNewBest = result.isNewBest;
		this.best = result.best;
		const record: BoxfightRecord = {
			wins: this.record.wins + (won ? 1 : 0),
			losses: this.record.losses + (won || draw ? 0 : 1),
			streak: won ? this.record.streak + 1 : 0,
			bestStreak: this.record.bestStreak
		};
		record.bestStreak = Math.max(record.bestStreak, record.streak);
		this.record = record;
		localStore().write(RECORD_KEY, record);
		soundManager().play(won ? 'chime-big' : 'game-over');
	}

	#sync(): void {
		const [a, b] = this.#fight.fighters;
		this.health = [a.health, b.health];
		this.stamina = [a.stamina, b.stamina];
		this.guard = [a.guard, b.guard];
		this.superMeter = [a.super, b.super];
		this.round = this.#fight.round;
		this.roundMs = this.#fight.roundMs;
		this.roundWins = [a.roundsWon, b.roundsWon];
		this.phase = this.#fight.phase;
		this.roundWinner = this.#fight.roundWinner;
		this.matchWinner = this.#fight.matchWinner;
		this.downSide = this.#fight.downSide;
		this.rise = this.#fight.rise;
	}

	// -- Leaving --------------------------------------------------------------------------------

	setPaused(paused: boolean): void {
		this.paused = paused;
	}

	quitToSelect(): void {
		this.#leaveBout();
		this.screen = 'select';
		this.showResult = false;
		this.paused = false;
	}

	/** Tells the friend this side is out, and forgets the bout */
	#leaveBout(): void {
		if (this.mode === 'friend' && this.role) this.#say({ t: 'end', bout: this.#bout });
		this.role = null;
		this.mode = 'ai';
		this.friendStatus = 'idle';
		this.peerPaused = false;
		this.#peerId = '';
	}
}
