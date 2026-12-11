/*
 * Original cartoon silhouettes for Radar Slice, drawn with canvas paths. Every shape is centered
 * on (0, 0), faces +x and fits a circle of the given radius (a little more for fins and flames).
 * Flat fills with a thick ink outline, no faces on people, no markings of any real unit.
 * The shapes are shaded with a little panel work, and drawCutFace paints the exposed
 * cross-section of a sliced flyer so the two halves read as one clean cut.
 */
import type { FlyerKind } from './config';

export const INK = '#111111';
export const PAPER = '#ffffff';
export const SAND = '#e8e1bc';
export const FLAG_BLUE = '#4fa8d8';
export const TIE_RED = '#e5484d';
export const YELLOW = '#f5c83a';
export const MUSTARD = '#ddb93c';
export const OLIVE = '#8c9d69';
export const SLATE = '#6b7a8c';
export const STEEL = '#8fa0b3';
/** Harbor tones the backdrop reuses */
export const DEEP_BLUE = '#2f6f99';
export const HULL_RED = '#b8343a';

export interface Pose {
	/** Seconds, for flames and wing beats */
	seconds: number;
	/** Skip the flicker and flapping */
	calm: boolean;
	/** Cuts left (armoured flyers show their plating while above 1) */
	hp?: number;
}

type Point = readonly [number, number];
type Fill = string | CanvasGradient;

function outline(ctx: CanvasRenderingContext2D, fill: Fill, width = 2.5) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = width;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function polygon(ctx: CanvasRenderingContext2D, points: readonly Point[], fill: Fill) {
	ctx.beginPath();
	ctx.moveTo(points[0][0], points[0][1]);
	for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
	ctx.closePath();
	outline(ctx, fill);
}

function ellipse(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	rx: number,
	ry: number,
	fill: Fill,
	rotation = 0
) {
	ctx.beginPath();
	ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), rotation, 0, Math.PI * 2);
	outline(ctx, fill);
}

function roundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
	fill: Fill
) {
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, radius);
	outline(ctx, fill);
}

/** A soft specular highlight, drawn without an outline */
function shine(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	rx: number,
	ry: number,
	tilt = 0,
	alpha = 0.5
) {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.beginPath();
	ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), tilt, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.restore();
}

/** A thin inked panel seam along a polyline */
function seam(ctx: CanvasRenderingContext2D, points: readonly Point[], width = 1.4) {
	ctx.beginPath();
	ctx.moveTo(points[0][0], points[0][1]);
	for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
	ctx.lineWidth = width;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
}

/** A row of rivets along a line, each a dark dot with a tiny glint */
function rivets(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	dx: number,
	dy: number,
	count: number,
	size = 1.1
) {
	for (let i = 0; i < count; i++) {
		const px = x + dx * i;
		const py = y + dy * i;
		ctx.beginPath();
		ctx.arc(px, py, size, 0, Math.PI * 2);
		ctx.fillStyle = INK;
		ctx.fill();
		ctx.beginPath();
		ctx.arc(px - size * 0.3, py - size * 0.3, size * 0.42, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
	}
}

/** A little four-point sparkle */
function twinkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string) {
	ctx.beginPath();
	ctx.moveTo(x, y - size);
	ctx.quadraticCurveTo(x + size * 0.18, y - size * 0.18, x + size, y);
	ctx.quadraticCurveTo(x + size * 0.18, y + size * 0.18, x, y + size);
	ctx.quadraticCurveTo(x - size * 0.18, y + size * 0.18, x - size, y);
	ctx.quadraticCurveTo(x - size * 0.18, y - size * 0.18, x, y - size);
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
}

/** A little exhaust flame behind a missile, pointing to -x from (x, 0) */
function flame(ctx: CanvasRenderingContext2D, x: number, length: number, pose: Pose) {
	const flicker = pose.calm ? 1 : 0.8 + 0.25 * Math.sin(pose.seconds * 38);
	const long = length * flicker;
	ctx.beginPath();
	ctx.moveTo(x, -length * 0.3);
	ctx.quadraticCurveTo(x - long * 0.6, -length * 0.35, x - long, 0);
	ctx.quadraticCurveTo(x - long * 0.6, length * 0.35, x, length * 0.3);
	ctx.closePath();
	outline(ctx, YELLOW, 2);
	// An orange inner flame and a hot white core
	ctx.beginPath();
	ctx.moveTo(x, -length * 0.2);
	ctx.quadraticCurveTo(x - long * 0.42, -length * 0.2, x - long * 0.68, 0);
	ctx.quadraticCurveTo(x - long * 0.42, length * 0.2, x, length * 0.2);
	ctx.closePath();
	ctx.fillStyle = '#ff9f43';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(x, -length * 0.1);
	ctx.lineTo(x - long * 0.36, 0);
	ctx.lineTo(x, length * 0.1);
	ctx.closePath();
	ctx.fillStyle = PAPER;
	ctx.fill();
}

