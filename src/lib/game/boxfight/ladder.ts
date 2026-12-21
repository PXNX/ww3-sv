/*
 * The title ladder: six contenders with a style of their own, beaten one after the other. Each
 * brings an AI profile and a look the renderer draws; names and trash talk live in the messages.
 */
import type { AiProfile } from './ai';

export type ContenderId = 'tiger' | 'haymaker' | 'auditor' | 'veto' | 'curtain' | 'champ';

/** Something to know a contender by, drawn on the head */
export type HeadProp = 'none' | 'ears' | 'moustache' | 'glasses' | 'bun' | 'mask' | 'crown';

export interface BoxerLook {
	skin: string;
	hair: string;
	/** Trunks and gloves */
	kit: string;
	/** The darker side of the kit */
	kitDark: string;
	prop: HeadProp;
	/** Body width against the standard boxer */
	bulk: number;
}

export interface Contender {
	id: ContenderId;
	look: BoxerLook;
	profile: AiProfile;
	/** Super meter it brings into the first round */
	startSuper: number;
	/** Points for beating it */
	purse: number;
}

export const LADDER: readonly Contender[] = [
	// All bark: comes forward, never guards
	{
		id: 'tiger',
		look: {
			skin: '#f0a552',
			hair: '#7a4a1c',
			kit: '#e08a2c',
			kitDark: '#a85f16',
			prop: 'ears',
			bulk: 0.94
		},
		profile: {
			reactionMs: 430,
			blockChance: 0.12,
			dodgeChance: 0.05,
			attackChance: 0.5,
			superChance: 0.3,
			tiredAt: 12,
			parryChance: 0,
			riseChance: 0,
			taste: { jab: 8, hook: 2, grapple: 0 }
		},
		startSuper: 0,
		purse: 200
	},
	// Swings for the fences: slow hooks that ask to be parried or interrupted
	{
		id: 'haymaker',
		look: {
			skin: '#d9a066',
			hair: '#3b2a1e',
			kit: '#8f2f3a',
			kitDark: '#5f1c26',
			prop: 'moustache',
			bulk: 1.16
		},
		profile: {
			reactionMs: 340,
			blockChance: 0.25,
			dodgeChance: 0.04,
			attackChance: 0.72,
			superChance: 0.5,
			tiredAt: 18,
			parryChance: 0,
			riseChance: 0.35,
			taste: { jab: 1, hook: 8, grapple: 2 }
		},
		startSuper: 0,
		purse: 350
	},
	// Hides behind the guard: needs a slam or a broken guard
	{
		id: 'auditor',
		look: {
			skin: '#e8c39e',
			hair: '#8d8d86',
			kit: '#5d6f86',
			kitDark: '#3c4a5c',
			prop: 'glasses',
			bulk: 0.96
		},
		profile: {
			reactionMs: 230,
			blockChance: 0.8,
			dodgeChance: 0.05,
			attackChance: 0.45,
			superChance: 0.6,
			tiredAt: 40,
			parryChance: 0.1,
			riseChance: 0.4,
			taste: { jab: 6, hook: 2, grapple: 2 }
		},
		startSuper: 0,
		purse: 500
	},
	// Says no: slips and parries, punishes mashing
	{
		id: 'veto',
		look: {
			skin: '#c98b5e',
			hair: '#2b1d1d',
			kit: '#6b4c9a',
			kitDark: '#452c6b',
			prop: 'bun',
			bulk: 0.92
		},
		profile: {
			reactionMs: 190,
			blockChance: 0.3,
			dodgeChance: 0.42,
			attackChance: 0.6,
			superChance: 0.7,
			tiredAt: 36,
			parryChance: 0.26,
			riseChance: 0.5,
			taste: { jab: 5, hook: 4, grapple: 1 }
		},
		startSuper: 25,
		purse: 700
	},
	// A wall that walks: slams and heavy hooks
	{
		id: 'curtain',
		look: {
			skin: '#b9b4aa',
			hair: '#4a4a4a',
			kit: '#4b5a3c',
			kitDark: '#2e3a24',
			prop: 'mask',
			bulk: 1.24
		},
		profile: {
			reactionMs: 170,
			blockChance: 0.6,
			dodgeChance: 0.08,
			attackChance: 0.8,
			superChance: 0.8,
			tiredAt: 30,
			parryChance: 0.18,
			riseChance: 0.8,
			taste: { jab: 2, hook: 5, grapple: 6 }
		},
		startSuper: 40,
		purse: 1000
	},
	// The reigning champion does all of it
	{
		id: 'champ',
		look: {
			skin: '#8d5a3b',
			hair: '#111111',
			kit: '#ddb93c',
			kitDark: '#9a7c17',
			prop: 'crown',
			bulk: 1.08
		},
		profile: {
			reactionMs: 125,
			blockChance: 0.66,
			dodgeChance: 0.22,
			attackChance: 0.88,
			superChance: 0.95,
			tiredAt: 34,
			parryChance: 0.34,
			riseChance: 1,
			taste: { jab: 5, hook: 5, grapple: 3 }
		},
		startSuper: 60,
		purse: 1600
	}
];

export function contenderOf(id: ContenderId): Contender {
	return LADDER.find((entry) => entry.id === id) ?? LADDER[0];
}

/** The rung a fight ladder progress of `beaten` contenders leaves open */
export function isUnlocked(index: number, beaten: number): boolean {
	return index <= beaten;
}

/** The player's red corner and the friend's blue corner */
export const RED_LOOK: BoxerLook = {
	skin: '#d9a066',
	hair: '#4a3323',
	kit: '#e5484d',
	kitDark: '#a32c33',
	prop: 'none',
	bulk: 1
};
export const BLUE_LOOK: BoxerLook = {
	skin: '#d9a066',
	hair: '#2f2a26',
	kit: '#4fa8d8',
	kitDark: '#2b6f96',
	prop: 'none',
	bulk: 1
};
