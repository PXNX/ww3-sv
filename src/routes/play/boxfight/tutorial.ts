import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	const title = m.boxfight_tutorial_title();
	return [
		{
			title,
			text: m.boxfight_intro()
		},
		{
			title,
			text: m.boxfight_controls_hint(),
			target: '[data-tutorial="ring"]',
			action: 'tap'
		},
		{
			title,
			text: m.boxfight_moves_hint(),
			target: '[data-tutorial="controls"]',
			action: 'tap'
		},
		{
			title,
			text: m.boxfight_timing_hint()
		},
		{
			title,
			text: m.boxfight_super_intro(),
			keys: ['A', 'D', 'S', 'Space', 'J', 'K', 'L', 'U']
		}
	];
}
