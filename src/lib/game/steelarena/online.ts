/*
 * Steel Arena between squad mates: the match handshake and each mate's vehicle, relayed by the
 * squad socket or the dev fake. Everyone runs their own arena, but the same seed builds the same
 * map, and the mates are drawn from the positions the others send. Everything a mate sends is
 * validated here before the store or the renderer uses it.
 */
import { CLASSES, type ArenaMode, type ClassId } from './config.js';

/** A hull id is only accepted when it names a real class */
const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isMode = (value: unknown): value is ArenaMode => value === 'ffa' || value === 'tdm';

const isClass = (value: unknown): value is ClassId => CLASS_IDS.includes(value as ClassId);

export type SteelarenaMessage =
	/** A squad mate started a match: same mode, same seed, same map. */
	| { kind: 'steelarena'; t: 'match'; mode: ArenaMode; seed: number }
	/** Where a mate's vehicle is, a few times a second */
	| {
			kind: 'steelarena';
			t: 'state';
			x: number;
			y: number;
			angle: number;
			turret: number;
			classId: ClassId;
			hp: number;
			maxHp: number;
			level: number;
	  }
	/** A mate left the match */
	| { kind: 'steelarena'; t: 'bye' };

/** A squad mate as the arena draws them */
export interface SteelMate {
	id: string;
	name: string;
	x: number;
	y: number;
	angle: number;
	turret: number;
	classId: ClassId;
	hp: number;
	maxHp: number;
	level: number;
	/** When the last position arrived, ms since the epoch */
	at: number;
}

/** How long a mate stays drawn without a new position */
export const MATE_TTL_MS = 2500;
/** How often a player's own vehicle is sent while playing */
export const MATE_SEND_MS = 120;

/** Validates one relay payload from a squad mate; null for anything else on the line */
export function parseSteelarenaMessage(value: unknown): SteelarenaMessage | null {
	if (!isRecord(value) || value.kind !== 'steelarena') return null;
	switch (value.t) {
		case 'match': {
			if (!isMode(value.mode) || !isNum(value.seed) || !Number.isInteger(value.seed)) return null;
			if (value.seed < 0 || value.seed > 0xffffffff) return null;
			return { kind: 'steelarena', t: 'match', mode: value.mode, seed: value.seed };
		}
		case 'state': {
			const { x, y, angle, turret, classId, hp, maxHp, level } = value;
			if (!isNum(x) || !isNum(y) || !isNum(angle) || !isNum(turret)) return null;
			if (!isClass(classId)) return null;
			if (!isNum(hp) || !isNum(maxHp) || maxHp <= 0 || hp < 0 || hp > maxHp) return null;
			if (!isNum(level) || level < 1) return null;
			return {
				kind: 'steelarena',
				t: 'state',
				x,
				y,
				angle,
				turret,
				classId,
				hp,
				maxHp,
				level: Math.min(999, Math.floor(level))
			};
		}
		case 'bye':
			return { kind: 'steelarena', t: 'bye' };
	}
	return null;
}
