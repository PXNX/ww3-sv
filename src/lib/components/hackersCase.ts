/*
 * The words of the casebook: the brief printed when a contract opens, the close printed when it is
 * done, and the line on the result sheet. The rules that pick which case it is live in
 * game/hackers/cases.ts; the cast's names and away messages are shared with the desktop.
 */
import { caseFor, epilogueFor, type Act } from '#lib/game/hackers/cases.js';
import { m } from '#lib/paraglide/messages.js';
import { awayText, castName } from './hackersCast';

const ACT: Record<Act, () => string> = {
	1: m.hackers_act_1,
	2: m.hackers_act_2,
	3: m.hackers_act_3
};

const EPILOGUE = {
	clean: m.hackers_epilogue_clean,
	haul: m.hackers_epilogue_haul,
	archivist: m.hackers_epilogue_archivist
};

/** The dispatch that opens a contract, using the owner's own away message as its character note */
export function caseBrief(ip: string, system: string, n: number): string {
	const file = caseFor(ip, n);
	return m.hackers_case_brief({
		n,
		act: ACT[file.act](),
		owner: castName(file.owner),
		away: awayText(file.owner),
		system
	});
}

/** A short close filed under the same owner once the alarms go down */
export function caseDone(ip: string, n: number, coins: number): string {
	const file = caseFor(ip, n);
	return m.hackers_case_done({
		n,
		act: ACT[file.act](),
		owner: castName(file.owner),
		coins
	});
}

export function caseEpilogue(
	completed: number,
	score: number,
	mailRead: number,
	systemsFound: number
): string {
	return EPILOGUE[epilogueFor(completed, score, mailRead, systemsFound)]();
}
