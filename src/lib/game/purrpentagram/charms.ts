/*
 * Charms: the reward between two nights. The player picks one of a few, and it stays for the rest
 * of the run, so every run grows its own way. The ninth life is the only one that can come back.
 */
import { shuffle, type Random } from '#lib/game/random.js';
import { CHARM_OFFERS } from './config';

export const CHARMS = ['brush', 'wax', 'catnip', 'ninth', 'bell', 'eye'] as const;
export type CharmId = (typeof CHARMS)[number];

/** The charms on offer: never one the player already has, except another life */
export function offerCharms(
	owned: readonly CharmId[],
	random: Random,
	count = CHARM_OFFERS
): CharmId[] {
	const open = CHARMS.filter((charm) => charm === 'ninth' || !owned.includes(charm));
	return shuffle(random, open).slice(0, count);
}
