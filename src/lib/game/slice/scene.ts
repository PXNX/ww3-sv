/*
 * The Radar Slice backdrop: a bright coastal lookout at the bottom of a wide sky. A lighthouse
 * blinks on the headland, a little harbor town lines the horizon, clouds drift in layers and a
 * patrol boat rides the swell at the launch point under the radar sweep. Everything here is
 * scenery; render.ts draws the flyers, halves and effects over it.
 */
import { cachedGradient } from '../gradients';
import { SEA_HEIGHT, WORLD_HEIGHT, WORLD_WIDTH } from './config';
import { FLAG_BLUE, INK, MUSTARD, OLIVE, PAPER, SAND, SLATE, STEEL, TIE_RED, YELLOW } from './art';

const HORIZON = WORLD_HEIGHT - SEA_HEIGHT;
const CX = WORLD_WIDTH / 2;

const SKY_TOP = '#7fc4e8';
const SKY_MID = '#bfe4f2';
const SKY_LOW = '#ffedc8';
const RADAR_LINE = 'rgba(46, 120, 160, 0.32)';

interface Cloud {
	x: number;
	y: number;
	width: number;
	layer: number;
}

const CLOUDS: readonly Cloud[] = [
	{ x: 34, y: 70, width: 58, layer: 0 },
	{ x: 186, y: 46, width: 44, layer: 0 },
	{ x: 300, y: 96, width: 38, layer: 0 },
	{ x: 80, y: 170, width: 52, layer: 1 },
	{ x: 244, y: 214, width: 46, layer: 1 },
	{ x: 168, y: 132, width: 34, layer: 1 },
	{ x: 20, y: 288, width: 42, layer: 2 },
	{ x: 300, y: 316, width: 50, layer: 2 },
	{ x: 160, y: 350, width: 36, layer: 2 }
];

const LAYER_SPEED = [3, 8, 14];
const LAYER_ALPHA = [0.55, 0.7, 0.5];

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, alpha: number) {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2);
	ctx.ellipse(x + w * 0.34, y - w * 0.16, w * 0.52, w * 0.3, 0, 0, Math.PI * 2);
	ctx.ellipse(x - w * 0.36, y + w * 0.02, w * 0.44, w * 0.22, 0, 0, Math.PI * 2);
	ctx.fill();
	// A cool underside so the cloud has some volume
	ctx.globalAlpha = alpha * 0.35;
	ctx.fillStyle = '#a9d0e2';
	ctx.beginPath();
	ctx.ellipse(x, y + w * 0.12, w * 0.86, w * 0.14, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawBirds(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	const drift = calm ? 0 : (timeMs / 1000) * 5;
	ctx.strokeStyle = 'rgba(46, 90, 120, 0.5)';
	ctx.lineWidth = 1.4;
	ctx.lineCap = 'round';
	for (let i = 0; i < 4; i++) {
		const x = ((38 + i * 84 + drift * (1 + i * 0.15)) % (WORLD_WIDTH + 40)) - 20;
		const y = 120 + (i % 2) * 42 + Math.sin(timeMs / 900 + i) * (calm ? 0 : 2);
		const s = 4 + (i % 2) * 1.6;
		ctx.beginPath();
		ctx.moveTo(x - s, y);
		ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.7, x, y);
		ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.7, x + s, y);
		ctx.stroke();
	}
}

