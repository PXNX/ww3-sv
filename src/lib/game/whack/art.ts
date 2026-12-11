/*
 * Original cartoon figures for Spokesperson Whack, drawn with canvas paths. Every figure is a
 * generic archetype (no real person, no real insignia): origin at the feet, centered, standing up
 * to about 78 units high and 64 wide. Flat fills with a thick ink outline, a little shading, and a
 * per-figure variant so a row of podiums never looks stamped.
 */
import type { MoleKind } from './config';

export const INK = '#111111';
export const PAPER = '#ffffff';
export const SAND = '#e8e1bc';
export const TIE_RED = '#e5484d';
export const YELLOW = '#f5c83a';

const SKIN = '#f2c9a0';
const SKIN_DARK = '#d9a77c';
const BLUSH = 'rgba(229, 115, 103, 0.32)';

const SUITS = ['#3d4f7a', '#4a3f66', '#2f5d50'];
const TIES = [TIE_RED, '#c9a227', '#2f6fb0'];
const HAIRS = ['#3b2a20', '#6b4a2f', '#22201d', '#8a8a8a'];
const UNIFORMS = ['#6f7d55', '#5c6b7a', '#7a5c4a'];

export interface Pose {
	/** Seconds, for the mouth and the dazed stars */
	seconds: number;
	/** Skip the flapping: a half-open mouth and still stars */
	calm: boolean;
	/** Per-figure phase so mouths do not all move in step */
	phase: number;
	/** Whether the figure is making its statement (the mouth moves) */
	talking: boolean;
	/** Bonked: crossed-out eyes, circling stars, tilted head */
	dazed: boolean;
	/** A per-figure number so individuals differ (tie colour, hair, glasses) */
	variant?: number;
}

export const CALM_POSE: Pose = {
	seconds: 0,
	calm: true,
	phase: 0,
	talking: true,
	dazed: false,
	variant: 0
};

type Point = readonly [number, number];

function variantOf(pose: Pose): number {
	return pose.variant ?? 0;
}

function outline(ctx: CanvasRenderingContext2D, fill: string, width = 2.5) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = width;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function polygon(
	ctx: CanvasRenderingContext2D,
	points: readonly Point[],
	fill: string,
	width = 2.5
) {
	ctx.beginPath();
	ctx.moveTo(points[0][0], points[0][1]);
	for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
	ctx.closePath();
	outline(ctx, fill, width);
}

function ellipse(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	rx: number,
	ry: number,
	fill: string,
	width = 2.5
) {
	ctx.beginPath();
	ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
	outline(ctx, fill, width);
}

function roundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
	fill: string,
	lineWidth = 2.5
) {
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, radius);
	outline(ctx, fill, lineWidth);
}

function line(ctx: CanvasRenderingContext2D, a: Point, b: Point, width = 2.5, color = INK) {
	ctx.beginPath();
	ctx.moveTo(a[0], a[1]);
	ctx.lineTo(b[0], b[1]);
	ctx.lineWidth = width;
	ctx.lineCap = 'round';
	ctx.strokeStyle = color;
	ctx.stroke();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string) {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? radius : radius * 0.45;
		const angle = (Math.PI / 5) * i - Math.PI / 2;
		const px = x + Math.cos(angle) * r;
		const py = y + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	outline(ctx, fill, 1.5);
}

/** Soft shading down one side of a body shape, drawn without an outline */
function shade(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, [0, 11, 11, 0]);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.12)';
	ctx.fill();
}

/** How wide the mouth is open: 0 shut to 1 wide */
function mouthOpen(pose: Pose): number {
	if (!pose.talking) return 0;
	if (pose.calm) return 0.6;
	return 0.5 + 0.5 * Math.sin(pose.seconds * 15 + pose.phase);
}

type Mood = 'talk' | 'smile';