/** Zircon: a slim, fast, dark needle with four small fins and a glass canopy */
function zircon(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	flame(ctx, -r * 0.95, r * 1.1, pose);
	for (const side of [-1, 1]) {
		polygon(
			ctx,
			[
				[-r * 0.95, side * r * 0.25],
				[-r * 1.05, side * r * 0.85],
				[-r * 0.4, side * r * 0.25]
			],
			TIE_RED
		);
		seam(
			ctx,
			[
				[-r * 0.82, side * r * 0.4],
				[-r * 0.95, side * r * 0.68]
			],
			Math.max(0.8, r * 0.05)
		);
		rivets(ctx, -r * 0.88, side * r * 0.46, 0, side * r * 0.1, 2, Math.max(0.6, r * 0.03));
	}
	const body = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.3);
	body.addColorStop(0, '#b8c5d1');
	body.addColorStop(0.5, SLATE);
	body.addColorStop(1, '#46525f');
	ctx.beginPath();
	ctx.moveTo(-r, -r * 0.27);
	ctx.lineTo(r * 0.3, -r * 0.27);
	ctx.quadraticCurveTo(r * 0.8, -r * 0.2, r * 1.15, 0);
	ctx.quadraticCurveTo(r * 0.8, r * 0.2, r * 0.3, r * 0.27);
	ctx.lineTo(-r, r * 0.27);
	ctx.closePath();
	outline(ctx, body);
	polygon(
		ctx,
		[
			[r * 0.72, -r * 0.14],
			[r * 1.15, 0],
			[r * 0.72, r * 0.14]
		],
		TIE_RED
	);
	// Canopy with a glassy shine
	ellipse(ctx, r * 0.02, -r * 0.06, r * 0.2, r * 0.1, PAPER);
	ctx.beginPath();
	ctx.ellipse(r * 0.02, -r * 0.06, r * 0.13, r * 0.055, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#9fd3ee';
	ctx.fill();
	shine(ctx, r * 0.06, -r * 0.09, r * 0.05, r * 0.022, -0.2, 0.9);
	seam(
		ctx,
		[
			[-r * 0.2, -r * 0.27],
			[-r * 0.2, r * 0.27]
		],
		Math.max(0.8, r * 0.04)
	);
	seam(
		ctx,
		[
			[-r * 0.6, -r * 0.27],
			[-r * 0.6, r * 0.27]
		],
		Math.max(0.8, r * 0.04)
	);
	rivets(ctx, -r * 0.82, -r * 0.12, 0, r * 0.24, 2, Math.max(0.6, r * 0.032));
}

