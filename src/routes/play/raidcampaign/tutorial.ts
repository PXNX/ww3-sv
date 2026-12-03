import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	return [
		{
			title: m.raidcampaign_tutorial_title(),
			text: m.raidcampaign_tutorial_goal()
		},
		{
			title: m.raidcampaign_tutorial_title(),
			text: m.raidcampaign_tutorial_move(),
			target: '[data-tutorial="playfield"]'
		},
		{
			title: m.raidcampaign_tutorial_title(),
			text: m.raidcampaign_tutorial_talk(),
			target: '[data-tutorial="hud"]'
		},
		{
			title: m.raidcampaign_tutorial_title(),
			text: m.raidcampaign_tutorial_fight(),
			target: '[data-tutorial="controls"]'
		}
	];
}
