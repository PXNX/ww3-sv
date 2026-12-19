/*
 * Boxfight's store: a bout against the computer or a friend. Against the computer the page runs
 * the simulation with the AI's controls; against a friend the squad leader is the host and runs
 * it, while the guest sends its controls over the squad relay and draws the host's snapshots.
 * Scores only count against the computer, where the fight is fair.
 */
import { aiInput, createAi, type AiState, type Difficulty } from '#lib/game/boxfight/ai.js';
import {
	createFight,
	MAX_GUARD,
	MAX_HEALTH,
	MAX_STAMINA,
	MAX_SUPER,
	NO_INPUT,
	ROUND_MS,
	stepFight,
	type FightEvent,
	type FightInput,
	type FightPhase,
	type FightState,
	type Side
} from '#lib/game/boxfight/fight.js';
import { MOVE_IDS, type MoveId } from '#lib/game/boxfight/moves.js';
import { parseBoxfightMessage } from '#lib/game/boxfight/online.js';
import { createRandom, randomSeed } from '#lib/game/random.js';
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
export type BoxfightRole = 'host' | 'guest';
export type FriendStatus = 'idle' | 'waiting' | 'fighting' | 'done' | 'gone';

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
	combo = $state(0);

	// Friend match
	role = $state<BoxfightRole | null>(null);
	friendStatus = $state<FriendStatus>('idle');
	/** The other player's name in a friend match */
	peerName = $state('');

	#fight: FightState = createFight();
	#ai: AiState = createAi();
	#random = createRandom(randomSeed());
	#held = { left: false, right: false, block: false };
	#queuedMoves: MoveId[] = [];
	#queuedDodge = false;
	/** The guest's latest controls, applied by the host until the next arrive */
	#guestInput: FightInput = NO_INPUT;
	#guestSeq = -1;
	#inputSeq = 0;
	#lastSent = '';
	#ticks = 0;
	#relayOff: (() => void) | null = null;

	/** The live fight, for the canvas. Not reactive: the HUD fields carry what the page shows. */
	get fight(): FightState {
		return this.#fight;
	}

	load(): void {
		this.best = highscores().get([...BOXFIGHT_BEST]);
		this.record = localStore().read(RECORD_KEY, EMPTY_RECORD, isBoxfightRecord);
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
		this.mode = 'ai';
		this.role = null;
		this.#reset();
		this.screen = 'play';
	}

	#reset(): void {
		this.#fight = createFight();
		this.#ai = createAi();
		this.#random = createRandom(randomSeed());
		this.#guestInput = NO_INPUT;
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

	/** Starts the squad line and listens for a friend's fight messages */
	openLobby(): void {
		if (this.#relayOff) return;
		this.#relayOff = squad().onRelay(this.#onRelay);
		void squad().start();
	}

	closeFriend(): void {
		this.#relayOff?.();
		this.#relayOff = null;
		if (this.role) squad().relay({ kind: 'boxfight', t: 'end' });
		this.role = null;
		this.friendStatus = 'idle';
		squad().stop();
	}

	/** A squad link was opened on this page: offer to join that squad */
	offerJoin(code: string): void {
		squad().offerJoin(code);
	}

	/** The friend's press: the leader starts the bout, the other side waits */
	startFriendFight(): void {
		if (!squad().inSquad) return;
		if (!squad().isLeader) {
			this.friendStatus = 'waiting';
			return;
		}
		const peer = squad().members.find((member) => member.id !== squad().you);
		if (!peer) return;
		this.#beginFriendFight('host', peer.name);
		squad().relay({ kind: 'boxfight', t: 'start', hostName: squad().selfName });
	}

	/** Another bout after the result, host only */
	rematchFriend(): void {
		if (this.mode !== 'friend' || this.role !== 'host') return;
		this.#beginFriendFight('host', this.peerName);
		squad().relay({ kind: 'boxfight', t: 'start', hostName: squad().selfName });
	}

	#beginFriendFight(role: BoxfightRole, peerName: string): void {
		this.mode = 'friend';
		this.role = role;
		this.peerName = peerName;
		this.friendStatus = 'fighting';
		this.#reset();
		this.screen = 'play';
	}

	#onRelay = (payload: unknown): void => {
		const message = parseBoxfightMessage(payload);
		if (!message) return;
		switch (message.t) {
			case 'start':
				this.#beginFriendFight('guest', message.hostName);
				break;
			case 'input':
				if (this.role === 'host' && message.seq > this.#guestSeq) {
					this.#guestSeq = message.seq;
					this.#guestInput = message.input;
				}
				break;
			case 'snapshot':
				if (this.role === 'guest') {
					this.#fight = message.state;
					this.#sync();
					if (this.#fight.phase === 'matchEnd') {
						this.friendStatus = 'done';
						// The guest has no local finish: the host's last snapshot is its result
						this.showResult = true;
					}
				}
				break;
			case 'end':
				this.friendStatus = 'gone';
				if (this.screen === 'play') this.showResult = true;
				break;
		}
	};

	// -- The loop -------------------------------------------------------------------------------

	/** One fixed tick; the canvas calls it from its loop while a fight runs */
	update(): void {
		if (this.screen !== 'play' || this.paused) return;
		const player = this.#takeInput();
		if (this.mode === 'ai') {
			const opponent = aiInput(this.#fight, 1, this.#ai, this.difficulty, this.#random);
			this.#tick([player, opponent]);
		} else if (this.role === 'host') {
			const guest: FightInput = { ...this.#guestInput, moves: [...this.#guestInput.moves] };
			this.#guestInput = { ...this.#guestInput, moves: [] };
			this.#tick([player, guest]);
			if (this.#ticks % SNAPSHOT_EVERY === 0) {
				squad().relay({ kind: 'boxfight', t: 'snapshot', state: this.#fight });
			}
		} else if (this.role === 'guest') {
			// The guest does not simulate: it sends its controls and draws the host's snapshots
			const serialized = JSON.stringify(player);
			if (serialized !== this.#lastSent) {
				this.#lastSent = serialized;
				squad().relay({ kind: 'boxfight', t: 'input', seq: ++this.#inputSeq, input: player });
			}
		}
	}

	#tick(inputs: [FightInput, FightInput]): void {
		this.#ticks += 1;
		const events = stepFight(this.#fight, inputs);
		this.#handleEvents(events);
		this.#sync();
		if (this.#fight.phase === 'matchEnd' && !this.showResult) this.#finish();
	}

	#handleEvents(events: FightEvent[]): void {
		for (const event of events) {
			switch (event.type) {
				case 'hit':
					soundManager().play(
						event.move === 'super' ? 'explosion-small' : event.move === 'hook' ? 'hit' : 'thud',
						event.move === 'super' ? 1 : event.move === 'hook' ? 0.9 : 0.6
					);
					if (event.by === 0 && this.mode === 'ai') this.score += event.damage * SCORE_PER_DAMAGE;
					break;
				case 'block':
					soundManager().play('ui-toggle');
					break;
				case 'guardBreak':
					soundManager().play('ui-error');
					break;
				case 'super':
					soundManager().play('whoosh');
					break;
				case 'ko':
					soundManager().play('explosion-big');
					break;
				case 'roundEnd':
					if (event.winner === 0) this.score += ROUND_BONUS;
					soundManager().play('chime');
					break;
				case 'matchEnd':
					if (event.winner === 0) this.score += MATCH_BONUS;
					break;
				default:
					break;
			}
		}
	}

	#finish(): void {
		this.showResult = true;
		const won = this.#fight.matchWinner === 0;
		const draw = this.#fight.matchWinner === null;
		if (this.mode === 'friend') {
			this.friendStatus = 'done';
			return;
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
		this.combo = a.combo;
	}

	// -- Leaving --------------------------------------------------------------------------------

	setPaused(paused: boolean): void {
		this.paused = paused;
	}

	quitToSelect(): void {
		if (this.mode === 'friend' && this.role) squad().relay({ kind: 'boxfight', t: 'end' });
		this.screen = 'select';
		this.showResult = false;
		this.paused = false;
		this.role = null;
		this.friendStatus = 'idle';
		this.#lastSent = '';
	}
}