/** Kinzhal: a chunky body with big swept wings and a yellow band */
function kinzhal(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	flame(ctx, -r * 0.95, r, pose);
	for (const side of [-1, 1]) {
		const wing = ctx.createLinearGradient(0, side * r * 0.3, 0, side * r * 1.05);
		wing.addColorStop(0, '#b5c08f');
		wing.addColorStop(1, '#6f7f4f');
		polygon(
			ctx,
			[
				[r * 0.1, side * r * 0.3],
				[-r * 0.75, side * r * 1.05],
				[-r * 0.3, side * r * 0.3]
			],
			wing
		);
		seam(
			ctx,
			[
				[-r * 0.05, side * r * 0.4],
				[-r * 0.55, side * r * 0.82]
			],
			Math.max(0.8, r * 0.045)
		);
		rivets(ctx, -r * 0.18, side * r * 0.44, -r * 0.1, side * r * 0.1, 3, Math.max(0.55, r * 0.028));
	}
	const body = ctx.createLinearGradient(0, -r * 0.34, 0, r * 0.34);
	body.addColorStop(0, '#c9d3ab');
	body.addColorStop(1, '#78865a');
	ctx.beginPath();
	ctx.moveTo(-r, -r * 0.34);
	ctx.lineTo(r * 0.35, -r * 0.34);
	ctx.quadraticCurveTo(r * 0.85, -r * 0.3, r * 1.1, 0);
	ctx.quadraticCurveTo(r * 0.85, r * 0.3, r * 0.35, r * 0.34);
	ctx.lineTo(-r, r * 0.34);
	ctx.closePath();
	outline(ctx, body);
	roundRect(ctx, r * 0.05, -r * 0.34, r * 0.2, r * 0.68, 0, YELLOW);
	seam(
		ctx,
		[
			[-r * 0.45, -r * 0.34],
			[-r * 0.45, r * 0.34]
		],
		Math.max(0.8, r * 0.04)
	);
	rivets(ctx, -r * 0.7, -r * 0.18, 0, r * 0.36, 2, Math.max(0.55, r * 0.028));
	polygon(
		ctx,
		[
			[r * 0.8, -r * 0.2],
			[r * 1.1, 0],
			[r * 0.8, r * 0.2]
		],
		TIE_RED
	);
	shine(ctx, -r * 0.1, -r * 0.24, r * 0.42, r * 0.05, 0, 0.35);
}

/** Geran: a cartoon delta-wing drone with a pusher propeller */
function geran(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	const blade = pose.calm ? 0.9 : Math.abs(Math.sin(pose.seconds * 45)) * 0.9 + 0.1;
	// The prop disc blurs into a faint ellipse while it spins
	ctx.save();
	ctx.globalAlpha = pose.calm ? 0.35 : 0.22;
	ctx.beginPath();
	ctx.ellipse(-r, 0, r * 0.09, r * blade * 0.8, 0, 0, Math.PI * 2);
	ctx.fillStyle = SLATE;
	ctx.fill();
	ctx.restore();
	ctx.beginPath();
	ctx.moveTo(-r, -r * blade * 0.7);
	ctx.lineTo(-r, r * blade * 0.7);
	ctx.lineWidth = 3;
	ctx.strokeStyle = INK;
	ctx.stroke();
	const wing = ctx.createLinearGradient(-r * 0.8, 0, r * 1.05, 0);
	wing.addColorStop(0, '#d9cd94');
	wing.addColorStop(1, '#f7f0cf');
	polygon(
		ctx,
		[
			[r * 1.05, 0],
			[-r * 0.8, -r * 0.95],
			[-r * 0.55, 0],
			[-r * 0.8, r * 0.95]
		],
		wing
	);
	seam(
		ctx,
		[
			[-r * 0.68, -r * 0.62],
			[r * 0.4, -r * 0.18]
		],
		Math.max(0.8, r * 0.045)
	);
	seam(
		ctx,
		[
			[-r * 0.68, r * 0.62],
			[r * 0.4, r * 0.18]
		],
		Math.max(0.8, r * 0.045)
	);
	for (const side of [-1, 1]) {
		polygon(
			ctx,
			[
				[-r * 0.65, side * r * 0.62],
				[-r * 0.95, side * r * 0.95],
				[-r * 0.8, side * r * 0.5]
			],
			TIE_RED
		);
	}
	ellipse(ctx, r * 0.1, 0, r * 0.55, r * 0.17, '#f4ecc8');
	ellipse(ctx, r * 0.34, 0, r * 0.2, r * 0.13, '#9fd3ee');
	shine(ctx, r * 0.38, -r * 0.04, r * 0.07, r * 0.04, -0.2, 0.8);
	ctx.beginPath();
	ctx.arc(r * 0.55, 0, r * 0.07, 0, Math.PI * 2);
	ctx.fillStyle = INK;
	ctx.fill();
	// A little antenna under the nose
	seam(
		ctx,
		[
			[r * 0.7, 0],
			[r * 0.95, r * 0.12]
		],
		Math.max(0.6, r * 0.035)
	);
}

