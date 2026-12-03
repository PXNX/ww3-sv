import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	return [
		{ title: m.meatgrinder_tutorial_title(), text: m.meatgrinder_tutorial_gates() },
		{ title: m.meatgrinder_tutorial_title(), text: m.meatgrinder_tutorial_colours(), target: '[data-tutorial="gates"]' },
		{ title: m.meatgrinder_tutorial_title(), text: m.meatgrinder_tutorial_battle(), target: '[data-tutorial="hud"]' }
	];
}
