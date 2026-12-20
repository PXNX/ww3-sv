/*
 * The player's agent as a small canvas face: skin, a cap of hair and eyes, in the saved look's
 * colours and with the game's thick ink outline. Games that draw the agent themselves (a driver in
 * a tank, the face of a bubble) share it, so "you" reads the same everywhere.
 */
import type { AvatarLook } from './look.js';

const INK = '#111111';

/**
 * Draws the agent's head centred on (x, y), `radius` pixels across half its width. Small sizes
 * keep only what still reads: the skin disc and the hair.
 */
export function drawAgentFace(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	look: AvatarLook
): void {
	if (radius < 1.5) return;
	ctx.save();
	ctx.translate(x, y);

	// The head
	ctx.fillStyle = look.skin;
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(1, radius * 0.16);
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	// The hair as a cap over the top, with a fringe over the brow
	ctx.save();
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.clip();
	ctx.strokeStyle = look.hairColor;
	ctx.lineWidth = radius * 0.52;
	ctx.beginPath();
	ctx.arc(0, 0, radius * 0.82, Math.PI * 1.02, Math.PI * 1.98);
	ctx.stroke();
	ctx.restore();

	if (radius >= 3) {
		// Ink that reads on the skin: dark on a light face, light on a dark one
		const ink = readableInk(look.skin);
		// Eyes
		ctx.fillStyle = ink;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(
				side * radius * 0.36,
				radius * 0.18,
				radius * 0.11,
				radius * 0.17,
				0,
				0,
				Math.PI * 2
			);
			ctx.fill();
		}
		// A small smile
		ctx.strokeStyle = ink;
		ctx.lineWidth = Math.max(1, radius * 0.1);
		ctx.beginPath();
		ctx.arc(0, radius * 0.3, radius * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
		ctx.stroke();
	}

	ctx.restore();
}

/** Dark ink on a light colour, a pale one on a dark colour */
function readableInk(color: string): string {
	const hex = color.replace('#', '');
	if (hex.length < 6) return INK;
	const value = Number.parseInt(hex.slice(0, 6), 16);
	const r = (value >> 16) & 255;
	const g = (value >> 8) & 255;
	const b = value & 255;
	return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? INK : '#f5f0e6';
}