/** Kalibr: a long cylinder with a rounded nose, white bands and stubby wings */
function kalibr(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	flame(ctx, -r, r * 0.95, pose);
	for (const side of [-1, 1]) {
		polygon(
			ctx,
			[
				[-r * 0.1, side * r * 0.3],
				[-r * 0.5, side * r * 0.8],
				[-r * 0.7, side * r * 0.3]
			],
			STEEL
		);
		seam(
			ctx,
			[
				[-r * 0.2, side * r * 0.36],
				[-r * 0.45, side * r * 0.62]
			],
			Math.max(0.7, r * 0.04)
		);
	}
	const body = ctx.createLinearGradient(0, -r * 0.3, 0, r * 0.3);
	body.addColorStop(0, '#a9c4d8');
	body.addColorStop(1, '#3f6f93');
	ctx.beginPath();
	ctx.moveTo(-r, -r * 0.3);
	ctx.lineTo(r * 0.55, -r * 0.3);
	ctx.quadraticCurveTo(r * 1.15, -r * 0.28, r * 1.15, 0);
	ctx.quadraticCurveTo(r * 1.15, r * 0.28, r * 0.55, r * 0.3);
	ctx.lineTo(-r, r * 0.3);
	ctx.closePath();
	outline(ctx, body);
	roundRect(ctx, r * 0.15, -r * 0.3, r * 0.18, r * 0.6, 0, PAPER);
	roundRect(ctx, -r * 0.55, -r * 0.3, r * 0.1, r * 0.6, 0, PAPER);
	seam(
		ctx,
		[
			[-r * 0.72, -r * 0.3],
			[-r * 0.72, r * 0.3]
		],
		Math.max(0.8, r * 0.04)
	);
	rivets(ctx, -r * 0.4, -r * 0.16, 0, r * 0.32, 2, Math.max(0.55, r * 0.028));
	// A small yellow chevron on the nose
	polygon(
		ctx,
		[
			[r * 0.78, -r * 0.1],
			[r * 0.94, 0],
			[r * 0.78, r * 0.1]
		],
		YELLOW
	);
	shine(ctx, -r * 0.2, -r * 0.22, r * 0.5, r * 0.045, 0, 0.4);
}

