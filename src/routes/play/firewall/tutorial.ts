import type { TutorialStep } from '#lib/services/tutorial.js';
import { m } from '#lib/paraglide/messages.js';

export function tutorialSteps(): TutorialStep[] {
	return [
		{
			title: m.firewall_tutorial_title(),
			text: m.firewall_tutorial_goal()
		},
		{
			title: m.firewall_tutorial_title(),
			text: m.firewall_tutorial_gates(),
			target: '[data-tutorial="tunnels"]',
			action: 'tap'
		},
		{
			title: m.firewall_tutorial_title(),
			text: m.firewall_tutorial_scan(),
			target: '[data-tutorial="hud"]'
		},
		{
			title: m.firewall_tutorial_title(),
			text: m.firewall_tutorial_wait(),
			target: '[data-tutorial="wait"]',
			action: 'tap'
		},
		{
			title: m.firewall_tutorial_title(),
			text: m.firewall_tutorial_proxy(),
			target: '[data-tutorial="proxy"]'
		}
	];
}
