/*
 * Desert canal scenery for Suez Stuck: the blue-green water with its ripples and glints, the sandy
 * banks with dunes, palms, scrub and pebbles, the wet shoreline that widens with the tide, and the
 * warm dust hanging in the air. Everything is original cartoon art in world units; the caller sets
 * the transform that maps them to pixels. All motion stops under reduced motion.
 */
import { cachedGradient } from '../gradients';
import { isSolidTile, type Canal } from './canal';
import { COLS, ROWS, TILE, WORLD_HEIGHT, WORLD_WIDTH } from './config';

export const INK = '#111111';

export const SAND = '#e7d6a4';
const SAND_WET = '#c9a96b';
const FOAM = '#eafaf5';
const PALM_GREEN = '#4f8f4b';
const PALM_DARK = '#356539';

/** A small deterministic scatter so the banks look lumpy without any randomness at draw time */
function hash(col: number, row: number): number {
	let h = (col * 374761393 + row * 668265263) | 0;
	h = (h ^ (h >>> 13)) * 1274126177;
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function wash(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
	ctx.fillStyle = colour;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.fill();
}

/** Open-water span of a canal row, in tile columns; hi < lo when the row is all bank */
function span(canal: Canal, row: number): { lo: number; hi: number } {
	let lo = canal.cols;
	let hi = -1;
	for (let col = 0; col < canal.cols; col++) {
		if (!isSolidTile(canal, col, row)) {
			lo = Math.min(lo, col);
			hi = Math.max(hi, col);
		}
	}
	return { lo, hi };
}

function drawWater(ctx: CanvasRenderingContext2D, canal: Canal, timeMs: number, still: boolean) {
	const water = cachedGradient(ctx, `suez:water:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
		g.addColorStop(0, '#7ccdd2');
		g.addColorStop(0.45, '#53b0c5');
		g.addColorStop(1, '#3b8aa4');
		return g;
	});
	ctx.fillStyle = water;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

	// A deeper, cooler band down the middle of the channel
	const deep = cachedGradient(ctx, `suez:deep:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createLinearGradient(0, 0, WORLD_WIDTH, 0);
		g.addColorStop(0, 'rgba(18,78,98,0.12)');
		g.addColorStop(0.5, 'rgba(18,78,98,0)');
		g.addColorStop(1, 'rgba(18,78,98,0.12)');
		return g;
	});
	ctx.fillStyle = deep;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

	// Long slow current lines, one every few rows
	ctx.lineCap = 'round';
	for (let row = 1; row < ROWS; row += 4) {
		const { lo, hi } = span(canal, row);
		if (hi < lo) continue;
		const wobble = still ? 0 : Math.sin(timeMs / 1600 + row * 0.7) * 5;
		ctx.strokeStyle = 'rgba(234,250,245,0.09)';
		ctx.lineWidth = 7;
		ctx.beginPath();
		ctx.moveTo(lo * TILE + 6, row * TILE + 10);
		ctx.quadraticCurveTo(
			((lo + hi + 1) / 2) * TILE,
			row * TILE + 4 + wobble,
			(hi + 1) * TILE - 6,
			row * TILE + 10
		);
		ctx.stroke();
	}

	for (let row = 0; row < ROWS; row++) {
		for (let col = 0; col < COLS; col++) {
			if (isSolidTile(canal, col, row)) continue;
			const x = col * TILE;
			const y = row * TILE;
			const h = hash(col, row);
			if (h > 0.55) {
				// A short ripple that drifts sideways, or sits still for reduced motion
				const drift = still ? 0 : Math.sin(timeMs / 850 + col * 0.9 + row * 1.4) * 2.2;
				const lean = hash(row, col) > 0.5 ? 1 : -1;
				ctx.strokeStyle = 'rgba(234,250,245,0.36)';
				ctx.lineWidth = 1.2;
				ctx.lineCap = 'round';
				ctx.beginPath();
				ctx.moveTo(x + 5 + drift * lean, y + 9);
				ctx.quadraticCurveTo(x + 10 + drift, y + 5.5, x + 15 + drift * lean, y + 9);
				ctx.stroke();
			}
			if (h > 0.82) {
				// Sun glitter: a tiny white dash that twinkles
				ctx.globalAlpha = still ? 0.5 : 0.3 + 0.3 * Math.sin(timeMs / 600 + col + row);
				ctx.fillStyle = '#ffffff';
				ctx.fillRect(x + 7, y + 13, 5, 1.2);
				ctx.globalAlpha = 1;
			}
		}
	}
}

