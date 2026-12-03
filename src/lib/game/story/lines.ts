/*
 * Dialogue script for Story Mode. Words come from paraglide messages so every locale can translate
 * them; the mission/correct-answer structure lives in campaign.ts.
 */
import { m } from '#lib/paraglide/messages.js';

export interface MissionLines {
	briefing: string;
	options: readonly [string, string, string];
	right: string;
	wrong: string;
}

export function getMissionLines(): readonly MissionLines[] {
	return [
		{
			briefing: m.story_swarm_briefing(),
			options: [m.story_swarm_a(), m.story_swarm_b(), m.story_swarm_c()],
			right: m.story_swarm_right(),
			wrong: m.story_swarm_wrong()
		},
		{
			briefing: m.story_convoy_briefing(),
			options: [m.story_convoy_a(), m.story_convoy_b(), m.story_convoy_c()],
			right: m.story_convoy_right(),
			wrong: m.story_convoy_wrong()
		},
		{
			briefing: m.story_ledger_briefing(),
			options: [m.story_ledger_a(), m.story_ledger_b(), m.story_ledger_c()],
			right: m.story_ledger_right(),
			wrong: m.story_ledger_wrong()
		},
		{
			briefing: m.story_prices_briefing(),
			options: [m.story_prices_a(), m.story_prices_b(), m.story_prices_c()],
			right: m.story_prices_right(),
			wrong: m.story_prices_wrong()
		},
		{
			briefing: m.story_uplink_briefing(),
			options: [m.story_uplink_a(), m.story_uplink_b(), m.story_uplink_c()],
			right: m.story_uplink_right(),
			wrong: m.story_uplink_wrong()
		},
		{
			briefing: m.story_target_briefing(),
			options: [m.story_target_a(), m.story_target_b(), m.story_target_c()],
			right: m.story_target_right(),
			wrong: m.story_target_wrong()
		}
	];
}
