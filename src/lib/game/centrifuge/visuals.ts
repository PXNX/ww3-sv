/*
 * Small deterministic helpers for the Centrifuge Spin visuals. Nothing here touches the game
 * rules: the crack lines that spread over the scene after a lost heart are decoration, and the
 * same seed always draws the same cracks so a re-render does not make the glass jitter.
 */

/** A tiny linear congruential generator, 0 to 1, so a seed always draws the same shape */
function dice(seed: number): () => number {
	let state = (Math.abs(Math.round(seed)) % 233280) + 1;
	return () => {
		state = (state * 9301 + 49297) % 233280;
		return state / 233280;
	};
}

/**
 * Glass cracks radiating from the middle of a 200x200 viewBox: a main line with a short branch
 * each, so a lost heart reads as one hit rather than a spider web.
 */
export function crackLines(seed: number, count = 7): string[] {
	const roll = dice(seed);
	const lines: string[] = [];
	for (let i = 0; i < count; i++) {
		const angle = (i / count) * Math.PI * 2 + roll() * 0.6;
		const length = 42 + roll() * 52;
		const bend = (roll() - 0.5) * 0.5;
		const mid = 0.45 + roll() * 0.2;
		const knee = {
			x: 100 + Math.cos(angle) * length * mid,
			y: 100 + Math.sin(angle) * length * mid
		};
		const end = {
			x: 100 + Math.cos(angle + bend) * length,
			y: 100 + Math.sin(angle + bend) * length
		};
		lines.push(
			`M100 100 L${knee.x.toFixed(1)} ${knee.y.toFixed(1)} L${end.x.toFixed(1)} ${end.y.toFixed(1)}`
		);
		const branch = angle + bend + (roll() < 0.5 ? 0.7 : -0.7);
		const twig = {
			x: knee.x + Math.cos(branch) * length * 0.24,
			y: knee.y + Math.sin(branch) * length * 0.24
		};
		lines.push(
			`M${knee.x.toFixed(1)} ${knee.y.toFixed(1)} L${twig.x.toFixed(1)} ${twig.y.toFixed(1)}`
		);
	}
	return lines;
}

/** 0 to 1: how loud the scares on screen are right now, for the TV wall and the alert lighting */
export function panicOf(scares: readonly { intensity: number }[]): number {
	let panic = 0;
	for (const scare of scares) panic = Math.max(panic, scare.intensity);
	return Math.min(1, Math.max(0, panic));
}