function drawBanks(ctx: CanvasRenderingContext2D, canal: Canal) {
	// One path for the whole bank, so neighbouring tiles never show a seam
	ctx.beginPath();
	for (let row = 0; row < ROWS; row++) {
		for (let col = 0; col < COLS; col++) {
			if (isSolidTile(canal, col, row)) ctx.rect(col * TILE, row * TILE, TILE, TILE);
		}
	}
	ctx.fillStyle = SAND;
	ctx.fill();

	for (let row = 0; row < ROWS; row++) {
		for (let col = 0; col < COLS; col++) {
			if (!isSolidTile(canal, col, row)) continue;
			const x = col * TILE;
			const y = row * TILE;
			const h = hash(col, row);
			// Soft light and shadow patches
			if (h > 0.55) {
				ctx.fillStyle = 'rgba(255,248,220,0.10)';
				ctx.beginPath();
				ctx.ellipse(x + h * TILE, y + hash(row, col) * TILE, 8, 5, h * 3, 0, Math.PI * 2);
				ctx.fill();
			} else if (h < 0.2) {
				ctx.fillStyle = 'rgba(120,86,36,0.07)';
				ctx.beginPath();
				ctx.ellipse(x + 4 + h * TILE, y + 8, 7, 4, 0, 0, Math.PI * 2);
				ctx.fill();
			}
			// Grain
			if (h > 0.35) {
				ctx.fillStyle = 'rgba(120,86,36,0.22)';
				ctx.beginPath();
				ctx.arc(
					x + 3 + hash(col + 9, row) * 14,
					y + 3 + hash(col, row + 9) * 14,
					0.8,
					0,
					Math.PI * 2
				);
				ctx.fill();
			}
			// A dune ridge: a bright crest with a shadow just under it
			if (h > 0.62) {
				const cx = x + 6 + hash(row + 4, col) * 8;
				const cy = y + 7 + hash(col + 3, row + 8) * 8;
				const width = 9 + h * 9;
				ctx.lineCap = 'round';
				ctx.strokeStyle = 'rgba(255,250,225,0.38)';
				ctx.lineWidth = 2.2;
				ctx.beginPath();
				ctx.moveTo(cx - width / 2, cy);
				ctx.quadraticCurveTo(cx, cy - 4 - h * 2, cx + width / 2, cy);
				ctx.stroke();
				ctx.strokeStyle = 'rgba(125,92,42,0.20)';
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.moveTo(cx - width / 2, cy + 2);
				ctx.quadraticCurveTo(cx, cy - 2 - h * 2, cx + width / 2, cy + 2);
				ctx.stroke();
			}
		}
	}
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
	ctx.save();
	ctx.translate(x, y);
	// Its shadow on the sand, sun from the top left
	ctx.fillStyle = 'rgba(17,17,17,0.14)';
	ctx.beginPath();
	ctx.ellipse(2.5, 3, 8, 3.5, -0.6, 0, Math.PI * 2);
	ctx.fill();
	const fronds = 6;
	for (let i = 0; i < fronds; i++) {
		const angle = (i / fronds) * Math.PI * 2 + seed * 2;
		const length = 6.5 + ((i * 7 + seed * 13) % 4);
		const tipX = Math.cos(angle) * length;
		const tipY = Math.sin(angle) * length;
		const bend = Math.sin(angle + 1.2) * 3;
		ctx.strokeStyle = i % 2 === 0 ? PALM_GREEN : PALM_DARK;
		ctx.lineWidth = 2.6;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.quadraticCurveTo(tipX * 0.55 - bend, tipY * 0.55 + bend, tipX, tipY);
		ctx.stroke();
		ctx.strokeStyle = 'rgba(190,225,150,0.5)';
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.moveTo(tipX * 0.4, tipY * 0.4);
		ctx.lineTo(tipX, tipY);
		ctx.stroke();
	}
	ctx.fillStyle = PALM_DARK;
	ctx.beginPath();
	ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#8a6a33';
	ctx.beginPath();
	ctx.arc(1.6, 1.2, 1, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(-1.3, 1.6, 0.9, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawGrass(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
	ctx.strokeStyle = '#7c8c5c';
	ctx.lineWidth = 1.2;
	ctx.lineCap = 'round';
	for (let i = 0; i < 3; i++) {
		const lean = ((seed * 10 + i * 2.3) % 3) - 1.5;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.quadraticCurveTo(x + lean * 2, y - 3, x + lean * 3, y - 5 - (i % 2));
		ctx.stroke();
	}
}

function drawPlants(ctx: CanvasRenderingContext2D, canal: Canal) {
	for (let row = 0; row < ROWS; row++) {
		for (let col = 0; col < COLS; col++) {
			if (!isSolidTile(canal, col, row)) continue;
			const x = col * TILE;
			const y = row * TILE;
			const h = hash(col * 3 + 1, row * 5 + 2);
			const interior =
				isSolidTile(canal, col - 1, row) &&
				isSolidTile(canal, col + 1, row) &&
				isSolidTile(canal, col, row - 1) &&
				isSolidTile(canal, col, row + 1);
			if (interior && h > 0.93) {
				drawPalm(ctx, x + 4 + h * 12, y + 5 + hash(row, col) * 10, h);
			} else if (h > 0.5 && h < 0.62) {
				drawGrass(ctx, x + 4 + h * 12, y + 8 + hash(row + 2, col) * 8, h);
			} else if (h < 0.035) {
				// A pebble
				ctx.fillStyle = 'rgba(17,17,17,0.16)';
				ctx.beginPath();
				ctx.ellipse(x + 11, y + 13, 3.2, 1.6, 0.4, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#a99a7d';
				ctx.strokeStyle = 'rgba(17,17,17,0.4)';
				ctx.lineWidth = 0.8;
				ctx.beginPath();
				ctx.ellipse(x + 10, y + 11.5, 2.6, 1.8, 0.4, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			}
		}
	}
}

function drawShore(
	ctx: CanvasRenderingContext2D,
	canal: Canal,
	timeMs: number,
	still: boolean,
	tide: number
) {
	const wet = 4 + tide * 5;
	const dash = still ? 0 : -((timeMs / 80) % 9);
	ctx.lineCap = 'round';

	const edge = (x1: number, y1: number, x2: number, y2: number, nx: number, ny: number) => {
		// Shallow, lighter water just off the bank
		ctx.strokeStyle = 'rgba(143,217,221,0.45)';
		ctx.lineWidth = 7;
		ctx.beginPath();
		ctx.moveTo(x1 + nx * 5, y1 + ny * 5);
		ctx.lineTo(x2 + nx * 5, y2 + ny * 5);
		ctx.stroke();
		// The bank's warm reflection, broken up by the water
		for (const [offset, alpha, width] of [
			[9, 0.16, 3],
			[14, 0.09, 2]
		] as const) {
			ctx.strokeStyle = `rgba(222,196,132,${alpha})`;
			ctx.lineWidth = width;
			ctx.setLineDash([6, 7]);
			ctx.lineDashOffset = -dash * 0.6;
			ctx.beginPath();
			ctx.moveTo(x1 + nx * offset, y1 + ny * offset);
			ctx.lineTo(x2 + nx * offset, y2 + ny * offset);
			ctx.stroke();
		}
		ctx.setLineDash([]);
		ctx.lineDashOffset = 0;
		// The wet sand band, wider at high tide
		ctx.globalAlpha = 0.75;
		ctx.strokeStyle = SAND_WET;
		ctx.lineWidth = wet;
		ctx.beginPath();
		ctx.moveTo(x1 - (nx * wet) / 2, y1 - (ny * wet) / 2);
		ctx.lineTo(x2 - (nx * wet) / 2, y2 - (ny * wet) / 2);
		ctx.stroke();
		// An older tide line further up the bank
		ctx.globalAlpha = 0.28;
		ctx.strokeStyle = '#a07a3f';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x1 - nx * (wet + 5), y1 - ny * (wet + 5));
		ctx.lineTo(x2 - nx * (wet + 5), y2 - ny * (wet + 5));
		ctx.stroke();
		ctx.globalAlpha = 1;
		// Foam, drifting along the edge unless reduced motion
		ctx.globalAlpha = 0.55 + tide * 0.3;
		ctx.strokeStyle = FOAM;
		ctx.lineWidth = 1.7;
		ctx.setLineDash([4, 5]);
		ctx.lineDashOffset = dash;
		ctx.beginPath();
		ctx.moveTo(x1 + nx * 2, y1 + ny * 2);
		ctx.lineTo(x2 + nx * 2, y2 + ny * 2);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.lineDashOffset = 0;
		ctx.globalAlpha = 1;
	};

	for (let row = 0; row < ROWS; row++) {
		for (let col = 0; col < COLS; col++) {
			if (!isSolidTile(canal, col, row)) continue;
			const x = col * TILE;
			const y = row * TILE;
			if (!isSolidTile(canal, col - 1, row)) edge(x, y, x, y + TILE, -1, 0);
			if (!isSolidTile(canal, col + 1, row)) edge(x + TILE, y, x + TILE, y + TILE, 1, 0);
			if (!isSolidTile(canal, col, row - 1)) edge(x, y, x + TILE, y, 0, -1);
			if (!isSolidTile(canal, col, row + 1)) edge(x, y + TILE, x + TILE, y + TILE, 0, 1);
		}
	}
}

/** The whole ground of the field: water first, then the banks, their plants and the shoreline */
export function drawScenery(
	ctx: CanvasRenderingContext2D,
	canal: Canal,
	timeMs: number,
	still: boolean,
	tide: number
) {
	ctx.save();
	drawWater(ctx, canal, timeMs, still);
	drawBanks(ctx, canal);
	drawShore(ctx, canal, timeMs, still, tide);
	drawPlants(ctx, canal);
	ctx.restore();
}

/** Warm sunlight from the top left, a cool vignette and slow dust motes in the air */
export function drawAtmosphere(ctx: CanvasRenderingContext2D, timeMs: number, still: boolean) {
	ctx.save();
	const sun = cachedGradient(ctx, `suez:sun:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createRadialGradient(
			WORLD_WIDTH * 0.15,
			-20,
			10,
			WORLD_WIDTH * 0.15,
			-20,
			WORLD_HEIGHT * 0.9
		);
		g.addColorStop(0, 'rgba(255,225,150,0.22)');
		g.addColorStop(0.45, 'rgba(255,215,140,0.07)');
		g.addColorStop(1, 'rgba(255,200,120,0)');
		return g;
	});
	ctx.fillStyle = sun;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

	const vignette = cachedGradient(ctx, `suez:vignette:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createRadialGradient(
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.45,
			WORLD_HEIGHT * 0.3,
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.45,
			WORLD_HEIGHT * 0.78
		);
		g.addColorStop(0, 'rgba(10,40,50,0)');
		g.addColorStop(1, 'rgba(10,30,40,0.18)');
		return g;
	});
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

	for (let i = 0; i < 18; i++) {
		const seed = i * 137.5;
		const speed = 0.004 + (i % 4) * 0.002;
		const x =
			((((seed * 3 + (still ? 0 : timeMs * speed)) % (WORLD_WIDTH + 30)) + WORLD_WIDTH + 30) %
				(WORLD_WIDTH + 30)) -
			15;
		const drift = still ? 0 : Math.sin(seed + timeMs / 3000) * 14;
		const y = (((seed * 7 + drift) % WORLD_HEIGHT) + WORLD_HEIGHT) % WORLD_HEIGHT;
		wash(ctx, x, y, 0.7 + (i % 3) * 0.6, `rgba(255,238,190,${0.1 + (i % 4) * 0.025})`);
	}
	ctx.restore();
}
