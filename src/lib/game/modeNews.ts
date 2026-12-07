/*
 * Made-up headlines for the result sheet's news line. The pool is built from what just happened:
 * a new best, a win or a loss, the countries a game features, and any headline written for that
 * one game. Every line is absurd parody, never a quote.
 */
import { m } from '#lib/paraglide/messages.js';
import { pickOne, type Random } from '#lib/game/random.js';
import { leaderById } from '#lib/theme/leaders.js';
import { modeById, type ModeId } from '#lib/modes/registry.js';

type Inputs = { mode: string; leader: string };
type Template = (inputs: Inputs) => string;

/** Headlines written for one game */
const OWN: Partial<Record<ModeId, () => string>> = {
	agifoundry: m.news_mode_agifoundry,
	meatgrinder: m.news_mode_meatgrinder,
	firewall: m.news_mode_firewall,
	merge: m.news_mode_merge,
	blocks: m.news_mode_blocks
};

/** A record was set */
const BEST: readonly Template[] = [m.news_best_1, m.news_best_2];
/** The run was won */
const WON: readonly Template[] = [m.news_won_1, m.news_won_2];
/** The run was lost */
const LOST: readonly Template[] = [m.news_lost_1, m.news_lost_2];
/** Any headline that only needs the game's name */
const GENERIC: readonly Template[] = [
	m.news_mode_1,
	m.news_mode_2,
	m.news_mode_3,
	m.news_mode_4,
	m.news_mode_5,
	m.news_mode_6,
	m.news_mode_7,
	m.news_mode_8
];

export interface NewsContext {
	mode: ModeId;
	outcome: 'won' | 'lost';
	isNewBest: boolean;
	random: Random;
}

/** One headline about the game that just ended, fitted to the result */
export function modeNews({ mode, outcome, isNewBest, random }: NewsContext): string {
	const game = modeById(mode);
	const leaderId = game.leaders[0];
	const inputs: Inputs = {
		mode: game.name(),
		leader: leaderId ? leaderById(leaderId).name() : ''
	};
	const pool: Template[] = [...(isNewBest ? BEST : []), ...(outcome === 'won' ? WON : LOST)];
	const own = OWN[mode];
	if (own) pool.push(own);
	pool.push(...GENERIC);
	return pickOne(random, pool)(inputs);
}
