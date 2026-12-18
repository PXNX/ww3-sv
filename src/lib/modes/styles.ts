/*
 * How a game is played, for grouping the list on the start screen: quick reflexes, aiming and
 * defending, running and flying, commanding, infiltrating, puzzles, riddles, running a business.
 * Every game has exactly one style; the record below is typed over all game ids, so adding a game
 * without a style does not compile.
 */
import type { ModeId } from './registry.js';

/** In the order the groups appear on the start screen */
export const PLAY_STYLES = [
	'reaction',
	'platformer',
	'shooter',
	'tactics',
	'infiltration',
	'puzzle',
	'riddle',
	'management'
] as const;

export type PlayStyle = (typeof PLAY_STYLES)[number];

export const STYLE_OF_MODE: Record<ModeId, PlayStyle> = {
	// Fast fingers: tap, swipe, hold or wait for the right moment
	slice: 'reaction',
	whack: 'reaction',
	veto: 'reaction',
	centrifuge: 'reaction',
	leakpatrol: 'reaction',
	redsquare: 'reaction',
	slider: 'reaction',
	dragonstack: 'reaction',
	tug: 'reaction',
	pfand: 'reaction',
	maginot: 'reaction',
	boxfight: 'reaction',
	popthebubble: 'reaction',

	// Run, jump, steer and fly past what is in the way
	runcomrade: 'platformer',
	venezuela: 'platformer',
	flamingo: 'platformer',
	balloon: 'platformer',
	convoy: 'platformer',
	gpsliar: 'platformer',
	grain: 'platformer',

	// Aim, shoot and hold a line
	shootdown: 'shooter',
	dronewall: 'shooter',
	fury: 'shooter',
	raid: 'shooter',
	dome: 'shooter',
	steelarena: 'shooter',

	// Fit, merge, link and slide: find the move that works
	blocks: 'puzzle',
	merge: 'puzzle',
	parking: 'puzzle',
	beltroad: 'puzzle',
	suez: 'puzzle',
	pipeline: 'puzzle',
	minefield: 'puzzle',
	shuffle: 'puzzle',
	curling: 'puzzle',

	// Words, clues, memory and deduction: work it out
	wordle: 'riddle',
	purrpentagram: 'riddle',
	vault: 'riddle',
	fleethunt: 'riddle',
	maze: 'riddle',
	alignment: 'riddle',
	modelhearing: 'riddle',

	// Command units and plan the operation against an opponent
	chess: 'tactics',
	warroom: 'tactics',
	falklands: 'tactics',
	sondage: 'tactics',
	beachhead: 'tactics',
	meatgrinder: 'tactics',

	// Sneak, hack and identify: win the mission, not just the fight
	hackers: 'infiltration',
	recon: 'infiltration',
	sabotage: 'infiltration',
	killswitch: 'infiltration',
	firewall: 'infiltration',
	maple: 'infiltration',
	bordershift: 'infiltration',

	// Run a business and keep it supplied
	tycoon: 'management',
	energiewende: 'management',
	petrobras: 'management',
	rareearth: 'management',
	chipfab: 'management',
	gpugrid: 'management',
	feedtuner: 'management',
	agifoundry: 'management',
	grove: 'management',
	blend: 'management',
	droneworks: 'management'
};
