/*
 * Canvas art for Maginot Breakout: the dusk countryside behind the line, the concrete wall with
 * its casemates and pillboxes, the fortified rampart the player slides, the counterattack shell
 * with its tracer, and the debris of a broken brick. Purely visual - nothing here reads or writes
 * the game state, so the rules, the timer and the physics stay in state.ts.
 */
import {
	FIELD_HEIGHT,
	FIELD_WIDTH,
	PADDLE_HEIGHT,
	PADDLE_WIDTH,
	PADDLE_Y,
	type Brick
} from './state.js';

type Ctx = CanvasRenderingContext2D;

const INK = '#111111';
const PAPER = '#ffffff';
const MUSTARD = '#ddb93c';
const TIE_RED = '#e5484d';
const FLAG_BLUE = '#4fa8d8';
const TRACER = '#f5c83a';

/** The horizon line the countryside sits on */
const HORIZON = 74;

/** Concrete shades of the wall, one per row, weathered but all the same bunker */
const CONCRETE = ['#b7b09d', '#a49d8b', '#8f8b7d', '#c1b9a4', '#98937f', '#ada48e'];

function rounded(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number) {
	const r = Math.min(radius, width / 2, height / 2);
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + width, y, x + width, y + height, r);
	ctx.arcTo(x + width, y + height, x, y + height, r);
	ctx.arcTo(x, y + height, x, y, r);
	ctx.arcTo(x, y, x + width, y, r);
	ctx.closePath();
}

