/*
 * The cast's names and away messages, shared by the terminal's mail archive, the bank desktop and
 * the casebook lines in the log. Every bank belongs to one of them, so the same voice turns up in
 * every part of a contract.
 */
import { m } from '#lib/paraglide/messages.js';
import type { CastId } from '#lib/game/hackers/lore.js';
import { leaderById } from '#lib/theme/leaders.js';

const AWAY: Record<CastId, () => string> = {
	putin: m.hackers_away_putin,
	trump: m.hackers_away_trump,
	kim: m.hackers_away_kim,
	maduro: m.hackers_away_maduro,
	zuckerberg: m.hackers_away_zuckerberg,
	musk: m.hackers_away_musk,
	altman: m.hackers_away_altman,
	huang: m.hackers_away_huang,
	leader: m.hackers_away_leader
};

export const awayText = (id: CastId): string => AWAY[id]();

export const castName = (id: CastId | 'all'): string =>
	id === 'all'
		? m.hackers_mail_everyone()
		: id === 'leader'
			? m.hackers_cast_leader()
			: leaderById(id).name();
