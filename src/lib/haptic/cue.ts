/*
 * Maps a haptic intensity (0 to 1) onto the named cues Telegram's haptic engine understands.
 * The vibration API takes durations instead, so it keeps its own patterns in haptic.svelte.ts.
 * Pure, so the mapping is tested without a browser.
 */

export type HapticCue = { kind: 'impact'; style: 'light' | 'medium' | 'heavy' };

/** The Telegram cue for an intensity; null means no feedback */
export function hapticCue(intensity: number): HapticCue | null {
	const level = Math.max(0, Math.min(1, intensity));
	if (level <= 0) return null;
	if (level < 0.4) return { kind: 'impact', style: 'light' };
	if (level < 0.8) return { kind: 'impact', style: 'medium' };
	return { kind: 'impact', style: 'heavy' };
}