/** One stable value in [0, 1) per number, for weathering, cracks and rivets */
function hash(value: number): number {
	let h = Math.imul((value + 1) ^ 0x9e3779b1, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

function quadPoint(
	ax: number,
	ay: number,
	cx: number,
	cy: number,
	bx: number,
	by: number,
	t: number
) {
	const u = 1 - t;
	return {
		x: u * u * ax + 2 * u * t * cx + t * t * bx,
		y: u * u * ay + 2 * u * t * cy + t * t * by
	};
}

/* ---------------------------------------------------------------------------------------------
 * The backdrop: a French countryside at dusk, drawn once per canvas size and then blitted.
 * ------------------------------------------------------------------------------------------- */

const STARS = Array.from({ length: 20 }, (_, index) => ({
	x: hash(index * 3 + 1) * FIELD_WIDTH,
	y: 2 + hash(index * 7 + 2) * 9.5,
	size: 0.14 + hash(index * 11 + 3) * 0.2,
	phase: hash(index * 13 + 4) * Math.PI * 2,
	warm: index % 6 === 0
}));

function drawSky(ctx: Ctx) {
	const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 4);
	sky.addColorStop(0, '#1c2938');
	sky.addColorStop(0.45, '#3c505c');
	sky.addColorStop(0.75, '#7b8576');
	sky.addColorStop(1, '#d7c69c');
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, FIELD_WIDTH, HORIZON + 4);

	// The last warm light of the day, low over the fields
	const afterglow = ctx.createRadialGradient(32, HORIZON, 1, 32, HORIZON, 46);
	afterglow.addColorStop(0, 'rgba(245,200,58,0.32)');
	afterglow.addColorStop(0.5, 'rgba(232,225,188,0.13)');
	afterglow.addColorStop(1, 'rgba(232,225,188,0)');
	ctx.fillStyle = afterglow;
	ctx.fillRect(0, 20, FIELD_WIDTH, HORIZON - 16);

	// The moon, with its halo and a few seas, low enough to stay clear of the wall
	const halo = ctx.createRadialGradient(19, 60, 2, 19, 60, 11);
	halo.addColorStop(0, 'rgba(243,236,200,0.3)');
	halo.addColorStop(1, 'rgba(243,236,200,0)');
	ctx.fillStyle = halo;
	ctx.beginPath();
	ctx.arc(19, 60, 11, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#f3ecc8';
	ctx.beginPath();
	ctx.arc(19, 60, 4, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(17,17,17,0.09)';
	ctx.beginPath();
	ctx.arc(17.9, 58.9, 1, 0, Math.PI * 2);
	ctx.arc(20.3, 61.1, 0.75, 0, Math.PI * 2);
	ctx.arc(19.5, 59.3, 0.5, 0, Math.PI * 2);
	ctx.fill();
}

function drawVillage(ctx: Ctx) {
	const base = HORIZON - 1;
	const houses = [
		{ x: 58, w: 4.2, h: 2.8 },
		{ x: 63.4, w: 5.2, h: 3.4 },
		{ x: 69.8, w: 3.6, h: 2.4 },
		{ x: 84, w: 4.4, h: 3 },
		{ x: 89.4, w: 3.2, h: 2.2 }
	];
	ctx.fillStyle = '#4c5654';
	for (const house of houses) {
		ctx.fillRect(house.x, base - house.h, house.w, house.h);
		ctx.beginPath();
		ctx.moveTo(house.x - 0.5, base - house.h);
		ctx.lineTo(house.x + house.w / 2, base - house.h - 1.6);
		ctx.lineTo(house.x + house.w + 0.5, base - house.h);
		ctx.closePath();
		ctx.fill();
		// A window still lit, some of them
		if (hash(house.x) > 0.35) {
			ctx.fillStyle = 'rgba(245,200,58,0.75)';
			ctx.fillRect(house.x + house.w * 0.3, base - house.h * 0.65, 0.7, 0.55);
			ctx.fillStyle = '#4c5654';
		}
	}

	// The church and its spire, the tallest thing for miles
	ctx.fillStyle = '#4c5654';
	ctx.fillRect(74.4, base - 4.6, 2.6, 4.6);
	ctx.beginPath();
	ctx.moveTo(74, base - 4.6);
	ctx.lineTo(75.7, base - 8.4);
	ctx.lineTo(77.4, base - 4.6);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = 'rgba(245,200,58,0.7)';
	ctx.fillRect(75.1, base - 3.4, 0.9, 1);
}

function drawHills(ctx: Ctx) {
	// The far ridge with the village on it
	ctx.fillStyle = '#5d6a62';
	ctx.beginPath();
	ctx.moveTo(0, HORIZON + 2);
	ctx.quadraticCurveTo(12, HORIZON - 4, 26, HORIZON - 1);
	ctx.quadraticCurveTo(40, HORIZON + 3, 54, HORIZON - 2);
	ctx.quadraticCurveTo(68, HORIZON - 6, 82, HORIZON - 2);
	ctx.quadraticCurveTo(92, HORIZON, 100, HORIZON - 3);
	ctx.lineTo(100, HORIZON + 12);
	ctx.lineTo(0, HORIZON + 12);
	ctx.closePath();
	ctx.fill();

	drawVillage(ctx);

	// The nearer, softer ridge
	ctx.fillStyle = '#6d7859';
	ctx.beginPath();
	ctx.moveTo(0, HORIZON + 6);
	ctx.quadraticCurveTo(18, HORIZON + 1, 34, HORIZON + 5);
	ctx.quadraticCurveTo(50, HORIZON + 9, 66, HORIZON + 4);
	ctx.quadraticCurveTo(82, HORIZON - 1, 100, HORIZON + 5);
	ctx.lineTo(100, HORIZON + 18);
	ctx.lineTo(0, HORIZON + 18);
	ctx.closePath();
	ctx.fill();
}

function drawFields(ctx: Ctx) {
	const fields = ctx.createLinearGradient(0, HORIZON + 8, 0, FIELD_HEIGHT);
	fields.addColorStop(0, '#81885f');
	fields.addColorStop(0.45, '#6b7450');
	fields.addColorStop(1, '#414b39');
	ctx.fillStyle = fields;
	ctx.fillRect(0, HORIZON + 8, FIELD_WIDTH, FIELD_HEIGHT - HORIZON - 8);

	// Furrows opening towards the viewer
	ctx.strokeStyle = 'rgba(17,17,17,0.09)';
	ctx.lineWidth = 0.35;
	for (let line = 0; line < 7; line++) {
		const y = HORIZON + 12 + line * 4.4;
		ctx.beginPath();
		ctx.moveTo(-2, y);
		ctx.quadraticCurveTo(50, y + 4, 102, y + 1);
		ctx.stroke();
	}

	// The road from the village down to the line
	ctx.beginPath();
	ctx.moveTo(51, HORIZON + 6);
	ctx.bezierCurveTo(48, 92, 38, 106, 25, FIELD_HEIGHT);
	ctx.lineTo(47, FIELD_HEIGHT);
	ctx.bezierCurveTo(54, 106, 55, 92, 54, HORIZON + 6);
	ctx.closePath();
	ctx.fillStyle = 'rgba(185,169,133,0.55)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(17,17,17,0.12)';
	ctx.lineWidth = 0.3;
	ctx.stroke();
	// Wheel ruts
	ctx.strokeStyle = 'rgba(17,17,17,0.12)';
	ctx.beginPath();
	ctx.moveTo(51.4, HORIZON + 8);
	ctx.bezierCurveTo(49, 94, 40, 106, 29, FIELD_HEIGHT);
	ctx.moveTo(53.4, HORIZON + 8);
	ctx.bezierCurveTo(53, 94, 47, 106, 39, FIELD_HEIGHT);
	ctx.stroke();
}

function drawPoplar(ctx: Ctx, x: number, base: number, height: number, width: number) {
	ctx.fillStyle = '#3c4731';
	ctx.fillRect(x - 0.16, base - height * 0.28, 0.32, height * 0.28);
	ctx.beginPath();
	ctx.ellipse(x, base - height * 0.58, width, height * 0.48, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(124,140,92,0.4)';
	ctx.beginPath();
	ctx.ellipse(
		x - width * 0.24,
		base - height * 0.66,
		width * 0.45,
		height * 0.28,
		-0.18,
		0,
		Math.PI * 2
	);
	ctx.fill();
}

function drawHedgerow(ctx: Ctx, x: number, y: number, width: number, height: number) {
	ctx.fillStyle = '#4b5738';
	ctx.beginPath();
	ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
	ctx.ellipse(x + width * 0.8, y + height * 0.3, width * 0.7, height * 0.8, 0, 0, Math.PI * 2);
	ctx.fill();
}

function drawFarmhouse(ctx: Ctx) {
	const x = 8;
	const y = 91;
	// The body
	ctx.fillStyle = '#a79d85';
	ctx.fillRect(x, y, 9.5, 5);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.3;
	ctx.strokeRect(x, y, 9.5, 5);
	// The roof
	ctx.fillStyle = '#6e4a3a';
	ctx.beginPath();
	ctx.moveTo(x - 0.9, y);
	ctx.lineTo(x + 3.4, y - 3.6);
	ctx.lineTo(x + 9.6, y - 1.2);
	ctx.lineTo(x + 10.4, y);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	// The chimney and its smoke
	ctx.fillStyle = '#7d5a48';
	ctx.fillRect(x + 6.8, y - 4.6, 1.3, 3);
	ctx.strokeRect(x + 6.8, y - 4.6, 1.3, 3);
	ctx.fillStyle = 'rgba(232,225,188,0.22)';
	for (let puff = 0; puff < 3; puff++) {
		ctx.beginPath();
		ctx.arc(x + 7.5 + puff * 0.9, y - 6 - puff * 1.4, 0.8 + puff * 0.35, 0, Math.PI * 2);
		ctx.fill();
	}
	// Warm windows and a door
	ctx.fillStyle = 'rgba(245,200,58,0.8)';
	ctx.fillRect(x + 1.2, y + 1.4, 1.6, 1.5);
	ctx.fillRect(x + 4.4, y + 1.4, 1.6, 1.5);
	ctx.fillStyle = '#4b382c';
	ctx.fillRect(x + 7.4, y + 2.2, 1.4, 2.8);
	// The fence around the yard
	ctx.strokeStyle = 'rgba(17,17,17,0.3)';
	ctx.lineWidth = 0.22;
	for (let post = 0; post < 6; post++) {
		const px = x + 12 + post * 1.8;
		ctx.beginPath();
		ctx.moveTo(px, y + 3);
		ctx.lineTo(px, y + 5.4);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(x + 12, y + 4);
	ctx.lineTo(x + 21, y + 4);
	ctx.moveTo(x + 12, y + 5);
	ctx.lineTo(x + 21, y + 5);
	ctx.stroke();
}

function drawDistantFence(ctx: Ctx) {
	ctx.strokeStyle = 'rgba(17,17,17,0.22)';
	ctx.lineWidth = 0.2;
	for (let post = 0; post < 12; post++) {
		const x = 30 + post * 6;
		ctx.beginPath();
		ctx.moveTo(x, 96);
		ctx.lineTo(x, 93.4);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(30, 94.2);
	ctx.quadraticCurveTo(60, 95.2, 96, 94);
	ctx.moveTo(30, 95.2);
	ctx.quadraticCurveTo(60, 96.2, 96, 95);
	ctx.stroke();
}

/** Barbed wire in the foreground: leaning posts, sagging strands and their barbs */
function drawBarbedWire(ctx: Ctx) {
	const posts = [5, 18, 82, 95];
	ctx.strokeStyle = 'rgba(17,17,17,0.65)';
	ctx.lineWidth = 0.3;
	for (const x of posts) {
		ctx.beginPath();
		ctx.moveTo(x, 120);
		ctx.lineTo(x + 0.3, 114.8);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - 1, 118.4);
		ctx.lineTo(x + 1.3, 117.4);
		ctx.stroke();
	}

	ctx.lineWidth = 0.16;
	const spans: readonly (readonly [number, number])[] = [
		[5, 18],
		[82, 95]
	];
	for (const [ax, bx] of spans) {
		for (let strand = 0; strand < 3; strand++) {
			const ay = 115.6 + strand * 1.2;
			const by = 115.2 + strand * 1.2;
			const cy = (ay + by) / 2 + 1.2;
			ctx.beginPath();
			ctx.moveTo(ax, ay);
			ctx.quadraticCurveTo((ax + bx) / 2, cy, bx, by);
			ctx.stroke();
			for (let t = 0.12; t < 0.95; t += 0.13) {
				const point = quadPoint(ax, ay, (ax + bx) / 2, cy, bx, by, t);
				ctx.beginPath();
				ctx.moveTo(point.x - 0.35, point.y - 0.35);
				ctx.lineTo(point.x + 0.35, point.y + 0.35);
				ctx.moveTo(point.x + 0.35, point.y - 0.35);
				ctx.lineTo(point.x - 0.35, point.y + 0.35);
				ctx.stroke();
			}
		}
	}
}

/** Sandbag nests in the bottom corners, the line's forward cover */
function drawSandbags(ctx: Ctx) {
	const clusters = [
		[
			{ x: 0.2, y: 114.6, count: 4 },
			{ x: 1.3, y: 116.2, count: 3 },
			{ x: 0.5, y: 117.8, count: 2 }
		],
		[
			{ x: 87.4, y: 114.6, count: 4 },
			{ x: 88.5, y: 116.2, count: 3 },
			{ x: 89.7, y: 117.8, count: 2 }
		]
	];
	ctx.lineWidth = 0.2;
	ctx.strokeStyle = INK;
	for (const cluster of clusters) {
		for (const row of cluster) {
			for (let bag = 0; bag < row.count; bag++) {
				const x = row.x + bag * 3.1;
				const y = row.y;
				ctx.fillStyle = bag % 2 === 0 ? '#8d8a63' : '#7c7a56';
				rounded(ctx, x, y, 3.1, 1.7, 0.8);
				ctx.fill();
				ctx.stroke();
				ctx.fillStyle = 'rgba(255,255,255,0.16)';
				rounded(ctx, x + 0.35, y + 0.25, 2.2, 0.45, 0.22);
				ctx.fill();
			}
		}
	}
}

export function drawBackdrop(ctx: Ctx) {
	drawSky(ctx);
	drawHills(ctx);
	drawFields(ctx);

	// Poplars along the road, tallest nearest the viewer
	drawPoplar(ctx, 46, 88, 9, 1.3);
	drawPoplar(ctx, 57.5, 86, 7, 1.1);
	drawPoplar(ctx, 42, 98, 12, 1.6);
	drawPoplar(ctx, 60, 96, 10, 1.4);
	drawPoplar(ctx, 36, 110, 15, 1.9);

	drawHedgerow(ctx, 66, 90, 5, 1.2);
	drawHedgerow(ctx, 24, 100, 6, 1.5);
	drawHedgerow(ctx, 78, 104, 7, 1.6);
	drawFarmhouse(ctx);
	drawDistantFence(ctx);
	drawSandbags(ctx);
	drawBarbedWire(ctx);

	// The paper ages towards the corners
	const vignette = ctx.createRadialGradient(50, 56, 26, 50, 56, 78);
	vignette.addColorStop(0, 'rgba(10,14,20,0)');
	vignette.addColorStop(1, 'rgba(10,14,20,0.32)');
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
}

/* ---------------------------------------------------------------------------------------------
 * The moving parts of the sky: stars and the searchlights.
 * ------------------------------------------------------------------------------------------- */

export function drawStars(ctx: Ctx, time: number, calm: boolean) {
	for (const star of STARS) {
		const twinkle = calm ? 0.62 : 0.38 + 0.42 * Math.sin(time / 640 + star.phase);
		ctx.globalAlpha = Math.max(0.1, twinkle);
		ctx.fillStyle = star.warm ? MUSTARD : PAPER;
		ctx.fillRect(star.x, star.y, star.size, star.size);
	}
	ctx.globalAlpha = 1;
}

function drawBeam(ctx: Ctx, x: number, y: number, angle: number, length: number, width: number) {
	const dx = Math.cos(angle);
	const dy = Math.sin(angle);
	const nx = -dy;
	const ny = dx;
	const half = width / 2;
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x + dx * length + nx * half, y + dy * length + ny * half);
	ctx.lineTo(x + dx * length - nx * half, y + dy * length - ny * half);
	ctx.closePath();
	ctx.fillStyle = 'rgba(245,200,58,0.09)';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x + dx * length + nx * half * 0.4, y + dy * length + ny * half * 0.4);
	ctx.lineTo(x + dx * length - nx * half * 0.4, y + dy * length - ny * half * 0.4);
	ctx.closePath();
	ctx.fillStyle = 'rgba(255,246,201,0.08)';
	ctx.fill();
}

/** Two anti-aircraft searchlights sweeping the sky behind the wall */
export function drawSearchlights(ctx: Ctx, time: number, calm: boolean) {
	const beams = [
		{ x: 17, base: -2.05, sway: 0.28, speed: 0.00021, phase: 0 },
		{ x: 83, base: -1.09, sway: 0.26, speed: 0.00017, phase: 2.4 }
	];
	for (const beam of beams) {
		const angle = beam.base + (calm ? 0 : Math.sin(time * beam.speed + beam.phase) * beam.sway);
		drawBeam(ctx, beam.x, HORIZON + 2, angle, 96, 8);
		// The lamp itself, a bright pin at the source
		ctx.fillStyle = 'rgba(245,200,58,0.55)';
		ctx.beginPath();
		ctx.arc(beam.x, HORIZON + 2, 0.45, 0, Math.PI * 2);
		ctx.fill();
	}
}

/* ---------------------------------------------------------------------------------------------
 * The wall: concrete casemates and pillboxes.
 * ------------------------------------------------------------------------------------------- */

function drawEmbrasure(ctx: Ctx, brick: Brick, pillbox: boolean) {
	const cx = brick.x + brick.w / 2;
	const cy = brick.y + brick.h * 0.55;
	const width = Math.min(brick.w * 0.5, pillbox ? 4.4 : 3.6);
	const height = pillbox ? 1.25 : 0.95;
	ctx.fillStyle = '#191b18';
	rounded(ctx, cx - width / 2, cy - height / 2, width, height, 0.3);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.28;
	ctx.stroke();
	// The warm light of a bunker inside
	ctx.fillStyle = 'rgba(245,200,58,0.55)';
	ctx.fillRect(cx - width / 2 + 0.3, cy + height / 2 - 0.32, width - 0.6, 0.22);
}

function drawCracks(ctx: Ctx, brick: Brick) {
	const roll = hash(brick.id + 5);
	if (roll > 0.7) return;
	const sx = brick.x + brick.w * (0.18 + hash(brick.id + 7) * 0.64);
	const sy = brick.y + brick.h;
	ctx.strokeStyle = 'rgba(17,17,17,0.34)';
	ctx.lineWidth = 0.2;
	ctx.beginPath();
	ctx.moveTo(sx, sy);
	ctx.lineTo(sx - brick.w * 0.12, sy - brick.h * 0.36);
	ctx.lineTo(sx + brick.w * 0.08, sy - brick.h * 0.62);
	if (roll < 0.35) {
		ctx.moveTo(sx - brick.w * 0.12, sy - brick.h * 0.36);
		ctx.lineTo(sx - brick.w * 0.22, sy - brick.h * 0.5);
	}
	ctx.stroke();
}

export function drawBrick(ctx: Ctx, brick: Brick) {
	const row = Math.round((brick.y - 12) / 6.5);
	const tint =
		CONCRETE[((row % CONCRETE.length) + CONCRETE.length) % CONCRETE.length] ?? CONCRETE[0];
	const pillbox = row === 0;
	const cx = brick.x + brick.w / 2;

	// The hard shadow behind the block
	ctx.fillStyle = 'rgba(17,17,17,0.25)';
	rounded(ctx, brick.x + 0.45, brick.y + 0.55, brick.w, brick.h, 0.55);
	ctx.fill();

	// The concrete body
	ctx.fillStyle = tint;
	rounded(ctx, brick.x, brick.y, brick.w, brick.h, 0.55);
	ctx.fill();

	// Weathering: a damp patch and a mossy foot
	if (hash(brick.id) < 0.55) {
		ctx.fillStyle = 'rgba(17,17,17,0.07)';
		ctx.fillRect(
			brick.x + brick.w * hash(brick.id + 2) * 0.5,
			brick.y + brick.h * 0.25,
			brick.w * 0.34,
			brick.h * 0.42
		);
	}
	if (hash(brick.id + 9) < 0.4) {
		ctx.fillStyle = 'rgba(124,140,92,0.35)';
		ctx.fillRect(brick.x + 0.4, brick.y + brick.h - 0.9, brick.w * 0.28, 0.7);
	}

	// Light on the top edge, shade at the foot
	ctx.fillStyle = 'rgba(255,255,255,0.3)';
	ctx.fillRect(brick.x + 0.4, brick.y + 0.28, brick.w - 0.8, 0.45);
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.fillRect(brick.x + 0.35, brick.y + brick.h - 0.7, brick.w - 0.7, 0.5);

	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.5;
	rounded(ctx, brick.x, brick.y, brick.w, brick.h, 0.55);
	ctx.stroke();

	drawEmbrasure(ctx, brick, pillbox);

	if (pillbox) {
		// The cupola on the top row, with its rim and a stubby gun
		const radius = Math.min(brick.w * 0.3, 2.1);
		ctx.fillStyle = '#8b8779';
		ctx.beginPath();
		ctx.arc(cx, brick.y + 0.5, radius, Math.PI, 0);
		ctx.closePath();
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.4;
		ctx.stroke();
		ctx.strokeStyle = 'rgba(255,255,255,0.3)';
		ctx.lineWidth = 0.25;
		ctx.beginPath();
		ctx.arc(cx, brick.y + 0.5, radius - 0.45, Math.PI * 1.1, Math.PI * 1.9);
		ctx.stroke();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.45;
		ctx.beginPath();
		ctx.moveTo(cx + radius * 0.4, brick.y - radius * 0.25);
		ctx.lineTo(cx + radius * 0.4 + 1.2, brick.y - radius * 0.8);
		ctx.stroke();

		// A strand of wire and a little post on the roof
		ctx.strokeStyle = 'rgba(17,17,17,0.7)';
		ctx.lineWidth = 0.18;
		ctx.beginPath();
		ctx.moveTo(brick.x + 0.6, brick.y + 0.3);
		ctx.lineTo(brick.x + 0.6, brick.y - 0.9);
		ctx.moveTo(brick.x + 0.6, brick.y - 0.7);
		ctx.quadraticCurveTo(cx, brick.y - 1.5, brick.x + brick.w - 0.6, brick.y - 0.5);
		ctx.stroke();
	}

	if (brick.hp > 1) {
		// A riveted steel band along the foot of the tough bricks
		const bandH = 1.05;
		const bandW = brick.w - 1.2;
		const bandY = brick.y + brick.h - bandH - 0.35;
		ctx.fillStyle = 'rgba(106,124,155,0.7)';
		rounded(ctx, brick.x + 0.6, bandY, bandW, bandH, 0.3);
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.28;
		ctx.stroke();
		ctx.fillStyle = '#d8d3c4';
		for (const rx of [1.4, bandW - 1.4]) {
			ctx.beginPath();
			ctx.arc(brick.x + rx, bandY + bandH / 2, 0.22, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	drawCracks(ctx, brick);

	// A chalk cross of Lorraine left on some blocks
	if (!pillbox && hash(brick.id + 11) < 0.3) {
		const mx = brick.x + brick.w * 0.16;
		const my = brick.y + brick.h * 0.28;
		ctx.strokeStyle = 'rgba(255,255,255,0.4)';
		ctx.lineWidth = 0.2;
		ctx.beginPath();
		ctx.moveTo(mx, my);
		ctx.lineTo(mx, my + 2.1);
		ctx.moveTo(mx - 0.45, my + 0.7);
		ctx.lineTo(mx + 0.45, my + 0.7);
		ctx.moveTo(mx - 0.3, my + 1.35);
		ctx.lineTo(mx + 0.3, my + 1.35);
		ctx.stroke();
	}
}

/* ---------------------------------------------------------------------------------------------
 * The line: a fortified rampart with the tricolour.
 * ------------------------------------------------------------------------------------------- */

export function drawRampart(ctx: Ctx, paddle: number, time: number, calm: boolean) {
	const left = paddle - PADDLE_WIDTH / 2;
	const top = PADDLE_Y;
	const wave = calm ? 0 : Math.sin(time / 420) * 0.25;

	// The shadow the wall throws
	ctx.fillStyle = 'rgba(17,17,17,0.25)';
	rounded(ctx, left + 0.7, top + 1.4, PADDLE_WIDTH, PADDLE_HEIGHT + 1, 0.6);
	ctx.fill();

	// The plinth
	ctx.fillStyle = '#6f6c5f';
	rounded(ctx, left - 0.4, top + PADDLE_HEIGHT - 0.8, PADDLE_WIDTH + 0.8, 2.3, 0.7);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.45;
	ctx.stroke();

	// The wall itself
	ctx.fillStyle = '#a8a290';
	rounded(ctx, left, top, PADDLE_WIDTH, PADDLE_HEIGHT, 0.45);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.55;
	ctx.stroke();

	// The walkway on top
	ctx.fillStyle = 'rgba(255,255,255,0.32)';
	ctx.fillRect(left + 0.4, top + 0.3, PADDLE_WIDTH - 0.8, 0.5);
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	ctx.fillRect(left + 0.35, top + PADDLE_HEIGHT - 0.75, PADDLE_WIDTH - 0.7, 0.45);

	// Merlons along the parapet, kept inside the body so the ball never clips them
	ctx.fillStyle = '#8f8a79';
	for (let merlon = 0; merlon < 8; merlon++) {
		const x = left + 0.9 + merlon * 2.9;
		if (Math.abs(x + 0.8 - paddle) < 4.2) continue;
		ctx.fillRect(x, top + 0.85, 1.5, 1);
		ctx.strokeStyle = 'rgba(17,17,17,0.5)';
		ctx.lineWidth = 0.2;
		ctx.strokeRect(x, top + 0.85, 1.5, 1);
	}

	// The firing slit
	ctx.fillStyle = '#191b18';
	rounded(ctx, paddle - 3.6, top + 1.35, 7.2, 1.25, 0.35);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.28;
	ctx.stroke();
	ctx.fillStyle = 'rgba(245,200,58,0.5)';
	ctx.fillRect(paddle - 3.2, top + 2.2, 6.4, 0.22);

	// Rivets
	ctx.fillStyle = 'rgba(216,211,196,0.8)';
	for (const rx of [-9, -5, 5, 9]) {
		ctx.beginPath();
		ctx.arc(paddle + rx, top + 2.9, 0.24, 0, Math.PI * 2);
		ctx.fill();
	}

	// Sandbags at both ends
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.22;
	for (const side of [-1, 1]) {
		for (let bag = 0; bag < 2; bag++) {
			const x = paddle + side * (PADDLE_WIDTH / 2 - 1.4 - bag * 2.1) - 1.1;
			const y = top + PADDLE_HEIGHT - 0.3 + bag * 0.5;
			ctx.fillStyle = bag === 0 ? '#8d8a63' : '#7c7a56';
			rounded(ctx, x, y, 2.2, 1.25, 0.55);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = 'rgba(255,255,255,0.18)';
			rounded(ctx, x + 0.25, y + 0.18, 1.5, 0.35, 0.18);
			ctx.fill();
		}
	}

	// The pole and the tricolour, waving a little
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.35;
	ctx.beginPath();
	ctx.moveTo(paddle, top + 0.5);
	ctx.lineTo(paddle, top - 4.6);
	ctx.stroke();
	const flagX = paddle + 0.2;
	const flagY = top - 4.6;
	const flagW = 3.4;
	const flagH = 2.2;
	const stripes = [FLAG_BLUE, PAPER, TIE_RED];
	for (let stripe = 0; stripe < 3; stripe++) {
		ctx.fillStyle = stripes[stripe] ?? PAPER;
		ctx.beginPath();
		ctx.moveTo(flagX + (flagW / 3) * stripe, flagY);
		ctx.lineTo(flagX + (flagW / 3) * (stripe + 1), flagY);
		ctx.lineTo(flagX + (flagW / 3) * (stripe + 1) + wave, flagY + flagH);
		ctx.lineTo(flagX + (flagW / 3) * stripe + wave, flagY + flagH);
		ctx.closePath();
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.14;
		ctx.stroke();
	}
}

/* ---------------------------------------------------------------------------------------------
 * The counterattack shell and its tracer.
 * ------------------------------------------------------------------------------------------- */

export function drawShell(
	ctx: Ctx,
	ball: { x: number; y: number; vx: number; vy: number },
	trail: readonly { x: number; y: number }[],
	time: number,
	calm: boolean,
	launched: boolean
) {
	if (!launched) {
		// Waiting on the line: a small shell and a pulsing ready ring
		const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(time / 260);
		ctx.globalAlpha = 0.2 + pulse * 0.25;
		ctx.strokeStyle = MUSTARD;
		ctx.lineWidth = 0.35;
		ctx.beginPath();
		ctx.arc(ball.x, ball.y, 1.9 + pulse * 1.1, 0, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1;
		ctx.fillStyle = '#3a3a33';
		rounded(ctx, ball.x - 0.8, ball.y - 0.6, 1.6, 1.2, 0.5);
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.3;
		ctx.stroke();
		ctx.fillStyle = TRACER;
		ctx.beginPath();
		ctx.arc(ball.x + 0.55, ball.y, 0.3, 0, Math.PI * 2);
		ctx.fill();
		return;
	}

	// The tracer, oldest and faintest first
	for (let index = 0; index < trail.length; index++) {
		const t = index / Math.max(1, trail.length - 1);
		const point = trail[index];
		if (!point) continue;
		ctx.globalAlpha = t * t * 0.42;
		ctx.fillStyle = t > 0.55 ? TRACER : '#e08a3c';
		ctx.beginPath();
		ctx.arc(point.x, point.y, 0.3 + t * 1.15, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	// The glow around the shell
	ctx.fillStyle = 'rgba(245,200,58,0.18)';
	ctx.beginPath();
	ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(255,246,201,0.4)';
	ctx.beginPath();
	ctx.arc(ball.x, ball.y, 1.9, 0, Math.PI * 2);
	ctx.fill();

	// The shell, pointed the way it flies
	const angle = Math.atan2(ball.vy, ball.vx);
	ctx.save();
	ctx.translate(ball.x, ball.y);
	ctx.rotate(angle);
	ctx.fillStyle = '#3a3a33';
	rounded(ctx, -1.8, -0.72, 2.8, 1.44, 0.6);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.32;
	ctx.stroke();
	ctx.fillStyle = MUSTARD;
	ctx.fillRect(0.1, -0.68, 0.9, 1.36);
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.moveTo(1, -0.66);
	ctx.quadraticCurveTo(2.3, 0, 1, 0.66);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = TRACER;
	ctx.beginPath();
	ctx.arc(1.85, 0, 0.32, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

/* ---------------------------------------------------------------------------------------------
 * Debris: concrete chunks, dust and sparks from a broken brick.
 * ------------------------------------------------------------------------------------------- */

export type DebrisKind = 'chunk' | 'dust' | 'spark' | 'flash';

export interface Debris {
	kind: DebrisKind;
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	max: number;
	size: number;
	color: string;
	rot: number;
	vr: number;
}

const MAX_DEBRIS = 150;
const CHUNKS = ['#b7b09d', '#a49d8b', '#8f8b7d', '#c1b9a4'];

function cap(list: Debris[]) {
	if (list.length > MAX_DEBRIS) list.splice(0, list.length - MAX_DEBRIS);
}

export function spawnBrickDebris(list: Debris[], x: number, y: number, reduced: boolean) {
	if (reduced) return;
	for (let chunk = 0; chunk < 7; chunk++) {
		const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.3;
		const speed = 12 + Math.random() * 34;
		list.push({
			kind: 'chunk',
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			life: 0.5 + Math.random() * 0.55,
			max: 1.05,
			size: 0.5 + Math.random() * 1.1,
			color: CHUNKS[chunk % CHUNKS.length] ?? CHUNKS[0],
			rot: Math.random() * Math.PI,
			vr: (Math.random() - 0.5) * 12
		});
	}
	for (let puff = 0; puff < 4; puff++) {
		list.push({
			kind: 'dust',
			x: x + (Math.random() - 0.5) * 2,
			y: y + (Math.random() - 0.5) * 1.5,
			vx: (Math.random() - 0.5) * 8,
			vy: -2 - Math.random() * 6,
			life: 0.5 + Math.random() * 0.5,
			max: 1,
			size: 1.2 + Math.random() * 1.6,
			color: '#c9c2ae',
			rot: 0,
			vr: 0
		});
	}
	for (let spark = 0; spark < 6; spark++) {
		const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.8;
		const speed = 30 + Math.random() * 50;
		list.push({
			kind: 'spark',
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			life: 0.2 + Math.random() * 0.3,
			max: 0.5,
			size: 0.3,
			color: Math.random() < 0.5 ? TRACER : '#e08a3c',
			rot: 0,
			vr: 0
		});
	}
	cap(list);
}

export function spawnPaddleSparks(list: Debris[], x: number, y: number, reduced: boolean) {
	if (reduced) return;
	for (let spark = 0; spark < 5; spark++) {
		const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
		const speed = 18 + Math.random() * 26;
		list.push({
			kind: 'spark',
			x,
			y: y - 1,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			life: 0.18 + Math.random() * 0.25,
			max: 0.45,
			size: 0.3,
			color: MUSTARD,
			rot: 0,
			vr: 0
		});
	}
	cap(list);
}

export function spawnLostFlash(list: Debris[], reduced: boolean) {
	if (reduced) return;
	list.push({
		kind: 'flash',
		x: FIELD_WIDTH / 2,
		y: FIELD_HEIGHT / 2,
		vx: 0,
		vy: 0,
		life: 0.45,
		max: 0.45,
		size: 0,
		color: TIE_RED,
		rot: 0,
		vr: 0
	});
	cap(list);
}

export function spawnLevelBurst(list: Debris[], x: number, y: number, reduced: boolean) {
	if (reduced) return;
	for (let spark = 0; spark < 22; spark++) {
		const angle = Math.random() * Math.PI * 2;
		const speed = 14 + Math.random() * 34;
		list.push({
			kind: 'spark',
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			life: 0.45 + Math.random() * 0.45,
			max: 0.9,
			size: 0.35,
			color: spark % 3 === 0 ? PAPER : MUSTARD,
			rot: 0,
			vr: 0
		});
	}
	cap(list);
}

export function stepDebris(list: Debris[], dt: number) {
	for (const piece of list) {
		piece.life -= dt;
		piece.x += piece.vx * dt;
		piece.y += piece.vy * dt;
		if (piece.kind === 'chunk') {
			piece.vy += 72 * dt;
			piece.rot += piece.vr * dt;
		} else if (piece.kind === 'dust') {
			piece.vy += 4 * dt;
			piece.vx *= 0.94;
			piece.vy *= 0.94;
		} else if (piece.kind === 'spark') {
			piece.vy += 26 * dt;
		}
	}
	for (let index = list.length - 1; index >= 0; index--) {
		if ((list[index]?.life ?? 0) <= 0) list.splice(index, 1);
	}
}

export function drawDebris(ctx: Ctx, list: readonly Debris[]) {
	for (const piece of list) {
		const fade = Math.max(0, piece.life / piece.max);
		if (piece.kind === 'flash') {
			ctx.globalAlpha = 1;
			ctx.fillStyle = `rgba(229,72,77,${0.3 * fade})`;
			ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
		} else if (piece.kind === 'dust') {
			ctx.globalAlpha = fade * 0.32;
			ctx.fillStyle = piece.color;
			ctx.beginPath();
			ctx.arc(piece.x, piece.y, piece.size * (1.4 - fade * 0.5), 0, Math.PI * 2);
			ctx.fill();
		} else if (piece.kind === 'chunk') {
			ctx.globalAlpha = Math.min(1, fade * 2);
			ctx.save();
			ctx.translate(piece.x, piece.y);
			ctx.rotate(piece.rot);
			ctx.fillStyle = piece.color;
			ctx.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.68);
			ctx.strokeStyle = 'rgba(17,17,17,0.55)';
			ctx.lineWidth = 0.16;
			ctx.strokeRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.68);
			ctx.restore();
		} else {
			ctx.globalAlpha = fade;
			ctx.strokeStyle = piece.color;
			ctx.lineWidth = 0.3;
			ctx.beginPath();
			ctx.moveTo(piece.x, piece.y);
			ctx.lineTo(piece.x - piece.vx * 0.03, piece.y - piece.vy * 0.03);
			ctx.stroke();
		}
	}
	ctx.globalAlpha = 1;
}

/** The last quarter of the clock: a red frame pulsing around the field */
export function drawUrgency(ctx: Ctx, surrender: number, time: number, calm: boolean) {
	if (surrender >= 0.25) return;
	const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(time / 220);
	const strength = (1 - surrender / 0.25) * (0.1 + pulse * 0.16);
	ctx.strokeStyle = `rgba(229,72,77,${strength.toFixed(3)})`;
	ctx.lineWidth = 3;
	ctx.strokeRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
}