/** Eyes and mouth on a face centered at (0, y); r is the face radius */
function drawFace(ctx: CanvasRenderingContext2D, y: number, r: number, mood: Mood, pose: Pose) {
	const eyeY = y - r * 0.15;
	const eyeX = r * 0.42;
	if (pose.dazed) {
		for (const side of [-1, 1]) {
			const cx = side * eyeX;
			line(ctx, [cx - 3.2, eyeY - 3.2], [cx + 3.2, eyeY + 3.2], 2);
			line(ctx, [cx - 3.2, eyeY + 3.2], [cx + 3.2, eyeY - 3.2], 2);
		}
		ctx.beginPath();
		ctx.moveTo(-5, y + r * 0.5);
		ctx.quadraticCurveTo(-2.5, y + r * 0.28, 0, y + r * 0.5);
		ctx.quadraticCurveTo(2.5, y + r * 0.72, 5, y + r * 0.5);
		ctx.lineWidth = 2;
		ctx.strokeStyle = INK;
		ctx.stroke();
		return;
	}
	for (const side of [-1, 1]) {
		// Eye white, pupil and a catchlight
		ctx.beginPath();
		ctx.ellipse(side * eyeX, eyeY, 2.9, 3.5, 0, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.lineWidth = 1.6;
		ctx.strokeStyle = INK;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(side * eyeX + 0.4, eyeY + 0.5, 1.5, 0, Math.PI * 2);
		ctx.fillStyle = INK;
		ctx.fill();
		ctx.beginPath();
		ctx.arc(side * eyeX - 0.4, eyeY - 0.5, 0.55, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		// Brows, raised while talking
		line(
			ctx,
			[side * eyeX - 3.4, eyeY - 6 - (pose.talking ? 1 : 0)],
			[side * eyeX + 3.2, eyeY - 6.6],
			1.8
		);
	}
	if (mood === 'smile') {
		ctx.beginPath();
		ctx.arc(0, y + r * 0.2, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
		ctx.lineWidth = 2.2;
		ctx.lineCap = 'round';
		ctx.strokeStyle = INK;
		ctx.stroke();
		return;
	}
	const open = mouthOpen(pose);
	ctx.beginPath();
	ctx.ellipse(0, y + r * 0.5, r * 0.34, 1.5 + open * r * 0.32, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#7a1f2b';
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.strokeStyle = INK;
	ctx.stroke();
	if (open > 0.45) {
		// A row of teeth at the top of the open mouth
		ctx.save();
		ctx.beginPath();
		ctx.ellipse(0, y + r * 0.5, r * 0.34, 1.5 + open * r * 0.32, 0, 0, Math.PI * 2);
		ctx.clip();
		ctx.fillStyle = PAPER;
		ctx.fillRect(-r * 0.34, y + r * 0.5 - 6, r * 0.68, 2.6);
		ctx.fillStyle = '#d96a76';
		ctx.beginPath();
		ctx.ellipse(0, y + r * 0.5 + 5, r * 0.16, 2, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}

/** Three hair styles, so the crowd looks like a crowd */
function drawHair(
	ctx: CanvasRenderingContext2D,
	y: number,
	r: number,
	color: string,
	variant: number
) {
	ctx.beginPath();
	if (variant % 3 === 0) {
		// Side part with a quiff
		ctx.moveTo(-r - 0.5, y - 1);
		ctx.quadraticCurveTo(-r - 1, y - r * 1.3, r * 0.5, y - r * 1.12);
		ctx.quadraticCurveTo(r * 1.05, y - r * 0.95, r + 0.5, y - 2);
		ctx.quadraticCurveTo(r * 0.6, y - r * 0.5, r * 0.2, y - r * 0.62);
		ctx.quadraticCurveTo(-r * 0.5, y - r * 0.7, -r - 0.5, y - 1);
	} else if (variant % 3 === 1) {
		// Buzz cut
		ctx.moveTo(-r, y + 1);
		ctx.quadraticCurveTo(-r * 0.9, y - r * 1.02, 0, y - r * 1.1);
		ctx.quadraticCurveTo(r * 0.9, y - r * 1.02, r, y + 1);
		ctx.quadraticCurveTo(0, y - r * 0.42, -r, y + 1);
	} else {
		// Curly
		for (let i = 0; i < 5; i++) {
			const angle = Math.PI * (1.08 + (i / 4) * 0.84);
			const cx = Math.cos(angle) * r * 0.88;
			const cy = y + Math.sin(angle) * r * 0.95;
			if (i === 0) ctx.moveTo(cx, cy);
			ctx.arc(cx, cy, r * 0.32, angle + Math.PI * 0.5, angle + Math.PI * 1.6);
		}
		ctx.closePath();
	}
	outline(ctx, color, 2.5);
	// A glint in the hair
	ctx.beginPath();
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	ctx.arc(0, y - 1, r * 0.72, Math.PI * 1.12, Math.PI * 1.4);
	ctx.stroke();
}

function drawHead(
	ctx: CanvasRenderingContext2D,
	y: number,
	r: number,
	mood: Mood,
	pose: Pose,
	hair?: string
) {
	const variant = variantOf(pose);
	ctx.save();
	if (pose.dazed) {
		ctx.translate(0, y);
		ctx.rotate(0.22);
		ctx.translate(0, -y);
	}
	// Neck
	ctx.beginPath();
	ctx.rect(-4.5, y + r * 0.8, 9, 8);
	ctx.fillStyle = SKIN_DARK;
	ctx.fill();
	// Ears
	for (const side of [-1, 1]) {
		ellipse(ctx, side * r, y + 1, 3, 4, SKIN_DARK, 2);
		ctx.beginPath();
		ctx.arc(side * r, y + 1, 1.1, 0, Math.PI * 2);
		ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
		ctx.lineWidth = 1;
		ctx.stroke();
	}
	ellipse(ctx, 0, y, r, r * 1.05, SKIN);
	// Cheeks
	if (variant % 2 === 0) {
		ctx.fillStyle = BLUSH;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(side * r * 0.55, y + r * 0.42, 3.4, 2, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	if (hair) drawHair(ctx, y, r, hair, variant);
	drawFace(ctx, y, r, mood, pose);
	if (variant % 3 === 2 && !pose.dazed) {
		// Glasses
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.4;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.arc(side * r * 0.42, y - r * 0.15, 4.2, 0, Math.PI * 2);
			ctx.stroke();
		}
		line(ctx, [-1.2, y - r * 0.15], [1.2, y - r * 0.15], 1.2);
	}
	ctx.restore();
}

function drawDazedStars(ctx: CanvasRenderingContext2D, y: number, pose: Pose) {
	for (let i = 0; i < 3; i++) {
		const angle = (pose.calm ? 0 : pose.seconds * 6) + (i * Math.PI * 2) / 3;
		const x = Math.cos(angle) * 22;
		const py = y + Math.sin(angle) * 6;
		// A little motion trail behind each star
		ctx.beginPath();
		ctx.arc(x, py, 7, angle + 1.4, angle + 2.7);
		ctx.strokeStyle = 'rgba(245, 200, 58, 0.7)';
		ctx.lineWidth = 1.4;
		ctx.stroke();
		star(ctx, x, py, 5.5, YELLOW);
	}
	// A sweat drop
	ctx.beginPath();
	ctx.moveTo(14, y + 16);
	ctx.quadraticCurveTo(17, y + 21, 14, y + 23);
	ctx.quadraticCurveTo(11, y + 21, 14, y + 16);
	ctx.fillStyle = '#8fd3f4';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.stroke();
}

function drawSpokesperson(ctx: CanvasRenderingContext2D, pose: Pose) {
	const variant = variantOf(pose);
	const suit = SUITS[variant % SUITS.length];
	const tieColor = TIES[(variant + 1) % TIES.length];
	// Suit
	roundRect(ctx, -27, -42, 54, 46, 11, suit);
	shade(ctx, 15, -42, 12, 46);
	// Shirt
	polygon(
		ctx,
		[
			[-9, -42],
			[9, -42],
			[0, -22]
		],
		PAPER,
		2
	);
	// Lapel edges
	line(ctx, [-9, -42], [-2, -30], 1.8);
	line(ctx, [9, -42], [2, -30], 1.8);
	// Tie with a knot
	polygon(
		ctx,
		[
			[-3.2, -39],
			[3.2, -39],
			[4.2, -27],
			[0, -18],
			[-4.2, -27]
		],
		tieColor,
		1.8
	);
	polygon(
		ctx,
		[
			[-3, -41],
			[3, -41],
			[2.2, -37],
			[-2.2, -37]
		],
		tieColor,
		1.5
	);
	// Pocket square and a press badge
	polygon(
		ctx,
		[
			[-23, -30],
			[-15, -30],
			[-19, -25]
		],
		PAPER,
		1.2
	);
	roundRect(ctx, 14, -35, 9, 7, 1.5, YELLOW, 1.2);
	line(ctx, [16, -32], [21, -32], 1);
	// Arm up to the microphone
	line(ctx, [21, -16], [15, -34], 6.5, INK);
	line(ctx, [21, -16], [15, -34], 4, suit);
	ellipse(ctx, 14.5, -36, 3.2, 3.2, SKIN, 1.8);
	// Microphone with a cable
	ellipse(ctx, 12.5, -42, 5, 5.4, '#9aa3ad', 2);
	ctx.beginPath();
	ctx.arc(11, -43.5, 1.5, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.fill();
	line(ctx, [16, -38], [21, -28], 1.5, '#33363b');
	drawHead(ctx, -56, 15, 'talk', pose, HAIRS[variant % HAIRS.length]);
}

function drawOfficial(ctx: CanvasRenderingContext2D, pose: Pose) {
	const variant = variantOf(pose);
	const uniform = UNIFORMS[variant % UNIFORMS.length];
	// Tunic
	roundRect(ctx, -28, -42, 56, 46, 10, uniform);
	shade(ctx, 16, -42, 12, 46);
	// Collar and belt
	polygon(
		ctx,
		[
			[-10, -42],
			[10, -42],
			[6, -35],
			[-6, -35]
		],
		'#e9dfc4',
		1.8
	);
	roundRect(ctx, -26, -16, 52, 7, 2, '#3b3a30', 1.8);
	roundRect(ctx, -4, -17, 8, 9, 1.5, YELLOW, 1.5);
	// Epaulettes
	roundRect(ctx, -30, -44, 16, 8, 3, YELLOW, 2);
	roundRect(ctx, 14, -44, 16, 8, 3, YELLOW, 2);
	// Medals
	for (const [x, y, color] of [
		[-14, -26, YELLOW],
		[-7, -24, TIE_RED],
		[0, -26, YELLOW],
		[7, -24, '#4fa8d8']
	] as const) {
		ellipse(ctx, x, y, 3.2, 3.2, color, 1.5);
	}
	roundRect(ctx, -16, -30, 32, 2.5, 1, TIE_RED, 1);
	// A folder under one arm
	ctx.save();
	ctx.rotate(-0.08);
	roundRect(ctx, -38, -24, 13, 17, 2, '#c9a66b', 1.8);
	line(ctx, [-37, -19], [-27, -19], 1);
	line(ctx, [-37, -15], [-27, -15], 1);
	ctx.restore();
	drawHead(ctx, -54, 15, 'talk', pose);
	// The peaked cap: flat top, dark band, plain badge and a shiny visor
	polygon(
		ctx,
		[
			[-15, -62],
			[-20, -77],
			[20, -77],
			[15, -62]
		],
		'#56633f',
		2.5
	);
	ellipse(ctx, 0, -77, 20, 5, '#6f7d55', 2.5);
	roundRect(ctx, -16, -69, 32, 7, 2, '#2c3320', 2);
	ellipse(ctx, 0, -66, 3.2, 3.2, YELLOW, 1.5);
	star(ctx, 0, -66, 2.1, YELLOW);
	roundRect(ctx, -15, -63, 30, 4, 2, INK, 1.5);
	// Visor glint
	ctx.beginPath();
	ctx.roundRect(-11, -62.6, 14, 1.4, 1);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
	ctx.fill();
}

function drawTalkingHead(ctx: CanvasRenderingContext2D, pose: Pose) {
	// A tiny TV set with rabbit ears; the head lives on the screen
	line(ctx, [0, -66], [-16, -80], 2.5);
	line(ctx, [0, -66], [16, -80], 2.5);
	ellipse(ctx, -16, -80, 2.8, 2.8, '#9aa3ad', 1.5);
	ellipse(ctx, 16, -80, 2.8, 2.8, '#9aa3ad', 1.5);
	// Sparkle at the antenna tip
	star(ctx, 16, -84, 2.2, YELLOW);
	// Wooden case
	roundRect(ctx, -32, -68, 64, 66, 10, '#9aa3ad');
	shade(ctx, 20, -68, 10, 66);
	roundRect(ctx, -26, -62, 52, 42, 7, '#bfe3f2', 2);

	ctx.save();
	ctx.beginPath();
	ctx.roundRect(-26, -62, 52, 42, 7);
	ctx.clip();
	roundRect(ctx, -19, -34, 38, 24, 9, '#3d4f7a', 2);
	polygon(
		ctx,
		[
			[-4, -34],
			[4, -34],
			[0, -26]
		],
		TIE_RED,
		1.5
	);
	drawHead(ctx, -44, 12, 'talk', pose, '#d8d2c4');
	ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
	for (let y = -60; y < -20; y += 6) ctx.fillRect(-26, y, 52, 1.6);
	// The screen reflection
	ctx.beginPath();
	ctx.moveTo(-24, -58);
	ctx.lineTo(-6, -58);
	ctx.lineTo(-22, -30);
	ctx.lineTo(-24, -30);
	ctx.closePath();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
	ctx.fill();
	ctx.restore();
	ctx.beginPath();
	ctx.roundRect(-26, -62, 52, 42, 7);
	ctx.lineWidth = 2;
	ctx.strokeStyle = INK;
	ctx.stroke();

	// Knobs and a speaker grille under the screen
	ellipse(ctx, -14, -11, 3.5, 3.5, TIE_RED, 1.5);
	ellipse(ctx, -4, -11, 3.5, 3.5, YELLOW, 1.5);
	line(ctx, [8, -11], [24, -11], 2);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.35)';
	for (let i = 0; i < 3; i++) ctx.fillRect(8, -16 + i * 3, 17, 1);
	// A LIVE dot on the screen corner
	ctx.beginPath();
	ctx.arc(22, -57, 2, 0, Math.PI * 2);
	ctx.fillStyle = TIE_RED;
	ctx.fill();
}

function drawJournalist(ctx: CanvasRenderingContext2D, pose: Pose) {
	const variant = variantOf(pose);
	// Friendly reporter: trench coat with a belt, a camera and a hat with a press card
	roundRect(ctx, -27, -42, 54, 46, 11, '#c9a66b');
	shade(ctx, 15, -42, 12, 46);
	polygon(
		ctx,
		[
			[-10, -42],
			[0, -26],
			[-14, -22]
		],
		'#a8864f',
		1.8
	);
	polygon(
		ctx,
		[
			[10, -42],
			[0, -26],
			[14, -22]
		],
		'#a8864f',
		1.8
	);
	roundRect(ctx, -26, -18, 52, 6, 2, '#8a6b43', 1.5);
	// Camera on a strap
	line(ctx, [-16, -40], [-7, -31], 1.5, '#33363b');
	line(ctx, [16, -40], [7, -31], 1.5, '#33363b');
	roundRect(ctx, -12, -30, 24, 16, 3, '#33363b', 2);
	ellipse(ctx, 0, -22, 5.5, 5.5, '#bfe3f2', 2);
	ctx.beginPath();
	ctx.arc(-1.5, -23.5, 1.6, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
	ctx.fill();
	roundRect(ctx, -9, -33, 8, 4, 1, '#9aa3ad', 1.5);
	// A press pass on a lanyard
	line(ctx, [-4, -42], [-2, -32], 1.2, TIE_RED);
	roundRect(ctx, -8, -33, 7, 5, 1, PAPER, 1);
	drawHead(ctx, -55, 15, 'smile', pose);
	if (variant % 2 === 1) {
		// Pen behind the ear
		line(ctx, [14, -56], [18, -50], 2, '#2f6fb0');
		polygon(
			ctx,
			[
				[18, -50],
				[20, -48],
				[17.5, -47.5]
			],
			YELLOW,
			0.8
		);
	}
	ellipse(ctx, 0, -66, 22, 5, '#8b6b43', 2.5);
	roundRect(ctx, -13, -80, 26, 16, 6, '#a07a4b', 2.5);
	roundRect(ctx, -13, -70, 26, 5, 1, '#33363b', 1.5);
	roundRect(ctx, 3, -78, 8, 9, 1, PAPER, 1.5);
	line(ctx, [5, -75], [9, -75], 1.2);
	line(ctx, [5, -72], [9, -72], 1.2);
	// Hat brim glint
	ctx.beginPath();
	ctx.ellipse(-8, -67, 6, 1.2, -0.12, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
	ctx.fill();
}

function drawAidWorker(ctx: CanvasRenderingContext2D, pose: Pose) {
	// Aid worker: hi-vis vest, a cap and a crate of bread
	const variant = variantOf(pose);
	roundRect(ctx, -27, -42, 54, 46, 11, '#5c8f9a');
	shade(ctx, 15, -42, 12, 46);
	polygon(
		ctx,
		[
			[-23, -42],
			[-9, -42],
			[-6, 4],
			[-27, 4]
		],
		'#d6e84a',
		2
	);
	polygon(
		ctx,
		[
			[23, -42],
			[9, -42],
			[6, 4],
			[27, 4]
		],
		'#d6e84a',
		2
	);
	line(ctx, [-24, -22], [-7, -22], 2, PAPER);
	line(ctx, [24, -22], [7, -22], 2, PAPER);
	// A little heart patch on the vest
	ctx.beginPath();
	ctx.moveTo(-18, -34);
	ctx.bezierCurveTo(-21, -37, -25, -34, -18, -29);
	ctx.bezierCurveTo(-11, -34, -15, -37, -18, -34);
	ctx.fillStyle = TIE_RED;
	ctx.fill();
	drawHead(ctx, -56, 15, 'smile', pose);
	// Cap
	ctx.beginPath();
	ctx.arc(0, -58, 15.5, Math.PI * 1.02, Math.PI * 1.98);
	ctx.closePath();
	outline(ctx, '#4f8a4f', 2.5);
	roundRect(ctx, -1, -64, 20, 4, 2, '#3f6f3f', 2);
	// The crate with loaves
	ellipse(ctx, -5, -24, 8, 4.5, '#d9a35a', 1.8);
	ellipse(ctx, 6, -25, 8, 4.5, '#e6b46a', 1.8);
	roundRect(ctx, -17, -20, 34, 22, 3, '#b98a50', 2.2);
	line(ctx, [-17, -12], [17, -12], 1.6);
	line(ctx, [-17, -5], [17, -5], 1.6);
	if (variant % 2 === 0) {
		// A second loaf on top
		ellipse(ctx, 1, -27, 6, 3.5, '#e6b46a', 1.5);
	}
}

/**
 * Draws one figure standing with its feet at the origin. The caller clips it to the podium, so
 * a figure that has only half risen simply shows its upper half.
 */
export function drawFigure(ctx: CanvasRenderingContext2D, kind: MoleKind, pose: Pose) {
	switch (kind) {
		case 'spokesperson':
			drawSpokesperson(ctx, pose);
			break;
		case 'official':
			drawOfficial(ctx, pose);
			break;
		case 'talkinghead':
			drawTalkingHead(ctx, pose);
			break;
		case 'journalist':
			drawJournalist(ctx, pose);
			break;
		case 'aidworker':
			drawAidWorker(ctx, pose);
			break;
	}
	if (pose.dazed) drawDazedStars(ctx, -84, pose);
}
