/*
 * Boxfight between friends: the squad relay protocol and its parsers. The squad leader is the
 * host and runs the fight simulation; the other member is the guest, sending its controls and
 * drawing the host's snapshots. Everything a friend sends is validated before it is used.
 */
import {
	MAX_GUARD,
	MAX_HEALTH,
	MAX_STAMINA,
	MAX_SUPER,
	ROUND_MS,
	type FightInput,
	type FightPhase,
	type FightState,
	type Side
} from './fight';
import { MOVE_IDS, type MoveId } from './moves';

/** Start parameter of a shared boxfight link: `boxfight_<squad join code>` */
export const BOXFIGHT_START_PREFIX = 'boxfight_';

export function boxfightStartParam(code: string): string {
	return BOXFIGHT_START_PREFIX + code;
}

/** The squad code in a start parameter such as `boxfight_AB12CD`, or null for any other */
export function boxfightCodeOf(startParam: string | null | undefined): string | null {
	if (!startParam?.startsWith(BOXFIGHT_START_PREFIX)) return null;
	const code = startParam.slice(BOXFIGHT_START_PREFIX.length);
	return /^[A-Za-z0-9_-]{4,40}$/.test(code) ? code : null;
}

export type BoxfightMessage =
	/** The host starts (or restarts) a bout */
	| { kind: 'boxfight'; t: 'start'; hostName: string }
	/** The guest's controls, sequence numbered */
	| { kind: 'boxfight'; t: 'input'; seq: number; input: FightInput }
	/** The host's view of the fight */
	| { kind: 'boxfight'; t: 'snapshot'; state: FightState }
	| { kind: 'boxfight'; t: 'end' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isSide = (value: unknown): value is Side => value === 0 || value === 1;

function parseInput(value: unknown): FightInput | null {
	if (!isRecord(value)) return null;
	const { left, right, block, dodge, moves } = value;
	if (typeof left !== 'boolean' || typeof right !== 'boolean') return null;
	if (typeof block !== 'boolean' || typeof dodge !== 'boolean') return null;
	if (!Array.isArray(moves) || moves.some((move) => !MOVE_IDS.includes(move as MoveId)))
		return null;
	return { left, right, block, dodge, moves: moves as MoveId[] };
}

const PHASES: readonly FightPhase[] = ['fight', 'roundEnd', 'matchEnd'];

function parseFighter(value: unknown): boolean {
	if (!isRecord(value)) return false;
	for (const key of [
		'x',
		'health',
		'stamina',
		'guard',
		'super',
		'dodgeMs',
		'invulnMs',
		'stunMs',
		'downMs',
		'combo',
		'comboTimer',
		'flashMs',
		'roundsWon'
	]) {
		if (!isNum(value[key])) return false;
	}
	if (value.facing !== 1 && value.facing !== -1) return false;
	if (value.dodgeDir !== 1 && value.dodgeDir !== -1) return false;
	if (typeof value.blocking !== 'boolean') return false;
	const action = value.action;
	if (action !== null) {
		if (!isRecord(action)) return false;
		if (!MOVE_IDS.includes(action.move as MoveId)) return false;
		if (!isNum(action.elapsed) || typeof action.hit !== 'boolean') return false;
	}
	if (!isNum(value.health) || value.health > MAX_HEALTH) return false;
	if (!isNum(value.stamina) || value.stamina > MAX_STAMINA) return false;
	if (!isNum(value.guard) || value.guard > MAX_GUARD) return false;
	if (!isNum(value.super) || value.super > MAX_SUPER) return false;
	return true;
}

function parseState(value: unknown): FightState | null {
	if (!isRecord(value)) return null;
	const { fighters, round, roundMs, phase, phaseMs, roundWinner, matchWinner, elapsedMs } = value;
	if (!Array.isArray(fighters) || fighters.length !== 2) return null;
	if (!fighters.every(parseFighter)) return null;
	if (!isNum(round) || round < 1) return null;
	if (!isNum(roundMs) || roundMs < 0 || roundMs > ROUND_MS) return null;
	if (!PHASES.includes(phase as FightPhase)) return null;
	if (!isNum(phaseMs) || !isNum(elapsedMs)) return null;
	if (roundWinner !== null && !isSide(roundWinner)) return null;
	if (matchWinner !== null && !isSide(matchWinner)) return null;
	return value as unknown as FightState;
}

/** Validates one relay payload from a squad mate; null for anything else on the line */
export function parseBoxfightMessage(value: unknown): BoxfightMessage | null {
	if (!isRecord(value) || value.kind !== 'boxfight') return null;
	switch (value.t) {
		case 'start':
			return {
				kind: 'boxfight',
				t: 'start',
				hostName: typeof value.hostName === 'string' ? value.hostName.slice(0, 32) : ''
			};
		case 'input': {
			const input = parseInput(value.input);
			if (!input || !isNum(value.seq)) return null;
			return { kind: 'boxfight', t: 'input', seq: value.seq, input };
		}
		case 'snapshot': {
			const state = parseState(value.state);
			return state ? { kind: 'boxfight', t: 'snapshot', state } : null;
		}
		case 'end':
			return { kind: 'boxfight', t: 'end' };
	}
	return null;
}
