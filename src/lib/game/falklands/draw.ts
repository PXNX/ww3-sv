/*
 * Canvas drawing for the Falklands chart: the chart furniture (graticule, compass rose, weather
 * fronts, wind arrows), the task-force and enemy tokens, the home port, the islands and the things
 * floating in the zones. Everything here only paints; positions and motion come from the
 * component's animation loop.
 */
import type { ZoneKind } from './zones.js';

const INK = '#111111';

function outline(ctx: CanvasRenderingContext2D, fill: string, width = 1.6) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = width;
	ctx.stroke();
}

/** A warship heading right; (x, y) is the waterline centre and `scale` 1 is about 30px long */
export function drawShip(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	angle: number,
	scale: number,
	color: string,
	flash: number
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	ctx.scale(scale, scale);
	// Hull
	ctx.beginPath();
	ctx.moveTo(-16, -4);
	ctx.lineTo(17, -4);
	ctx.lineTo(12, 5);
	ctx.lineTo(-13, 5);
	ctx.closePath();
	outline(ctx, color);
	// Superstructure, funnel and gun
	ctx.beginPath();
	ctx.rect(-6, -11, 11, 7);
	outline(ctx, '#e8e1bc');
	ctx.beginPath();
	ctx.rect(-2, -16, 4, 5);
	outline(ctx, '#d6d2c0');
	ctx.beginPath();
	ctx.rect(8, -7, 6, 3);
	outline(ctx, '#555555');
	ctx.beginPath();
	ctx.moveTo(-10, -4);
	ctx.lineTo(-10, -13);
	ctx.strokeStyle = INK;
	ctx.stroke();
	if (flash > 0) {
		ctx.globalAlpha = Math.min(1, flash);
		ctx.fillStyle = '#ff5a4d';
		ctx.fillRect(-17, -17, 36, 24);
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}

/** The little icon of what lies in a zone, centred on (x, y) at the water; `t` drives the bobbing */
export function drawZoneItem(
	ctx: CanvasRenderingContext2D,
	kind: ZoneKind,
	x: number,
	y: number,
	scale: number,
	t: number
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	if (kind === 'mine') {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(0, 4);
		ctx.lineTo(0, 12);
		ctx.stroke();
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2;
			ctx.beginPath();
			ctx.moveTo(Math.cos(a) * 5, -3 + Math.sin(a) * 5);
			ctx.lineTo(Math.cos(a) * 8, -3 + Math.sin(a) * 8);
			ctx.stroke();
		}
		ctx.beginPath();
		ctx.arc(0, -3, 5, 0, Math.PI * 2);
		outline(ctx, '#3b3f44');
		ctx.fillStyle = Math.sin(t * 5) > 0.3 ? '#ff5a4d' : '#7a2a24';
		ctx.fillRect(-1, -9, 2, 2);
	} else if (kind === 'sub') {
		ctx.globalAlpha = 0.45;
		ctx.fillStyle = '#1d3a4a';
		ctx.beginPath();
		ctx.ellipse(0, 6, 14, 4, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(0, 2);
		ctx.lineTo(0, -9);
		ctx.lineTo(4, -9);
		ctx.stroke();
		ctx.fillStyle = '#d9534f';
		ctx.fillRect(2, -11, 4, 3);
	} else if (kind === 'raid') {
		const fly = Math.sin(t * 2.4) * 3;
		ctx.translate(0, -36 + fly);
		ctx.beginPath();
		ctx.moveTo(-10, 2);
		ctx.lineTo(0, -6);
		ctx.lineTo(10, 2);
		ctx.lineTo(3, 2);
		ctx.lineTo(0, 8);
		ctx.lineTo(-3, 2);
		ctx.closePath();
		outline(ctx, '#a34a3a');
		ctx.setLineDash([2, 3]);
		ctx.strokeStyle = 'rgba(17,17,17,0.45)';
		ctx.beginPath();
		ctx.moveTo(0, 10);
		ctx.lineTo(0, 34);
		ctx.stroke();
		ctx.setLineDash([]);
	} else if (kind === 'tanker') {
		ctx.beginPath();
		ctx.moveTo(-10, -3);
		ctx.lineTo(10, -3);
		ctx.lineTo(7, 4);
		ctx.lineTo(-8, 4);
		ctx.closePath();
		outline(ctx, '#2f5d8a');
		ctx.beginPath();
		ctx.rect(-6, -8, 7, 5);
		outline(ctx, '#f0c040');
		ctx.beginPath();
		ctx.arc(5, -5, 2.6, 0, Math.PI * 2);
		outline(ctx, '#e5484d');
	} else if (kind === 'repair') {
		ctx.beginPath();
		ctx.rect(-6, -8, 12, 11);
		outline(ctx, '#c79a56');
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(-1, -7, 2, 9);
		ctx.fillRect(-5, -3, 10, 2);
	} else if (kind === 'chaff') {
		ctx.beginPath();
		ctx.rect(-3.5, -9, 7, 12);
		outline(ctx, '#c9d3d8');
		ctx.fillStyle = '#7f8c93';
		ctx.fillRect(-3.5, -9, 7, 3);
		ctx.fillStyle = '#ffffff';
		const sparkle = (Math.sin(t * 6) + 1) / 2;
		ctx.globalAlpha = 0.4 + 0.6 * sparkle;
		ctx.fillRect(5, -10, 2, 2);
		ctx.fillRect(-7, -4, 2, 2);
		ctx.globalAlpha = 1;
	} else {
		const pulse = (t * 1.2) % 1;
		ctx.globalAlpha = 1 - pulse;
		ctx.strokeStyle = '#2f5d8a';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.ellipse(0, 3, 4 + pulse * 12, 1.5 + pulse * 4, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1;
		ctx.beginPath();
		ctx.arc(0, 0, 4.5, Math.PI, 0);
		ctx.closePath();
		outline(ctx, '#e8e1bc');
		ctx.strokeStyle = INK;
		ctx.beginPath();
		ctx.moveTo(0, -4);
		ctx.lineTo(0, -11);
		ctx.stroke();
		ctx.fillStyle = '#e5484d';
		ctx.fillRect(0, -12, 4, 3);
	}
	ctx.restore();
}

/** A question mark for a zone the fog hides */
export function drawUnknown(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	ctx.save();
	ctx.font = `800 ${Math.round(14 * scale)}px system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.lineWidth = 3;
	ctx.strokeStyle = 'rgba(17,17,17,0.7)';
	ctx.strokeText('?', x, y - 2);
	ctx.fillStyle = '#f4f1de';
	ctx.fillText('?', x, y - 2);
	ctx.restore();
}

/** The islands: the two main landmasses with islets, contours and a flag, at the end of the chart */
export function drawIslands(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	flagColor: string | null
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	const LAND = '#7f9a5e';
	const SHORE = '#5b7340';
	// A pale shoal ring around the group
	ctx.setLineDash([2, 3]);
	ctx.strokeStyle = 'rgba(244,241,222,0.8)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.ellipse(0, 2, 40, 20, -0.08, 0, Math.PI * 2);
	ctx.stroke();
	ctx.setLineDash([]);
	// West Falkland: the long one on the left
	ctx.beginPath();
	ctx.moveTo(-34, 2);
	ctx.lineTo(-29, -5);
	ctx.lineTo(-24, -6);
	ctx.lineTo(-21, -12);
	ctx.lineTo(-16, -9);
	ctx.lineTo(-13, -3);
	ctx.lineTo(-7, -1);
	ctx.lineTo(-9, 4);
	ctx.lineTo(-15, 6);
	ctx.lineTo(-22, 5);
	ctx.closePath();
	outline(ctx, LAND, 1.8);
	// East Falkland: taller, with a bay
	ctx.beginPath();
	ctx.moveTo(-3, 5);
	ctx.lineTo(0, -3);
	ctx.lineTo(5, -6);
	ctx.lineTo(7, -13);
	ctx.lineTo(13, -12);
	ctx.lineTo(14, -6);
	ctx.lineTo(21, -4);
	ctx.lineTo(26, 1);
	ctx.lineTo(21, 5);
	ctx.lineTo(13, 5);
	ctx.lineTo(8, 8);
	ctx.lineTo(1, 7);
	ctx.closePath();
	outline(ctx, LAND, 1.8);
	// Islets scattered around the two
	for (const [ix, iy, r] of [
		[-20, 9, 2.2],
		[12, 11, 1.7],
		[30, 3, 2.4],
		[-6, 9, 1.3]
	] as const) {
		ctx.beginPath();
		ctx.ellipse(ix, iy, r * 1.4, r, 0.3, 0, Math.PI * 2);
		outline(ctx, LAND, 1.2);
	}
	// Contour lines and peaks
	ctx.strokeStyle = SHORE;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-26, 0);
	ctx.quadraticCurveTo(-20, -6, -12, 0);
	ctx.moveTo(2, 1);
	ctx.quadraticCurveTo(10, -8, 20, 0);
	ctx.moveTo(4, 4);
	ctx.quadraticCurveTo(12, 1, 18, 3);
	ctx.stroke();
	ctx.fillStyle = SHORE;
	for (const [px, py] of [
		[-18, -4],
		[9, -5],
		[16, -1]
	] as const) {
		ctx.beginPath();
		ctx.moveTo(px - 3, py);
		ctx.lineTo(px, py - 5);
		ctx.lineTo(px + 3, py);
		ctx.closePath();
		ctx.fill();
	}
	// A little settlement on the east island
	ctx.fillStyle = '#f4f1de';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.rect(16, 4, 4, 3);
	ctx.fill();
	ctx.stroke();
	if (flagColor) {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(8, -8);
		ctx.lineTo(8, -26);
		ctx.stroke();
		ctx.fillStyle = flagColor;
		ctx.fillRect(8, -26, 12, 8);
		ctx.strokeRect(8, -26, 12, 8);
	}
	ctx.restore();
}

/** A faint chart graticule with a double neatline, drawn over the ocean */
export function drawGraticule(
	ctx: CanvasRenderingContext2D,
	w: number,
	h: number,
	step = 34,
	alpha = 0.08
) {
	ctx.save();
	ctx.strokeStyle = `rgba(17,17,17,${alpha})`;
	ctx.lineWidth = 1;
	ctx.beginPath();
	for (let x = step; x < w; x += step) {
		ctx.moveTo(x + 0.5, 0);
		ctx.lineTo(x + 0.5, h);
	}
	for (let y = step; y < h; y += step) {
		ctx.moveTo(0, y + 0.5);
		ctx.lineTo(w, y + 0.5);
	}
	ctx.stroke();
	ctx.strokeStyle = `rgba(17,17,17,${Math.min(0.4, alpha * 4)})`;
	ctx.lineWidth = 1.2;
	ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
	ctx.strokeRect(8.5, 8.5, w - 17, h - 17);
	ctx.restore();
}

/** A small compass rose with a red north needle */
export function drawCompass(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.beginPath();
	ctx.arc(0, 0, r, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(244,241,222,0.8)';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
	ctx.strokeStyle = 'rgba(17,17,17,0.3)';
	ctx.lineWidth = 0.9;
	ctx.stroke();
	ctx.strokeStyle = 'rgba(17,17,17,0.55)';
	ctx.lineWidth = 1;
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * Math.PI * 2;
		const inner = i % 2 === 0 ? r * 0.52 : r * 0.64;
		ctx.beginPath();
		ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
		ctx.lineTo(Math.cos(angle) * r * 0.8, Math.sin(angle) * r * 0.8);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(0, -r * 0.6);
	ctx.lineTo(r * 0.16, 0);
	ctx.lineTo(0, r * 0.6);
	ctx.lineTo(-r * 0.16, 0);
	ctx.closePath();
	ctx.fillStyle = '#a34a3a';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.9;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
	ctx.fillStyle = '#f4f1de';
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}

/** A weather front: a wavy line carrying triangles (cold) or half circles (warm) */
export function drawFront(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	length: number,
	kind: 'cold' | 'warm',
	color: string,
	phase = 0
) {
	const wave = (px: number) => y + Math.sin((px + phase) / 24) * 3.2;
	ctx.save();
	ctx.beginPath();
	for (let i = 0; i <= length; i += 4) {
		const py = wave(i);
		if (i === 0) ctx.moveTo(x + i, py);
		else ctx.lineTo(x + i, py);
	}
	ctx.strokeStyle = color;
	ctx.lineWidth = 2;
	ctx.stroke();
	for (let i = 12; i < length; i += 26) {
		const py = wave(i);
		const slope = (wave(i + 3) - wave(i - 3)) / 6;
		ctx.save();
		ctx.translate(x + i, py);
		ctx.rotate(Math.atan(slope));
		ctx.beginPath();
		if (kind === 'cold') {
			ctx.moveTo(-5, 0);
			ctx.lineTo(0, -7);
			ctx.lineTo(5, 0);
		} else {
			ctx.arc(0, 0, 5, Math.PI, 0);
		}
		ctx.closePath();
		ctx.fillStyle = color;
		ctx.fill();
		ctx.restore();
	}
	ctx.restore();
}

/** A wind arrow with a curved shaft, an arrowhead and drifting stream dashes */
export function drawWindArrow(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	angle: number,
	strength: number,
	color: string,
	t: number
) {
	const length = 18 + strength * 16;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-length / 2, 0);
	ctx.quadraticCurveTo(0, -4 - strength * 3, length / 2, 0);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(length / 2, 0);
	ctx.lineTo(length / 2 - 5, -4);
	ctx.moveTo(length / 2, 0);
	ctx.lineTo(length / 2 - 5, 4);
	ctx.stroke();
	const shift = (t * 18) % 14;
	for (let i = 0; i < 2; i++) {
		const px = -length / 2 - 5 - i * 7 - shift;
		ctx.beginPath();
		ctx.moveTo(px, 2);
		ctx.lineTo(px + 4, 2);
		ctx.stroke();
	}
	ctx.restore();
}

/** A task-force token seen from above: a ringed ship silhouette with a pennant */
export function drawToken(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	angle: number,
	scale: number,
	color: string,
	flash: number
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	// Shadow on the chart
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	ctx.beginPath();
	ctx.ellipse(0, 5, 11, 3.5, 0, 0, Math.PI * 2);
	ctx.fill();
	// Token ring
	ctx.beginPath();
	ctx.arc(0, 0, 10, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(244,241,222,0.92)';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.8;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, 8, 0, Math.PI * 2);
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.4;
	ctx.stroke();
	// The ship inside, turned along the route
	ctx.save();
	ctx.rotate(angle);
	ctx.beginPath();
	ctx.moveTo(-7, 0);
	ctx.quadraticCurveTo(-4, -3.2, 2, -2.6);
	ctx.quadraticCurveTo(8, -1.4, 10, 0);
	ctx.quadraticCurveTo(8, 1.4, 2, 2.6);
	ctx.quadraticCurveTo(-4, 3.2, -7, 0);
	ctx.closePath();
	ctx.fillStyle = color;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.1;
	ctx.stroke();
	ctx.beginPath();
	ctx.rect(-2.5, -2, 4.5, 4);
	ctx.fillStyle = '#e8e1bc';
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(4, 0);
	ctx.lineTo(7.5, 0);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.restore();
	// The pennant stays upright, whatever the course
	ctx.beginPath();
	ctx.moveTo(-5, -9);
	ctx.lineTo(-5, -18);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.fillStyle = color;
	ctx.fillRect(-5, -18, 7, 4);
	ctx.strokeRect(-5, -18, 7, 4);
	if (flash > 0) {
		ctx.globalAlpha = Math.min(1, flash);
		ctx.fillStyle = '#ff5a4d';
		ctx.beginPath();
		ctx.arc(0, 0, 10, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}

/** The home port: a quay, a lighthouse and an anchor at the start of the route */
export function drawPort(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	// Quay
	ctx.beginPath();
	ctx.moveTo(-14, 6);
	ctx.lineTo(-2, 6);
	ctx.lineTo(-2, 12);
	ctx.lineTo(-14, 12);
	ctx.closePath();
	outline(ctx, '#c79a56', 1.4);
	// Warehouse
	ctx.beginPath();
	ctx.rect(-12, -1, 7, 7);
	outline(ctx, '#e8e1bc', 1.2);
	ctx.beginPath();
	ctx.moveTo(-13, -1);
	ctx.lineTo(-8.5, -4);
	ctx.lineTo(-4, -1);
	ctx.closePath();
	outline(ctx, '#a34a3a', 1.2);
	// Lighthouse
	ctx.beginPath();
	ctx.rect(-1, -8, 4, 14);
	outline(ctx, '#f4f1de', 1.2);
	ctx.fillStyle = '#e5484d';
	ctx.fillRect(-1, -8, 4, 3);
	ctx.strokeRect(-1, -8, 4, 3);
	// Beam
	ctx.strokeStyle = 'rgba(255,233,163,0.8)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(3, -6);
	ctx.lineTo(12, -10);
	ctx.moveTo(3, -5);
	ctx.lineTo(13, -4);
	ctx.stroke();
	// Anchor
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.3;
	ctx.beginPath();
	ctx.moveTo(-20, -2);
	ctx.lineTo(-20, 4);
	ctx.moveTo(-23, 1);
	ctx.lineTo(-17, 1);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(-20, 5, 4, 0.2, Math.PI - 0.2);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(-20, -3, 1.4, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
}
