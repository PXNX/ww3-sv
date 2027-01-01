/*
 * Tracks whether a game mode's tutorial has already been shown on this device, so it only
 * ever appears once per mode instead of cluttering every replay.
 *
 * The tutorial itself is an interactive step wizard (see InteractiveTutorial.svelte): every step
 * spotlights a real control on the page and, for `action: 'tap'` steps, only advances once the
 * player has actually used that control. Each game describes its steps in its own `tutorial.ts`.
 */

import { localStore } from './storage';

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

/**
 * True only the first time this mode is played on this device. Marks it seen immediately, so a
 * reload or a second visit never shows the tutorial again.
 */
export function firstPlay(mode: string): boolean {
	const key = `tutorial:${mode}`;
	const seen = localStore().read(key, false, isBoolean);
	if (!seen) localStore().write(key, true);
	return !seen;
}

export type TutorialFrame = {
	width: number;
	height: number;
	/** Frame origin in viewport coordinates. */
	x?: number;
	y?: number;
};

export type TutorialSpotRect = { left: number; top: number; width: number; height: number };

export type TutorialPlacement = { width: number; left: number; top: number };

/**
 * Where the callout card goes inside the tutorial overlay frame. The frame is the fixed
 * inset-0 root (which can be offset or transformed), so frame-relative coordinates are used
 * even though the target's spot rect is measured in viewport coordinates.
 */
export function tutorialPlacement(
	frame: TutorialFrame,
	spot: TutorialSpotRect | null,
	cardHeight: number
): TutorialPlacement {
	const width = Math.min(360, Math.max(240, frame.width - 24));
	if (!spot) {
		return {
			width,
			left: Math.round((frame.width - width) / 2),
			top: Math.max(12, frame.height - cardHeight - 20)
		};
	}
	const pad = 6;
	const spotLeft = spot.left - (frame.x ?? 0);
	const spotTop = spot.top - (frame.y ?? 0);
	const left = Math.min(
		Math.max(12, spotLeft + spot.width / 2 - width / 2),
		Math.max(12, frame.width - width - 12)
	);
	const below = spotTop + spot.height + pad + 12;
	const above = spotTop - cardHeight - pad - 12;
	const top =
		below + cardHeight < frame.height - 12
			? below
			: above >= 12
				? above
				: Math.max(12, frame.height - cardHeight - 12);
	return { width, left, top };
}

export type TutorialRect = { left: number; top: number; right: number; bottom: number };

/**
 * Whether a tap counts as doing a spotlight step. A tap on the highlighted control counts, and so
 * does a tap anywhere in the spotlight — a game's Start or Resume overlay often covers the
 * target on the first visit, and the tap lands on that overlay rather than on the control itself.
 */
export function tutorialTapHits(
	point: { x: number; y: number },
	onTarget: boolean,
	spot: TutorialRect | null
): boolean {
	if (onTarget) return true;
	if (!spot) return false;
	// The visible spotlight border sits 6px outside the measured element
	const pad = 6;
	return (
		point.x >= spot.left - pad &&
		point.x <= spot.right + pad &&
		point.y >= spot.top - pad &&
		point.y <= spot.bottom + pad
	);
}

export type TutorialStep = {
	/** Short heading. Use an existing translated `<mode>_tutorial_*` message. */
	title: string;
	/** One short tip. Use an existing translated `<mode>_tutorial_*` message. */
	text: string;
	/**
	 * Selector of a real control in the page, e.g. `[data-tutorial="start"]`. Add a
	 * `data-tutorial` attribute to the element if it has no stable selector. Omit for a step that
	 * only explains something.
	 */
	target?: string;
	/**
	 * 'tap' makes the player use the spotlighted control to advance. Without it the step advances
	 * with the Next button (or Enter / arrow right).
	 */
	action?: 'tap';
	/**
	 * Keys the step talks about, drawn as daisyUI `kbd` caps under the text: `['W', 'A', 'S', 'D']`
	 * or `['↑', '↓', '←', '→', 'Space', 'P']`.
	 */
	keys?: readonly string[];
};
