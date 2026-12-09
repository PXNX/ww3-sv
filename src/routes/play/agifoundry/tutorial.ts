import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	const title = m.agifoundry_tutorial_title();
	return [
		{ title, text: m.agifoundry_tutorial_gpu() },
		{
			title,
			text: m.agifoundry_tutorial_build(),
			target: '[data-tutorial="palette"]',
			action: 'tap'
		},
		{ title, text: m.agifoundry_tutorial_defend(), target: '[data-tutorial="field"]' },
		{
			title,
			text: m.agifoundry_controls_hint(),
			keys: ['W', 'A', 'S', 'D', '↑', '↓', '←', '→', 'Space', 'P']
		}
	];
}
