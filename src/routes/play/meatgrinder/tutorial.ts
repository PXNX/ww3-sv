import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	return [
		{ title: m.meatgrinder_tutorial_title(), text: m.meatgrinder_tutorial_defend() },
		{
			title: m.meatgrinder_tutorial_title(),
			text: m.meatgrinder_tutorial_gates(),
			target: '[data-tutorial="gates"]',
			action: 'tap'
		},
		{
			title: m.meatgrinder_tutorial_title(),
			text: m.meatgrinder_tutorial_waves(),
			target: '[data-tutorial="field"]'
		},
		{
			title: m.meatgrinder_tutorial_title(),
			text: m.meatgrinder_tutorial_controls(),
			target: '[data-tutorial="hud"]'
		},
		{
			title: m.meatgrinder_tutorial_title(),
			text: m.meatgrinder_controls_hint(),
			keys: ['1', '2', '3', 'A', 'S', 'D', 'P']
		}
	];
}
