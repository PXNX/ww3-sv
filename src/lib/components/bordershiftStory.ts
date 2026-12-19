/*
 * The story of a Border Shift night, told by the radio and by the morning press.
 *
 * The neighbour's station sends a transmission with every new shift: six written ones for the
 * first six shifts, then a pool that keeps rotating for however long the night lasts. Each call
 * also leaves a line behind - what the barrier just did to somebody - and the night closes with
 * the morning press conference, which reads very differently depending on why it ended.
 *
 * The strings live in the message files, so every language can tell the story for itself.
 */
import type { ConvoyTruth } from '#lib/game/bordershift/convoys.js';
import type { BorderShiftOutcome, DecisionKind } from '#lib/game/bordershift/state.js';
import { m } from '#lib/paraglide/messages.js';

export interface Transmission {
	/** Who is speaking, with the time of night */
	speaker: () => string;
	text: () => string;
}

const WAVES: readonly Transmission[] = [
	{
		speaker: () => m.bordershift_story_1_speaker(),
		text: () => m.bordershift_story_1_text()
	},
	{
		speaker: () => m.bordershift_story_2_speaker(),
		text: () => m.bordershift_story_2_text()
	},
	{
		speaker: () => m.bordershift_story_3_speaker(),
		text: () => m.bordershift_story_3_text()
	},
	{
		speaker: () => m.bordershift_story_4_speaker(),
		text: () => m.bordershift_story_4_text()
	},
	{
		speaker: () => m.bordershift_story_5_speaker(),
		text: () => m.bordershift_story_5_text()
	},
	{
		speaker: () => m.bordershift_story_6_speaker(),
		text: () => m.bordershift_story_6_text()
	}
];

/** What the radio says once the written shifts are over; it repeats from here on */
const LATE: readonly Transmission[] = [
	{
		speaker: () => m.bordershift_story_late_1_speaker(),
		text: () => m.bordershift_story_late_1_text()
	},
	{
		speaker: () => m.bordershift_story_late_2_speaker(),
		text: () => m.bordershift_story_late_2_text()
	},
	{
		speaker: () => m.bordershift_story_late_3_speaker(),
		text: () => m.bordershift_story_late_3_text()
	},
	{
		speaker: () => m.bordershift_story_late_4_speaker(),
		text: () => m.bordershift_story_late_4_text()
	}
];

/** The radio line of a shift: the written ones first, then the rotating pool */
export function transmissionFor(wave: number): Transmission {
	const at = Math.max(1, Math.round(wave));
	if (at <= WAVES.length) return WAVES[at - 1];
	return LATE[(at - WAVES.length - 1) % LATE.length];
}

/** What a call left behind: the truth of the convoy and whether the barrier got it right */
export function verdictStory(truth: ConvoyTruth, kind: DecisionKind): string {
	if (kind === 'correct') {
		if (truth === 'family') return m.bordershift_story_family_right();
		if (truth === 'tunnel') return m.bordershift_story_tunnel_right();
		return m.bordershift_story_psyops_right();
	}
	if (truth === 'family') return m.bordershift_story_family_wrong();
	if (truth === 'tunnel') return m.bordershift_story_tunnel_wrong();
	return m.bordershift_story_psyops_wrong();
}

/** The press conference line the night earns */
export function closingFor(outcome: BorderShiftOutcome | null): string {
	return outcome === 'reputation'
		? m.bordershift_story_end_reputation()
		: m.bordershift_story_end_destabilised();
}