/** Headlands, a harbor town and a lighthouse on the horizon */
function drawCoast(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	// Far headland on the left
	ctx.fillStyle = 'rgba(126, 158, 172, 0.5)';
	ctx.beginPath();
	ctx.moveTo(0, HORIZON);
	ctx.lineTo(0, HORIZON - 34);
	ctx.quadraticCurveTo(48, HORIZON - 54, 98, HORIZON - 26);
	ctx.quadraticCurveTo(134, HORIZON - 8, 176, HORIZON);
	ctx.closePath();
	ctx.fill();
	// A nearer green hill on the right
	ctx.fillStyle = 'rgba(116, 144, 116, 0.55)';
	ctx.beginPath();
	ctx.moveTo(224, HORIZON);
	ctx.quadraticCurveTo(272, HORIZON - 38, 318, HORIZON - 30);
	ctx.quadraticCurveTo(344, HORIZON - 24, WORLD_WIDTH, HORIZON);
	ctx.closePath();
	ctx.fill();

	// Harbor town: little cream houses with red roofs along the waterline
	let x = 18;
	for (let i = 0; i < 9; i++) {
		const w = 9 + ((i * 7) % 9);
		const h = 8 + ((i * 5) % 12);
		const y = HORIZON - h - 2;
		ctx.fillStyle = i % 3 === 0 ? SAND : '#f3ecd9';
		ctx.fillRect(x, y, w, h);
		ctx.beginPath();
		ctx.moveTo(x - 1.5, y);
		ctx.lineTo(x + w / 2, y - 4.5);
		ctx.lineTo(x + w + 1.5, y);
		ctx.closePath();
		ctx.fillStyle = i % 2 === 0 ? TIE_RED : '#b85a4a';
		ctx.fill();
		// A lit window or two
		ctx.fillStyle = i % 2 === 0 ? YELLOW : '#f7d98a';
		ctx.fillRect(x + w * 0.3, y + h * 0.35, 1.7, 1.7);
		if (w > 12) ctx.fillRect(x + w * 0.62, y + h * 0.35, 1.7, 1.7);
		x += w + 4 + (i % 3);
	}
	// A tiny water tower and a crane give the skyline some silhouette
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(112, HORIZON - 6);
	ctx.lineTo(112, HORIZON - 26);
	ctx.lineTo(132, HORIZON - 26);
	ctx.moveTo(118, HORIZON - 26);
	ctx.lineTo(118, HORIZON - 14);
	ctx.stroke();
	ctx.fillStyle = SAND;
	ctx.fillRect(116, HORIZON - 30, 6, 5);

	// Lighthouse on a rock at the right
	const lx = 306;
	const baseY = HORIZON - 2;
	ctx.fillStyle = '#7d8a87';
	ctx.beginPath();
	ctx.ellipse(lx, baseY, 20, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	const towerH = 36;
	ctx.beginPath();
	ctx.moveTo(lx - 6, baseY);
	ctx.lineTo(lx - 4, baseY - towerH);
	ctx.lineTo(lx + 4, baseY - towerH);
	ctx.lineTo(lx + 6, baseY);
	ctx.closePath();
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.lineWidth = 1.6;
	ctx.strokeStyle = INK;
	ctx.stroke();
	for (const band of [0.3, 0.62]) {
		ctx.fillStyle = TIE_RED;
		ctx.fillRect(lx - 5.6, baseY - towerH * band - 3, 11.2, 5);
	}
	ctx.fillStyle = INK;
	ctx.fillRect(lx - 5, baseY - towerH - 5, 10, 5);
	ctx.fillStyle = YELLOW;
	ctx.fillRect(lx - 3.4, baseY - towerH - 4, 6.8, 3);

	// The lamp beam sweeping slowly over the sea
	const beam = calm ? 0.4 : ((timeMs / 5200) % 1) * 2 - 1;
	const beamAlpha = 0.16 * (1 - Math.abs(beam) * 0.5);
	const beamGradient = ctx.createLinearGradient(lx, baseY - towerH, lx + beam * 150, HORIZON + 14);
	beamGradient.addColorStop(0, `rgba(255, 244, 190, ${beamAlpha})`);
	beamGradient.addColorStop(1, 'rgba(255, 244, 190, 0)');
	ctx.fillStyle = beamGradient;
	ctx.beginPath();
	ctx.moveTo(lx, baseY - towerH - 2);
	ctx.lineTo(lx + beam * 150 - 22, HORIZON + 18);
	ctx.lineTo(lx + beam * 150 + 22, HORIZON + 18);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.arc(lx, baseY - towerH - 3, 2.2, 0, Math.PI * 2);
	ctx.fillStyle = YELLOW;
	ctx.fill();
}
/** Radar rings, range ticks, the sweep and a few drifting contacts around the launch point */
function drawRadar(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = RADAR_LINE;
	for (const radius of [110, 220, 330, 440, 550]) {
		ctx.beginPath();
		ctx.arc(CX, WORLD_HEIGHT, radius, Math.PI, Math.PI * 2);
		ctx.stroke();
	}
	// Range ticks on the outer ring
	for (let i = 0; i <= 12; i++) {
		const angle = Math.PI + (i / 12) * Math.PI;
		const r0 = 440 - (i % 3 === 0 ? 10 : 5);
		ctx.beginPath();
		ctx.moveTo(CX + Math.cos(angle) * r0, WORLD_HEIGHT + Math.sin(angle) * r0);
		ctx.lineTo(CX + Math.cos(angle) * 440, WORLD_HEIGHT + Math.sin(angle) * 440);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(CX, WORLD_HEIGHT);
	ctx.lineTo(CX, 0);
	for (const angle of [Math.PI * 1.25, Math.PI * 1.75]) {
		ctx.moveTo(CX, WORLD_HEIGHT);
		ctx.lineTo(CX + Math.cos(angle) * 700, WORLD_HEIGHT + Math.sin(angle) * 700);
	}
	ctx.stroke();

	// A faint ring pulses outwards from the launch point
	if (!calm) {
		const pulse = (timeMs / 3200) % 1;
		ctx.globalAlpha = 0.45 * (1 - pulse);
		ctx.beginPath();
		ctx.arc(CX, WORLD_HEIGHT, 40 + pulse * 520, Math.PI, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}

	// The sweep: a fading wedge that crosses the sky from left to right
	const sweep = calm ? 0.5 : (timeMs / 2600) % 1;
	const angle = Math.PI + sweep * Math.PI;
	for (let i = 0; i < 6; i++) {
		ctx.beginPath();
		ctx.moveTo(CX, WORLD_HEIGHT);
		ctx.arc(CX, WORLD_HEIGHT, 700, angle - 0.1 * (i + 1), angle - 0.1 * i);
		ctx.closePath();
		ctx.fillStyle = `rgba(255, 255, 255, ${0.2 - i * 0.03})`;
		ctx.fill();
	}
	ctx.beginPath();
	ctx.moveTo(CX, WORLD_HEIGHT);
	ctx.lineTo(CX + Math.cos(angle) * 700, WORLD_HEIGHT + Math.sin(angle) * 700);
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
	ctx.stroke();

	// Contacts that light up as the sweep passes them
	for (let i = 0; i < 5; i++) {
		const contactAngle = Math.PI + ((i * 0.19 + 0.13) % 1) * Math.PI;
		const distance = 180 + ((i * 97) % 300);
		const x = CX + Math.cos(contactAngle) * distance;
		const y = WORLD_HEIGHT + Math.sin(contactAngle) * distance;
		if (y > HORIZON - 8) continue;
		const since = ((angle - contactAngle + Math.PI * 4) % (Math.PI * 2)) / Math.PI;
		const blink = calm ? 0.4 : Math.max(0, 1 - since * 3);
		if (blink <= 0.02) continue;
		ctx.globalAlpha = blink * 0.8;
		ctx.beginPath();
		ctx.arc(x, y, 2.4 + (i % 2), 0, Math.PI * 2);
		ctx.fillStyle = i === 2 ? TIE_RED : YELLOW;
		ctx.fill();
		ctx.globalAlpha = blink * 0.25;
		ctx.beginPath();
		ctx.arc(x, y, 7 + (i % 2) * 2, 0, Math.PI * 2);
		ctx.fillStyle = i === 2 ? TIE_RED : YELLOW;
		ctx.fill();
		ctx.globalAlpha = 1;
	}
}

/** The sky: gradient, sun, clouds, birds, coast and the radar overlay */
export function drawSky(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	const sky = cachedGradient(ctx, 'slice:sky', (c) => {
		const g = c.createLinearGradient(0, 0, 0, HORIZON);
		g.addColorStop(0, SKY_TOP);
		g.addColorStop(0.62, SKY_MID);
		g.addColorStop(1, SKY_LOW);
		return g;
	});
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, WORLD_WIDTH, HORIZON + 2);

	// A low sun with a wide warm halo
	const sunX = 66;
	const sunY = 104;
	const halo = cachedGradient(ctx, 'slice:sun-halo', (c) => {
		const g = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 96);
		g.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
		g.addColorStop(0.35, 'rgba(255, 240, 190, 0.45)');
		g.addColorStop(1, 'rgba(255, 240, 190, 0)');
		return g;
	});
	ctx.fillStyle = halo;
	ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
	ctx.beginPath();
	ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
	ctx.fillStyle = '#fff6d5';
	ctx.fill();

	for (const cloud of CLOUDS) {
		const drift = calm ? 0 : (timeMs / 1000) * LAYER_SPEED[cloud.layer];
		const x = ((cloud.x + drift + 60) % (WORLD_WIDTH + 120)) - 60;
		drawCloud(ctx, x, cloud.y, cloud.width, LAYER_ALPHA[cloud.layer]);
	}

	drawBirds(ctx, timeMs, calm);
	drawCoast(ctx, timeMs, calm);
	drawRadar(ctx, timeMs, calm);
}

/** A striped harbor buoy bobbing on the swell */
function drawBuoy(ctx: CanvasRenderingContext2D, x: number, y: number, bob: number, light: string) {
	ctx.save();
	ctx.translate(x, y + bob);
	ctx.beginPath();
	ctx.moveTo(-6, 0);
	ctx.lineTo(6, 0);
	ctx.lineTo(4, -9);
	ctx.lineTo(-4, -9);
	ctx.closePath();
	ctx.fillStyle = TIE_RED;
	ctx.fill();
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.fillStyle = PAPER;
	ctx.fillRect(-4.5, -6, 9, 2.4);
	ctx.beginPath();
	ctx.arc(0, -11, 2, 0, Math.PI * 2);
	ctx.fillStyle = light;
	ctx.fill();
	ctx.restore();
	// Its reflection
	ctx.save();
	ctx.globalAlpha = 0.2;
	ctx.fillStyle = TIE_RED;
	ctx.fillRect(x - 2, y + bob + 2, 4, 5);
	ctx.restore();
}

/** The launch boat: a little patrol cutter riding the swell under the radar mast */
function drawBoat(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	const bob = calm ? 0 : Math.sin(timeMs / 620) * 2;
	const y = WORLD_HEIGHT - 4 + bob;
	ctx.save();
	ctx.translate(CX, y);

	// Foam and shadow on the water
	ctx.beginPath();
	ctx.ellipse(0, 6, 54, 8, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(0, 8, 44, 5, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.18)';
	ctx.fill();

	// Radar mast and the turning dish
	ctx.beginPath();
	ctx.moveTo(2, -22);
	ctx.lineTo(2, -54);
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	const dish = Math.cos(calm ? 0.6 : timeMs / 900);
	ctx.beginPath();
	ctx.ellipse(2, -56, 11 * Math.abs(dish) + 2, 5, 0, 0, Math.PI * 2);
	ctx.fillStyle = STEEL;
	ctx.fill();
	ctx.lineWidth = 1.4;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(2, -58, 1.8, 0, Math.PI * 2);
	ctx.fillStyle = (timeMs / 700) % 2 < 1 ? TIE_RED : '#7a2a2d';
	ctx.fill();
	// An antenna with a little wire
	ctx.beginPath();
	ctx.moveTo(-14, -20);
	ctx.lineTo(-14, -40);
	ctx.lineWidth = 1.2;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-14, -40);
	ctx.quadraticCurveTo(2, -46, 2, -50);
	ctx.stroke();

	// Hull
	ctx.beginPath();
	ctx.moveTo(-42, -10);
	ctx.lineTo(40, -10);
	ctx.lineTo(30, 6);
	ctx.lineTo(-34, 6);
	ctx.closePath();
	ctx.fillStyle = FLAG_BLUE;
	ctx.fill();
	ctx.lineWidth = 2.5;
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
	// Waterline and deck stripe
	ctx.beginPath();
	ctx.moveTo(-36, 1);
	ctx.lineTo(32, 1);
	ctx.lineWidth = 3;
	ctx.strokeStyle = TIE_RED;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-41, -8);
	ctx.lineTo(39, -8);
	ctx.lineWidth = 2;
	ctx.strokeStyle = PAPER;
	ctx.stroke();

	// Cabin
	ctx.beginPath();
	ctx.roundRect(-18, -26, 26, 17, 3);
	ctx.fillStyle = SAND;
	ctx.fill();
	ctx.lineWidth = 2.2;
	ctx.strokeStyle = INK;
	ctx.stroke();
	for (const x of [-13, -5, 3]) {
		ctx.beginPath();
		ctx.roundRect(x, -22, 6, 7, 1);
		ctx.fillStyle = '#9fd3ee';
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.stroke();
	}
	// Funnel
	ctx.beginPath();
	ctx.roundRect(12, -24, 7, 13, 2);
	ctx.fillStyle = MUSTARD;
	ctx.fill();
	ctx.lineWidth = 1.8;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.fillStyle = INK;
	ctx.fillRect(11, -25, 9, 3);
	// A puff of smoke
	if (!calm) {
		const puff = (timeMs / 1600) % 1;
		ctx.globalAlpha = 0.35 * (1 - puff);
		ctx.beginPath();
		ctx.arc(16, -28 - puff * 18, 3 + puff * 5, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.globalAlpha = 1;
	}
	// Stern flag
	ctx.beginPath();
	ctx.moveTo(-38, -12);
	ctx.lineTo(-38, -26);
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	const wave = calm ? 0 : Math.sin(timeMs / 220) * 2;
	ctx.beginPath();
	ctx.moveTo(-38, -26);
	ctx.quadraticCurveTo(-30, -24 + wave, -24, -22);
	ctx.lineTo(-38, -19);
	ctx.closePath();
	ctx.fillStyle = TIE_RED;
	ctx.fill();

	// Portholes
	for (const x of [-24, -12, 0, 12]) {
		ctx.beginPath();
		ctx.arc(x, -4, 2, 0, Math.PI * 2);
		ctx.fillStyle = YELLOW;
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
	ctx.restore();
}

/** The sea: horizon foam, rolling wave bands, glitter, buoys and the launch boat */
export function drawSea(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	const sea = cachedGradient(ctx, `slice:sea:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createLinearGradient(0, HORIZON, 0, WORLD_HEIGHT);
		g.addColorStop(0, '#4a93bd');
		g.addColorStop(0.5, '#3a83ad');
		g.addColorStop(1, '#2f6f99');
		return g;
	});
	ctx.fillStyle = sea;
	ctx.fillRect(0, HORIZON, WORLD_WIDTH, SEA_HEIGHT);

	// The ragged horizon line
	ctx.beginPath();
	ctx.moveTo(0, HORIZON);
	const drift = calm ? 0 : (timeMs / 40) % 30;
	for (let x = -30 + drift; x <= WORLD_WIDTH + 30; x += 30) {
		ctx.quadraticCurveTo(x + 7.5, HORIZON - 5, x + 15, HORIZON);
		ctx.quadraticCurveTo(x + 22.5, HORIZON + 4, x + 30, HORIZON);
	}
	ctx.lineTo(WORLD_WIDTH, HORIZON + 4);
	ctx.lineTo(0, HORIZON + 4);
	ctx.closePath();
	ctx.fillStyle = '#d9f0f7';
	ctx.fill();

	// Three wave bands rolling in at different speeds
	for (let row = 0; row < 3; row++) {
		const y = HORIZON + 9 + row * 8;
		const speed = 26 + row * 14;
		const offset = calm ? 0 : (timeMs / 1000) * speed;
		ctx.beginPath();
		for (let x = -40; x <= WORLD_WIDTH + 40; x += 24) {
			const wx = x + (offset % 24);
			const lift = Math.sin((wx + row * 40) / 28 + timeMs / 700) * (1 + row * 0.5);
			if (x === -40) ctx.moveTo(wx, y + lift);
			else ctx.quadraticCurveTo(wx - 12, y + lift - 2.5, wx, y + lift);
		}
		ctx.lineWidth = 1.6 + row * 0.4;
		ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 - row * 0.09})`;
		ctx.stroke();
	}

	// Sun glitter: short dashes down the water column under the sun
	ctx.save();
	for (let i = 0; i < 9; i++) {
		const y = HORIZON + 4 + i * 3;
		const wobble = calm ? 0 : Math.sin(timeMs / 300 + i * 1.4) * (2 + i * 0.6);
		ctx.globalAlpha = 0.5 - i * 0.045;
		ctx.fillStyle = '#fff3c4';
		ctx.fillRect(66 - 6 - i * 0.8 + wobble, y, 8 + i * 1.2, 1.2);
	}
	// The lighthouse keeps a broken yellow line on the water too
	ctx.globalAlpha = 0.22;
	ctx.fillStyle = YELLOW;
	for (let i = 0; i < 5; i++) {
		const wobble = calm ? 0 : Math.sin(timeMs / 260 + i * 1.7) * 3;
		ctx.fillRect(304 + wobble, HORIZON + 4 + i * 5, 4, 2);
	}
	ctx.restore();

	drawBuoy(ctx, 46, HORIZON + 12, calm ? 0 : Math.sin(timeMs / 520) * 1.5, YELLOW);
	drawBuoy(ctx, 322, HORIZON + 15, calm ? 0 : Math.sin(timeMs / 470 + 2) * 1.5, TIE_RED);
	drawSailboat(ctx, 256, HORIZON + 9);
	drawBoat(ctx, timeMs, calm);

	// A soft vignette along the bottom edge anchors the scene
	const bottom = cachedGradient(ctx, `slice:sea-bottom:${WORLD_HEIGHT}`, (c) => {
		const g = c.createLinearGradient(0, WORLD_HEIGHT - 16, 0, WORLD_HEIGHT);
		g.addColorStop(0, 'rgba(17, 17, 17, 0)');
		g.addColorStop(1, 'rgba(17, 17, 17, 0.18)');
		return g;
	});
	ctx.fillStyle = bottom;
	ctx.fillRect(0, WORLD_HEIGHT - 16, WORLD_WIDTH, 16);
}

/** A distant sailboat used by the sea dressing, kept for future scenes */
export function drawSailboat(ctx: CanvasRenderingContext2D, x: number, y: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.beginPath();
	ctx.moveTo(-7, 0);
	ctx.lineTo(7, 0);
	ctx.lineTo(4, 3);
	ctx.lineTo(-5, 3);
	ctx.closePath();
	ctx.fillStyle = OLIVE;
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(0, -2);
	ctx.lineTo(0, -14);
	ctx.lineTo(7, -3);
	ctx.closePath();
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.lineWidth = 0.8;
	ctx.strokeStyle = SLATE;
	ctx.stroke();
	ctx.restore();
}
