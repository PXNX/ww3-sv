/*
 * Boxfight: the moves of a bout. Every move runs through windup, active and recovery in
 * milliseconds; the active window is when it can connect. Values are tuned for a ring 900 units
 * wide with fighters about 44 units across, so `range` is a center-to-center distance.
 */

export type MoveId = 'jab' | 'hook' | 'grapple' | 'super';

export const MOVE_IDS: readonly MoveId[] = ['jab', 'hook', 'grapple', 'super'];

export interface MoveSpec {
	/** Milliseconds before the move can connect */
	windup: number;
	/** Milliseconds the move stays able to connect */
	active: number;
	/** Milliseconds locked in place after the active window */
	recovery: number;
	damage: number;
	/** Stamina spent when the move starts; without it the move does not start */
	stamina: number;
	/** Center-to-center distance the move reaches */
	range: number;
	/** How far the hit shoves the opponent back */
	knockback: number;
	/** Milliseconds the opponent cannot act after being hit cleanly */
	hitstun: number;
	/** Guard damage when the opponent blocks it */
	guardDamage: number;
	/** A blocked super still goes through */
	unblockable: boolean;
	/** How far the attacker steps forward over windup and active */
	lunge: number;
	/** Super meter gained by the attacker when it lands */
	superGain: number;
}

export const MOVES: Record<MoveId, MoveSpec> = {
	jab: {
		windup: 90,
		active: 60,
		recovery: 130,
		damage: 5,
		stamina: 5,
		range: 52,
		knockback: 8,
		hitstun: 120,
		guardDamage: 6,
		unblockable: false,
		lunge: 6,
		superGain: 8
	},
	hook: {
		windup: 190,
		active: 80,
		recovery: 240,
		damage: 12,
		stamina: 13,
		range: 60,
		knockback: 22,
		hitstun: 260,
		guardDamage: 18,
		unblockable: false,
		lunge: 14,
		superGain: 10
	},
	grapple: {
		windup: 140,
		active: 70,
		recovery: 320,
		damage: 18,
		stamina: 16,
		range: 36,
		knockback: 0,
		hitstun: 420,
		guardDamage: 0,
		unblockable: false,
		lunge: 22,
		superGain: 12
	},
	super: {
		windup: 320,
		active: 120,
		recovery: 380,
		damage: 28,
		stamina: 0,
		range: 72,
		knockback: 40,
		hitstun: 600,
		guardDamage: 100,
		unblockable: true,
		lunge: 30,
		superGain: 0
	}
};

/** The super meter the super needs; the meter's maximum too */
export const SUPER_COST = 100;
