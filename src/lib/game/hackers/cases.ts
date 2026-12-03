/*
 * The casebook: every bank on the target list belongs to someone from the cast, and every contract
 * is filed under that owner. The act comes from the contract number, so coming back to the same
 * bank later reads like the next chapter rather than the same job again. Only ids and numbers live
 * here; the words are in hackersCase.ts and the message files.
 */
import { ownerOf, type CastId } from './lore.js';

export const ACTS = [1, 2, 3] as const;
export type Act = (typeof ACTS)[number];

export interface CaseFile {
	owner: CastId;
	act: Act;
}

/** The act cycles with the contract number, starting at the first one */
export function actFor(contractNumber: number): Act {
	if (!Number.isFinite(contractNumber) || contractNumber < 1) return 1;
	return ACTS[(Math.floor(contractNumber) - 1) % ACTS.length] ?? 1;
}

/** Which case file a hit on this address belongs to */
export function caseFor(ip: string, contractNumber: number): CaseFile {
	return { owner: ownerOf(ip), act: actFor(contractNumber) };
}

/** How the night is remembered on the result sheet */
export type Epilogue = 'clean' | 'haul' | 'archivist';

/**
 * Reading the cast's mail or finding their network says more about the night than the score does,
 * so those take precedence; otherwise a big haul outranks a quiet one.
 */
export function epilogueFor(
	completed: number,
	score: number,
	mailRead: number,
	systemsFound: number
): Epilogue {
	if (mailRead >= 4 || systemsFound >= 2) return 'archivist';
	if (score >= 2500 || completed >= 12) return 'haul';
	return 'clean';
}
