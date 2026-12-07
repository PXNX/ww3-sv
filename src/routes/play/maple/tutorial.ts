import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	return [
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_goal()
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_steer(),
			target: '[data-tutorial="playfield"]',
			action: 'tap'
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_cart()
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_guards(),
			target: '[data-tutorial="playfield"]',
			action: 'tap'
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_routines()
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_tutorial_noise()
		},
		{
			title: m.maple_tutorial_title(),
			text: m.maple_controls_hint(),
			keys: ['↑', '↓', '←', '→', 'W', 'A', 'S', 'D', 'Space', '.']
		}
	];
}