/** Friendly tanker: a blue hull, two white tanks, a bridge and a yellow funnel */
function tanker(ctx: CanvasRenderingContext2D, r: number) {
	// Hull with a red waterline
	polygon(
		ctx,
		[
			[-r * 1.05, -r * 0.1],
			[r * 1.05, -r * 0.1],
			[r * 0.8, r * 0.5],
			[-r * 0.85, r * 0.5]
		],
		FLAG_BLUE
	);
	ctx.beginPath();
	ctx.moveTo(-r * 0.9, r * 0.28);
	ctx.lineTo(r * 0.92, r * 0.28);
	ctx.lineWidth = Math.max(2, r * 0.1);
	ctx.strokeStyle = HULL_RED;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-r * 0.98, r * 0.12);
	ctx.lineTo(r * 0.98, r * 0.12);
	ctx.lineWidth = Math.max(1, r * 0.04);
	ctx.strokeStyle = PAPER;
	ctx.stroke();
	// Cargo tanks with bands
	for (const x of [-0.8, -0.3]) {
		roundRect(ctx, r * x, -r * 0.5, r * 0.45, r * 0.4, r * 0.16, PAPER);
		seam(
			ctx,
			[
				[r * (x + 0.22), -r * 0.5],
				[r * (x + 0.22), -r * 0.1]
			],
			Math.max(0.7, r * 0.035)
		);
	}
	// Bridge with lit windows
	roundRect(ctx, r * 0.3, -r * 0.75, r * 0.5, r * 0.65, r * 0.06, SAND);
	roundRect(ctx, r * 0.4, -r * 0.62, r * 0.3, r * 0.14, 0, FLAG_BLUE);
	for (const x of [0.36, 0.44, 0.52, 0.6]) {
		ctx.fillStyle = YELLOW;
		ctx.fillRect(r * x, -r * 0.42, r * 0.05, r * 0.07);
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.strokeRect(r * 0.34, -r * 0.44, r * 0.32, r * 0.11);
	// Funnel with a black cap and a puff of smoke
	roundRect(ctx, r * 0.4, -r * 1.0, r * 0.14, r * 0.28, 0, YELLOW);
	ctx.fillStyle = INK;
	ctx.fillRect(r * 0.38, -r * 1.02, r * 0.18, r * 0.06);
	ctx.save();
	ctx.globalAlpha = 0.5;
	ctx.beginPath();
	ctx.arc(r * 0.6, -r * 1.15, r * 0.1, 0, Math.PI * 2);
	ctx.arc(r * 0.72, -r * 1.27, r * 0.13, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.restore();
	// Railing posts and a pennant
	for (let i = 0; i < 6; i++) {
		ctx.beginPath();
		ctx.moveTo(-r * 0.85 + i * r * 0.27, -r * 0.1);
		ctx.lineTo(-r * 0.85 + i * r * 0.27, -r * 0.2);
		ctx.lineWidth = 1;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
	polygon(
		ctx,
		[
			[r * 0.78, -r * 0.75],
			[r * 1.0, -r * 0.68],
			[r * 0.78, -r * 0.6]
		],
		TIE_RED
	);
	shine(ctx, -r * 0.2, r * 0.06, r * 0.5, r * 0.035, 0, 0.4);
}

/** Party balloon with stripes, a shine, a knot and a curly string */
function balloonPath(ctx: CanvasRenderingContext2D, r: number) {
	ctx.beginPath();
	ctx.moveTo(0, r * 0.92);
	ctx.bezierCurveTo(r * 1.1, r * 0.5, r * 1.0, -r * 1.0, 0, -r * 1.0);
	ctx.bezierCurveTo(-r * 1.0, -r * 1.0, -r * 1.1, r * 0.5, 0, r * 0.92);
	ctx.closePath();
}

function balloon(ctx: CanvasRenderingContext2D, r: number) {
	ctx.beginPath();
	ctx.moveTo(0, r * 1.0);
	ctx.bezierCurveTo(r * 0.4, r * 1.3, -r * 0.4, r * 1.5, 0, r * 1.9);
	ctx.lineWidth = 2;
	ctx.strokeStyle = INK;
	ctx.stroke();
	polygon(
		ctx,
		[
			[0, r * 0.88],
			[-r * 0.16, r * 1.1],
			[r * 0.16, r * 1.1]
		],
		TIE_RED
	);
	// Striped rubber, clipped to the balloon
	ctx.save();
	balloonPath(ctx, r);
	ctx.clip();
	ctx.fillStyle = '#ff7b7f';
	ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
	ctx.fillStyle = '#e5484d';
	for (const x of [-0.7, -0.2, 0.3, 0.8]) {
		ctx.beginPath();
		ctx.ellipse(r * x, 0, r * 0.14, r * 1.2, 0.1, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
	balloonPath(ctx, r);
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	shine(ctx, -r * 0.35, -r * 0.4, r * 0.14, r * 0.3, 0.5, 0.85);
	twinkle(ctx, r * 0.4, -r * 0.5, r * 0.12, 'rgba(255,255,255,0.75)');
}

/** Gull: a white body with a yellow beak and flapping M-shaped wings */
function gull(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	const flap = pose.calm ? 0.5 : 0.5 + 0.5 * Math.sin(pose.seconds * 14);
	const lift = -r * (0.15 + flap * 0.95);
	ctx.beginPath();
	ctx.moveTo(-r * 0.2, -r * 0.1);
	ctx.quadraticCurveTo(-r * 0.5, lift, -r * 1.0, lift * 0.8 + r * 0.1);
	ctx.quadraticCurveTo(-r * 0.4, lift * 0.35, r * 0.2, -r * 0.05);
	ctx.closePath();
	outline(ctx, '#dfe9f0');
	// Wing tip feathers
	seam(
		ctx,
		[
			[-r * 0.55, lift * 0.7],
			[-r * 0.92, lift * 0.72 + r * 0.08]
		],
		Math.max(0.7, r * 0.04)
	);
	seam(
		ctx,
		[
			[-r * 0.5, lift * 0.55],
			[-r * 0.82, lift * 0.55 + r * 0.08]
		],
		Math.max(0.7, r * 0.04)
	);
	ellipse(ctx, 0, 0, r * 0.7, r * 0.3, PAPER);
	ellipse(ctx, r * 0.6, -r * 0.12, r * 0.24, r * 0.22, PAPER);
	polygon(
		ctx,
		[
			[r * 0.8, -r * 0.18],
			[r * 1.1, -r * 0.08],
			[r * 0.8, -r * 0.02]
		],
		YELLOW
	);
	ctx.beginPath();
	ctx.arc(r * 0.64, -r * 0.16, r * 0.05, 0, Math.PI * 2);
	ctx.fillStyle = INK;
	ctx.fill();
	polygon(
		ctx,
		[
			[-r * 0.6, -r * 0.05],
			[-r * 1.05, -r * 0.2],
			[-r * 1.0, r * 0.12]
		],
		'#dfe9f0'
	);
	shine(ctx, r * 0.5, -r * 0.24, r * 0.09, r * 0.05, -0.3, 0.8);
}

/** Iskander: a heavy missile in steel plating that cracks open after the first cut */
function iskander(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	kinzhal(ctx, r * 0.95, pose);
	const armoured = (pose.hp ?? 2) > 1;
	if (armoured) {
		const plate = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.5);
		plate.addColorStop(0, '#b6c3d0');
		plate.addColorStop(0.5, STEEL);
		plate.addColorStop(1, '#5d6a78');
		roundRect(ctx, -r * 0.55, -r * 0.5, r * 1.3, r * 1.0, r * 0.2, plate);
		// Hazard stripes across the plating
		ctx.save();
		ctx.beginPath();
		ctx.roundRect(-r * 0.55, -r * 0.5, r * 1.3, r * 1.0, r * 0.2);
		ctx.clip();
		ctx.globalAlpha = 0.55;
		ctx.fillStyle = YELLOW;
		for (let i = -3; i < 6; i++) {
			ctx.beginPath();
			ctx.moveTo(-r * 0.55 + i * r * 0.24, -r * 0.5);
			ctx.lineTo(-r * 0.43 + i * r * 0.24, -r * 0.5);
			ctx.lineTo(-r * 0.67 + i * r * 0.24, r * 0.5);
			ctx.lineTo(-r * 0.79 + i * r * 0.24, r * 0.5);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
		for (const x of [-0.35, 0.05, 0.45]) {
			ctx.beginPath();
			ctx.arc(r * x, -r * 0.28, r * 0.07, 0, Math.PI * 2);
			outline(ctx, '#4b5563', 1.5);
		}
		rivets(ctx, -r * 0.4, r * 0.32, r * 0.4, 0, 3, Math.max(0.7, r * 0.035));
	} else {
		// Plating torn off: jagged scraps, a dent and a hot spark
		polygon(
			ctx,
			[
				[-r * 0.4, -r * 0.45],
				[-r * 0.1, -r * 0.2],
				[r * 0.2, -r * 0.5],
				[r * 0.5, -r * 0.25]
			],
			STEEL
		);
		ctx.beginPath();
		ctx.moveTo(-r * 0.2, r * 0.1);
		ctx.lineTo(r * 0.05, r * 0.3);
		ctx.lineTo(r * 0.3, r * 0.05);
		ctx.lineWidth = 2;
		ctx.strokeStyle = INK;
		ctx.stroke();
		twinkle(ctx, r * 0.12, -r * 0.08, r * 0.1, YELLOW);
	}
}

/** Cluster: a kalibr body with a yellow band of little bomblets */
function cluster(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	kalibr(ctx, r, pose);
	for (const x of [-0.25, 0.05, 0.35]) {
		ctx.beginPath();
		ctx.arc(r * x, 0, r * 0.15, 0, Math.PI * 2);
		outline(ctx, YELLOW, 2);
		ctx.beginPath();
		ctx.arc(r * x - r * 0.04, -r * 0.04, r * 0.05, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
	}
}

/** Bomblet: a small dart that came out of a cluster */
function bomblet(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	flame(ctx, -r * 0.9, r * 0.9, pose);
	polygon(
		ctx,
		[
			[-r, -r * 0.55],
			[-r * 1.15, 0],
			[-r, r * 0.55]
		],
		STEEL
	);
	ctx.beginPath();
	ctx.moveTo(-r, -r * 0.45);
	ctx.lineTo(r * 0.3, -r * 0.45);
	ctx.quadraticCurveTo(r * 1.2, -r * 0.4, r * 1.2, 0);
	ctx.quadraticCurveTo(r * 1.2, r * 0.4, r * 0.3, r * 0.45);
	ctx.lineTo(-r, r * 0.45);
	ctx.closePath();
	outline(ctx, YELLOW);
	roundRect(ctx, -r * 0.1, -r * 0.45, r * 0.25, r * 0.9, 0, TIE_RED);
	seam(
		ctx,
		[
			[r * 0.5, -r * 0.45],
			[r * 0.5, r * 0.45]
		],
		Math.max(0.7, r * 0.04)
	);
	shine(ctx, r * 0.55, -r * 0.2, r * 0.18, r * 0.06, 0, 0.5);
}

/** Sea mine: a dark ball with spikes and a blinking red light, clearly not friendly */
function mine(ctx: CanvasRenderingContext2D, r: number, pose: Pose) {
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * Math.PI * 2;
		ctx.save();
		ctx.rotate(angle);
		polygon(
			ctx,
			[
				[r * 0.7, -r * 0.2],
				[r * 1.15, 0],
				[r * 0.7, r * 0.2]
			],
			STEEL
		);
		seam(
			ctx,
			[
				[r * 0.85, -r * 0.06],
				[r * 1.02, 0]
			],
			Math.max(0.6, r * 0.03)
		);
		ctx.restore();
	}
	const ball = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 0.9);
	ball.addColorStop(0, '#59636f');
	ball.addColorStop(1, '#242a31');
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
	outline(ctx, ball);
	// Barnacles and a seam around the belly
	ctx.beginPath();
	ctx.ellipse(0, r * 0.18, r * 0.6, r * 0.3, 0, 0, Math.PI);
	ctx.lineWidth = Math.max(0.7, r * 0.04);
	ctx.strokeStyle = 'rgba(0,0,0,0.45)';
	ctx.stroke();
	for (const [x, y, size] of [
		[-0.45, 0.3, 0.08],
		[-0.2, 0.5, 0.06],
		[0.3, 0.42, 0.09],
		[0.5, 0.1, 0.05]
	]) {
		ctx.beginPath();
		ctx.arc(r * x, r * y, r * size, 0, Math.PI * 2);
		ctx.fillStyle = '#7c8794';
		ctx.fill();
	}
	shine(ctx, -r * 0.32, -r * 0.36, r * 0.22, r * 0.14, -0.5, 0.28);
	const lit = pose.calm || Math.sin(pose.seconds * 8) > 0;
	if (lit) {
		const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.62);
		glow.addColorStop(0, 'rgba(229,72,77,0.55)');
		glow.addColorStop(1, 'rgba(229,72,77,0)');
		ctx.beginPath();
		ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
		ctx.fillStyle = glow;
		ctx.fill();
	}
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
	outline(ctx, lit ? TIE_RED : '#7a2a2d', 2);
	shine(ctx, -r * 0.05, -r * 0.05, r * 0.07, r * 0.045, 0, lit ? 0.8 : 0.3);
}

/** Focus pickup: a stopwatch, because it slows time */
function focus(ctx: CanvasRenderingContext2D, r: number) {
	roundRect(ctx, -r * 0.18, -r * 1.12, r * 0.36, r * 0.22, r * 0.05, STEEL);
	roundRect(ctx, r * 0.5, -r * 0.7, r * 0.22, r * 0.16, r * 0.04, STEEL);
	const glass = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 0.9);
	glass.addColorStop(0, '#cfeaff');
	glass.addColorStop(1, FLAG_BLUE);
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
	outline(ctx, glass);
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
	outline(ctx, PAPER, 2);
	// Ticks around the dial
	for (let i = 0; i < 12; i++) {
		const angle = (i / 12) * Math.PI * 2;
		const inner = i % 3 === 0 ? r * 0.4 : r * 0.48;
		ctx.beginPath();
		ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
		ctx.lineTo(Math.cos(angle) * r * 0.56, Math.sin(angle) * r * 0.56);
		ctx.lineWidth = i % 3 === 0 ? 1.6 : 0.9;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.lineTo(0, -r * 0.5);
	ctx.moveTo(0, 0);
	ctx.lineTo(r * 0.3, r * 0.15);
	ctx.lineWidth = 2.5;
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.06, 0, Math.PI * 2);
	ctx.fillStyle = TIE_RED;
	ctx.fill();
	shine(ctx, -r * 0.32, -r * 0.42, r * 0.24, r * 0.1, -0.6, 0.7);
}

/** Repair pickup: a heart on a life ring */
function repair(ctx: CanvasRenderingContext2D, r: number) {
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
	outline(ctx, PAPER);
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
	ctx.setLineDash([r * 0.5, r * 0.5]);
	ctx.lineWidth = 5;
	ctx.strokeStyle = TIE_RED;
	ctx.stroke();
	ctx.setLineDash([]);
	// Rope loops between the red segments
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
	ctx.lineWidth = 1.2;
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(0, r * 0.5);
	ctx.bezierCurveTo(-r * 0.85, -r * 0.05, -r * 0.4, -r * 0.65, 0, -r * 0.2);
	ctx.bezierCurveTo(r * 0.4, -r * 0.65, r * 0.85, -r * 0.05, 0, r * 0.5);
	ctx.closePath();
	outline(ctx, TIE_RED, 2);
	shine(ctx, -r * 0.22, -r * 0.18, r * 0.16, r * 0.08, -0.5, 0.7);
	shine(ctx, -r * 0.62, -r * 0.55, r * 0.14, r * 0.06, -0.7, 0.5);
}

/** Draws one flyer silhouette at the origin, nose along +x */
export function drawSilhouette(
	ctx: CanvasRenderingContext2D,
	kind: FlyerKind,
	r: number,
	pose: Pose
) {
	ctx.save();
	switch (kind) {
		case 'zircon':
			zircon(ctx, r, pose);
			break;
		case 'kinzhal':
			kinzhal(ctx, r, pose);
			break;
		case 'geran':
			geran(ctx, r, pose);
			break;
		case 'kalibr':
			kalibr(ctx, r, pose);
			break;
		case 'iskander':
			iskander(ctx, r, pose);
			break;
		case 'cluster':
			cluster(ctx, r, pose);
			break;
		case 'bomblet':
			bomblet(ctx, r, pose);
			break;
		case 'mine':
			mine(ctx, r, pose);
			break;
		case 'focus':
			focus(ctx, r);
			break;
		case 'repair':
			repair(ctx, r);
			break;
		case 'tanker':
			tanker(ctx, r);
			break;
		case 'balloon':
			balloon(ctx, r);
			break;
		case 'gull':
			gull(ctx, r, pose);
			break;
	}
	ctx.restore();
}

interface CutFace {
	rim: string;
	flesh: string;
	core: string;
}

const CUT_FACES: Record<FlyerKind, CutFace> = {
	zircon: { rim: '#c9d6e2', flesh: '#4b5865', core: YELLOW },
	kinzhal: { rim: '#cdd6b5', flesh: '#67744a', core: YELLOW },
	geran: { rim: '#f4ecc8', flesh: '#a8975e', core: TIE_RED },
	kalibr: { rim: '#b9d2e4', flesh: '#37617f', core: YELLOW },
	iskander: { rim: STEEL, flesh: '#39424d', core: TIE_RED },
	cluster: { rim: '#b9d2e4', flesh: '#37617f', core: YELLOW },
	bomblet: { rim: '#ffe9a3', flesh: '#b58a1f', core: TIE_RED },
	mine: { rim: '#8c98a5', flesh: '#2c333c', core: TIE_RED },
	focus: { rim: PAPER, flesh: FLAG_BLUE, core: YELLOW },
	repair: { rim: PAPER, flesh: TIE_RED, core: PAPER },
	tanker: { rim: PAPER, flesh: FLAG_BLUE, core: YELLOW },
	balloon: { rim: '#ff9a9d', flesh: '#c93a3f', core: PAPER },
	gull: { rim: PAPER, flesh: '#cfdbe4', core: YELLOW }
};

/**
 * The exposed cross-section of a sliced flyer, drawn along the cut line (the local x axis):
 * an inked rim, a fleshy inner ring and a bright core, so a cut reads as a real cut.
 */
export function drawCutFace(ctx: CanvasRenderingContext2D, kind: FlyerKind, r: number) {
	const face = CUT_FACES[kind];
	const rx = r * 0.92;
	const ry = Math.max(2.5, r * 0.2);
	ctx.save();
	ctx.beginPath();
	ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
	ctx.fillStyle = face.rim;
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(0, 0, rx * 0.72, ry * 0.55, 0, 0, Math.PI * 2);
	ctx.fillStyle = face.flesh;
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(0, 0, rx * 0.3, ry * 0.3, 0, 0, Math.PI * 2);
	ctx.fillStyle = face.core;
	ctx.fill();
	// A wet glint along the top lip of the cut
	ctx.globalAlpha = 0.65;
	ctx.beginPath();
	ctx.ellipse(-rx * 0.15, -ry * 0.55, rx * 0.5, Math.max(0.6, ry * 0.12), -0.04, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.restore();
}
