/*
 * Draws the Grove world on a canvas: the chip regions on one big map, the cards growing there,
 * the player walking between them, Jensen's jacket when it drifts in, and the weather and
 * day/night light over it all. Everything is in world units, shifted by the camera; only the
 * weather layer works in screen space.
 */
import {
	RARITY_SPECS,
	cardById,
	mutationById,
	regionById,
	vramAt,
	type CardType,
	type RegionId
} from './cards.js';
import { HIDDEN_GLIMMER, HIDDEN_REACH, HIDDEN_THINGS, type HiddenId } from './hidden.js';
import type { NpcId } from './quests.js';
import type { UpgradeKind } from './state.js';
import {
	NPC_SPOTS,
	PORTALS,
	REGION_AREAS,
	SITES,
	TERRAIN,
	NATURE_CELL,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	darknessOf,
	gearOf,
	natureInCell,
	phaseOf,
	terrainAt,
	type CaveProp,
	type SiteKind,
	type Terrain,
	type Underground,
	type WorldSpawn,
	type WorldState
} from './world.js';

const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";
const INK = '#111111';

export interface GroveLook {
	shirt: string;
	skin: string;
	hair: string;
}

/** A friend walking the shared grove: where they are drawn and where they were last seen */
export interface GroveFriendMarker extends GroveLook {
	id: string;
	name: string;
	x: number;
	y: number;
	targetX: number;
	targetY: number;
	moving: boolean;
}

export interface GroveArt {
	/** Jensen's floating jacket, once loaded */
	jacket: CanvasImageSource | null;
	regionName: (region: RegionId) => string;
	siteName: (kind: SiteKind) => string;
	look: GroveLook;
	friends: readonly GroveFriendMarker[];
	/** How far the player's lamp reaches, so the dark matches what can be found */
	lightRadius: number;
	/** Whether a town's portal is open to travel to */
	portalOpen: (region: RegionId) => boolean;
	/** A techbro's portrait once loaded, their name, and what hangs over their head */
	npcImage: (id: NpcId) => CanvasImageSource | null;
	npcName: (id: NpcId) => string;
	npcMark: (id: NpcId) => 'offer' | 'ready' | null;
	/** Lost things already picked up, which stay hidden */
	found: readonly HiddenId[];
	/** What the exit marker underground is called */
	caveExit: () => string;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps a drifting value inside a span, even when it goes negative */
const wrap = (value: number, span: number) => ((value % span) + span) % span;

/** Where the camera is: follows the player and never shows past the map */
export function cameraOf(world: WorldState, view: { width: number; height: number }) {
	const width =
		world.layer === 'underground' && world.underground ? world.underground.width : WORLD_WIDTH;
	const height =
		world.layer === 'underground' && world.underground ? world.underground.height : WORLD_HEIGHT;
	const x =
		view.width >= width
			? (width - view.width) / 2
			: clamp(world.player.x - view.width / 2, 0, width - view.width);
	const y =
		view.height >= height
			? (height - view.height) / 2
			: clamp(world.player.y - view.height / 2, 0, height - view.height);
	return { x, y };
}

/** Whether a world point, with some padding, is on screen */
function onScreen(
	x: number,
	y: number,
	pad: number,
	cam: { x: number; y: number },
	view: { width: number; height: number }
): boolean {
	return (
		x + pad >= cam.x &&
		x - pad <= cam.x + view.width &&
		y + pad >= cam.y &&
		y - pad <= cam.y + view.height
	);
}

function rounded(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number
) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, r);
}

/** The ground, with a faint survey grid so walking reads as movement */
function drawGround(
	ctx: CanvasRenderingContext2D,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	// Beyond the map: a darker edge, then the map itself over it
	const left = Math.max(cam.x, 0);
	const top = Math.max(cam.y, 0);
	const right = Math.min(cam.x + view.width, WORLD_WIDTH);
	const bottom = Math.min(cam.y + view.height, WORLD_HEIGHT);
	// Fully inside the map, one fill is enough
	if (left > cam.x || top > cam.y || right < cam.x + view.width || bottom < cam.y + view.height) {
		ctx.fillStyle = '#7a845c';
		ctx.fillRect(cam.x, cam.y, view.width, view.height);
	}
	ctx.fillStyle = '#c9d29a';
	ctx.fillRect(left, top, right - left, bottom - top);

	ctx.strokeStyle = 'rgba(17,17,17,0.08)';
	ctx.lineWidth = 1;
	const step = 80;
	const fromX = Math.floor(cam.x / step) * step;
	const fromY = Math.floor(cam.y / step) * step;
	ctx.beginPath();
	for (let x = fromX; x < cam.x + view.width; x += step) {
		ctx.moveTo(x, cam.y);
		ctx.lineTo(x, cam.y + view.height);
	}
	for (let y = fromY; y < cam.y + view.height; y += step) {
		ctx.moveTo(cam.x, y);
		ctx.lineTo(cam.x + view.width, y);
	}
	ctx.stroke();
}

/** The chip traces under a town's clearing, like the ground itself is a circuit board */
function drawCircuitGround(
	ctx: CanvasRenderingContext2D,
	area: { x: number; y: number; radius: number }
) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(area.x, area.y, area.radius - 10, 0, Math.PI * 2);
	ctx.clip();
	ctx.strokeStyle = 'rgba(17,17,17,0.13)';
	ctx.lineWidth = 2;
	for (let i = 0; i < 7; i++) {
		const angle = (i / 7) * Math.PI * 2 + 0.4;
		const fromX = area.x + Math.cos(angle) * area.radius * 0.22;
		const fromY = area.y + Math.sin(angle) * area.radius * 0.22;
		const toX = area.x + Math.cos(angle) * area.radius * 0.86;
		const toY = area.y + Math.sin(angle) * area.radius * 0.86;
		const midX = (fromX + toX) / 2;
		ctx.beginPath();
		ctx.moveTo(fromX, fromY);
		ctx.lineTo(midX, fromY);
		ctx.lineTo(toX, toY);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(fromX, fromY, 4, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(toX, toY, 2.5, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(17,17,17,0.16)';
		ctx.fill();
	}
	ctx.restore();
}

/** The regions as coloured clearings with a sign and a little skyline */
function drawRegions(
	ctx: CanvasRenderingContext2D,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const area of REGION_AREAS) {
		// Skip what is off screen
		if (
			area.x + area.radius < cam.x ||
			area.x - area.radius > cam.x + view.width ||
			area.y + area.radius < cam.y ||
			area.y - area.radius > cam.y + view.height
		)
			continue;

		ctx.save();
		ctx.beginPath();
		ctx.arc(area.x, area.y, area.radius, 0, Math.PI * 2);
		ctx.fillStyle = regionById(area.id).tint;
		ctx.globalAlpha = 0.55;
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.setLineDash([14, 10]);
		ctx.lineWidth = 3;
		ctx.strokeStyle = 'rgba(17,17,17,0.35)';
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.restore();

		drawCircuitGround(ctx, area);
		drawSkyline(ctx, area.id, area.x, area.y - area.radius * 0.45);

		// The signpost at the bottom of the clearing
		const signY = area.y + area.radius * 0.5;
		ctx.fillStyle = '#6a5432';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		ctx.fillRect(area.x - 5, signY, 10, 58);
		ctx.strokeRect(area.x - 5, signY, 10, 58);
		rounded(ctx, area.x - 100, signY - 42, 200, 50, 10);
		ctx.fillStyle = '#e8d9a8';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = INK;
		ctx.font = `700 21px ${DISPLAY_FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const name = art.regionName(area.id);
		ctx.fillText(name.length > 20 ? `${name.slice(0, 19)}…` : name, area.x, signY - 16);
	}
}

/** Three little fab buildings, one silhouette per region */
function drawSkyline(ctx: CanvasRenderingContext2D, region: RegionId, x: number, y: number) {
	const colours: Record<RegionId, string> = {
		valley: '#b8c4d8',
		strait: '#a8d8d0',
		market: '#e8b878',
		dresden: '#c8c8d8',
		orinoco: '#d8b060',
		groom: '#b8a8d8'
	};
	ctx.save();
	ctx.translate(x, y);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	const heights = [88, 128, 70];
	for (let i = 0; i < 3; i++) {
		const w = 84;
		const h = heights[i];
		const bx = (i - 1) * 100 - w / 2;
		ctx.fillStyle = colours[region];
		ctx.fillRect(bx, -h, w, h);
		ctx.strokeRect(bx, -h, w, h);
		ctx.fillStyle = '#7dd3fc';
		for (let row = 0; row < Math.floor(h / 26); row++) {
			ctx.fillRect(bx + 14, -h + 14 + row * 26, 18, 10);
			ctx.fillRect(bx + 50, -h + 14 + row * 26, 18, 10);
		}
	}
	ctx.restore();
}

/**
 * A silicon pine: a copper trunk with circuit-board bark under stacked needle layers, and a
 * glowing GPU fruit hanging from a branch on some of them. Sized against the walker (about 45
 * units tall), so a tree is clearly taller than a person.
 */
function drawPine(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, seed = 0) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	// A soft patch of shade under the tree
	ctx.fillStyle = 'rgba(17,17,17,0.13)';
	ctx.beginPath();
	ctx.ellipse(0, 27, 16, 4, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	// The trunk, with copper traces and solder pads instead of bark
	ctx.fillStyle = '#6a5432';
	ctx.fillRect(-5, 4, 10, 24);
	ctx.strokeRect(-5, 4, 10, 24);
	ctx.strokeStyle = '#c89a3a';
	ctx.lineWidth = 1.1;
	ctx.beginPath();
	ctx.moveTo(-2, 8);
	ctx.lineTo(-2, 24);
	ctx.moveTo(-2, 13);
	ctx.lineTo(2, 13);
	ctx.moveTo(2, 17);
	ctx.lineTo(2, 24);
	ctx.stroke();
	ctx.fillStyle = '#ffce48';
	for (const [px, py] of [
		[-2, 8],
		[2, 13],
		[2, 17]
	] as const) {
		ctx.beginPath();
		ctx.arc(px, py, 1.3, 0, Math.PI * 2);
		ctx.fill();
	}
	// The needle layers, each with a faint circuit running through it
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	for (let layer = 0; layer < 3; layer++) {
		const w = 30 - layer * 8;
		const top = -46 + layer * 16;
		ctx.beginPath();
		ctx.moveTo(0, top - 12);
		ctx.lineTo(w, top + 18);
		ctx.lineTo(-w, top + 18);
		ctx.closePath();
		ctx.fillStyle = layer === 0 ? '#3f6b34' : '#4f7d3e';
		ctx.fill();
		ctx.stroke();
		// Circuit traces on the needles, bright enough to read as a board
		ctx.strokeStyle = 'rgba(160,220,150,0.5)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, top - 4);
		ctx.lineTo(0, top + 12);
		ctx.moveTo(0, top + 2);
		ctx.lineTo(w * 0.5, top + 2);
		ctx.moveTo(0, top + 8);
		ctx.lineTo(-w * 0.45, top + 8);
		ctx.stroke();
		ctx.fillStyle = 'rgba(180,240,170,0.7)';
		ctx.beginPath();
		ctx.arc(w * 0.5, top + 2, 1.2, 0, Math.PI * 2);
		ctx.arc(-w * 0.45, top + 8, 1.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.5;
	}
	// A GPU fruit now and then: a little card on a branch, its fans spinning in the light
	if (seed % 3 === 0) {
		const side = seed % 2 === 0 ? -1 : 1;
		const fx = side * 17;
		const fy = -20;
		const sway = Math.sin(seed) * 0.15;
		ctx.save();
		ctx.translate(fx, fy);
		ctx.rotate(sway);
		ctx.strokeStyle = '#4a7a34';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(-side * 6, -12);
		ctx.lineTo(0, -6);
		ctx.stroke();
		ctx.globalAlpha = 0.25;
		ctx.fillStyle = '#7dd3fc';
		ctx.beginPath();
		ctx.arc(0, 0, 11, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.5;
		rounded(ctx, -8, -5, 16, 9, 2);
		ctx.fillStyle = '#3a4a6a';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#d8d8d0';
		ctx.beginPath();
		ctx.arc(-3, -1, 2.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = '#8a8a90';
		ctx.lineWidth = 0.8;
		ctx.stroke();
		ctx.fillStyle = '#e0a93c';
		ctx.fillRect(-5, 3, 10, 2);
		ctx.restore();
	}
	ctx.restore();
}

/** A broadleaf tree: a trunk and a clumped canopy */
function drawOak(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.fillStyle = '#6a5432';
	ctx.fillRect(-5, 8, 10, 28);
	ctx.strokeRect(-5, 8, 10, 28);
	ctx.fillStyle = '#5a8a3a';
	ctx.beginPath();
	ctx.arc(0, -8, 27, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#7ca05a';
	ctx.beginPath();
	ctx.arc(-15, -21, 16, 0, Math.PI * 2);
	ctx.arc(16, -14, 13, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

/** A low bush of a few clumps */
function drawBush(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.fillStyle = '#5a8a3a';
	for (const [dx, dy, r] of [
		[-10, 2, 9],
		[2, -4, 11],
		[12, 2, 8]
	] as const) {
		ctx.beginPath();
		ctx.arc(dx, dy, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

/** A boulder with a lighter face */
function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.fillStyle = '#9a9aa2';
	ctx.beginPath();
	ctx.moveTo(-17, 9);
	ctx.lineTo(-10, -8);
	ctx.lineTo(2, -14);
	ctx.lineTo(15, -4);
	ctx.lineTo(17, 9);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#c0c0c8';
	ctx.beginPath();
	ctx.moveTo(-8, -6);
	ctx.lineTo(2, -11);
	ctx.lineTo(7, -4);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

/** Three little flowers on their stems, the colour picked by the seed */
function drawFlowers(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	seed: number
) {
	const colours = ['#f0a0c0', '#ffce48', '#ffffff', '#c9a3ff'];
	const colour = colours[seed % colours.length];
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = '#4a7a34';
	ctx.lineWidth = 1.5;
	for (let i = 0; i < 3; i++) {
		const fx = -8 + i * 8;
		const fy = -6 - (i % 2) * 5;
		ctx.beginPath();
		ctx.moveTo(fx, 6);
		ctx.lineTo(fx, fy);
		ctx.stroke();
		ctx.fillStyle = colour;
		for (let petal = 0; petal < 5; petal++) {
			const angle = (petal / 5) * Math.PI * 2;
			ctx.beginPath();
			ctx.arc(fx + Math.cos(angle) * 3, fy + Math.sin(angle) * 3, 2.2, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = '#f5c518';
		ctx.beginPath();
		ctx.arc(fx, fy, 1.6, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** A mushroom grown from a capacitor: a metal can with a polarity stripe on two little legs */
function drawMushroom(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	seed: number
) {
	const striped = seed % 3 !== 0;
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	// The two legs, planted in the soil
	ctx.beginPath();
	ctx.moveTo(-3, 7);
	ctx.lineTo(-4, 12);
	ctx.moveTo(3, 7);
	ctx.lineTo(4, 12);
	ctx.stroke();
	// The can
	rounded(ctx, -7, -7, 14, 14, 3);
	ctx.fillStyle = striped ? '#3a4a6a' : '#2f5d62';
	ctx.fill();
	ctx.stroke();
	// The polarity stripe and its minus signs
	if (striped) {
		ctx.fillStyle = '#e8e1bc';
		ctx.fillRect(-7, -1, 5, 7);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.moveTo(-5.5, 1.5);
		ctx.lineTo(-2.5, 1.5);
		ctx.moveTo(-5.5, 4);
		ctx.lineTo(-2.5, 4);
		ctx.stroke();
	}
	// The cap: a vented top with a cross pressed into it
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, -7, 8, 3.5, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#9aa3aa';
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = '#4a4f5a';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-3, -7);
	ctx.lineTo(3, -7);
	ctx.moveTo(0, -9);
	ctx.lineTo(0, -5);
	ctx.stroke();
	// A little charge still in it
	ctx.fillStyle = 'rgba(255,206,72,0.35)';
	ctx.beginPath();
	ctx.arc(-2, 2, 5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

/** A tuft of grass */
function drawGrass(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	seed: number
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	ctx.strokeStyle = '#4a7a34';
	ctx.lineWidth = 2;
	for (let i = 0; i < 5; i++) {
		const lean = (i - 2) * 3;
		ctx.beginPath();
		ctx.moveTo(lean * 0.4, 4);
		ctx.quadraticCurveTo(lean, -4, lean * 1.6, -10 - ((seed + i) % 3) * 3);
		ctx.stroke();
	}
	ctx.restore();
}

/** The scattered plants and stones of the open map, cell by cell */
function drawNature(
	ctx: CanvasRenderingContext2D,
	cam: { x: number; y: number },
	view: { width: number; height: number },
	timeMs: number
) {
	const left = Math.floor(cam.x / NATURE_CELL);
	const right = Math.floor((cam.x + view.width) / NATURE_CELL);
	const top = Math.floor(cam.y / NATURE_CELL);
	const bottom = Math.floor((cam.y + view.height) / NATURE_CELL);
	for (let cy = top; cy <= bottom; cy++) {
		for (let cx = left; cx <= right; cx++) {
			for (const prop of natureInCell(cx, cy)) {
				const sway = prop.kind === 'rock' ? 0 : Math.sin(timeMs / 900 + prop.seed) * 0.04;
				const scale = prop.size * (1 + sway);
				if (prop.kind === 'pine') drawPine(ctx, prop.x, prop.y, scale, prop.seed);
				else if (prop.kind === 'oak') drawOak(ctx, prop.x, prop.y, scale);
				else if (prop.kind === 'bush') drawBush(ctx, prop.x, prop.y, scale);
				else if (prop.kind === 'rock') drawRock(ctx, prop.x, prop.y, scale);
				else if (prop.kind === 'flower') drawFlowers(ctx, prop.x, prop.y, scale, prop.seed);
				else if (prop.kind === 'mushroom') drawMushroom(ctx, prop.x, prop.y, scale, prop.seed);
				else drawGrass(ctx, prop.x, prop.y, scale, prop.seed);
			}
		}
	}
}

/** Where the soldering cabin sits in the valley, clear of the shops, the portal and the lake */
const CABIN = { x: 1300, y: 1620 };

/** The clearings the heatsink moose wander */
const MOOSE_SPOTS = [
	{ x: 1380, y: 930, seed: 1 },
	{ x: 2660, y: 1330, seed: 2 },
	{ x: 4300, y: 1880, seed: 3 }
];

/**
 * The cabin: a log hut with a warm window over a workbench of soldering gear, a chimney
 * puffing, and a soldering station out on the porch.
 */
function drawCabin(ctx: CanvasRenderingContext2D, timeMs: number) {
	const { x, y } = CABIN;
	const glow = 0.16 + Math.sin(timeMs / 700) * 0.04;
	ctx.save();
	ctx.translate(x, y);
	// Shadow on the ground
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	ctx.beginPath();
	ctx.ellipse(0, 16, 48, 9, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	// The log walls
	rounded(ctx, -38, -20, 76, 36, 3);
	ctx.fillStyle = '#b08040';
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = 'rgba(17,17,17,0.32)';
	ctx.lineWidth = 1.4;
	for (let ly = -13; ly <= 9; ly += 7) {
		ctx.beginPath();
		ctx.moveTo(-37, ly);
		ctx.lineTo(37, ly);
		ctx.stroke();
	}
	// The roof: two slabs and a ridge
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(-47, -20);
	ctx.lineTo(0, -50);
	ctx.lineTo(47, -20);
	ctx.closePath();
	ctx.fillStyle = '#a84a3a';
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-40, -24);
	ctx.lineTo(0, -46);
	ctx.strokeStyle = 'rgba(255,255,255,0.25)';
	ctx.lineWidth = 2;
	ctx.stroke();
	// Chimney and its smoke
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.fillStyle = '#9a9488';
	ctx.fillRect(19, -52, 12, 22);
	ctx.strokeRect(19, -52, 12, 22);
	ctx.fillStyle = '#e8e1bc';
	ctx.fillRect(17, -55, 16, 5);
	ctx.strokeRect(17, -55, 16, 5);
	for (let i = 0; i < 3; i++) {
		const t = (((timeMs / 1800 + i / 3) % 1) + 1) % 1;
		ctx.globalAlpha = (1 - t) * 0.55;
		ctx.fillStyle = '#f2ead8';
		ctx.strokeStyle = 'rgba(17,17,17,0.4)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(25 + t * 12 + Math.sin(t * 6) * 3, -58 - t * 26, 3 + t * 6, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
	// The window: the workbench inside, lit warm
	rounded(ctx, -27, -13, 27, 19, 2);
	ctx.fillStyle = '#ffce48';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	ctx.globalAlpha = glow;
	ctx.fillStyle = '#ffce48';
	ctx.beginPath();
	ctx.ellipse(-13, -3, 26, 16, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.globalAlpha = 1;
	// The bench and a soldering iron in the window
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(-26, 1);
	ctx.lineTo(-1, 1);
	ctx.moveTo(-20, 1);
	ctx.lineTo(-20, 5);
	ctx.moveTo(-7, 1);
	ctx.lineTo(-7, 5);
	ctx.stroke();
	ctx.strokeStyle = '#d8d8d0';
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(-17, -1);
	ctx.lineTo(-11, -5);
	ctx.stroke();
	ctx.fillStyle = '#e5484d';
	ctx.beginPath();
	ctx.arc(-18, 0, 2.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#ffce48';
	ctx.beginPath();
	ctx.arc(-10.5, -5.5, 1.4, 0, Math.PI * 2);
	ctx.fill();
	// The door
	rounded(ctx, 9, -10, 19, 26, 2);
	ctx.fillStyle = '#5a4a3a';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	ctx.fillStyle = '#ffce48';
	ctx.beginPath();
	ctx.arc(24, 4, 1.6, 0, Math.PI * 2);
	ctx.fill();
	// The porch bench with the soldering station
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.fillStyle = '#8a6a42';
	ctx.fillRect(-64, 8, 40, 6);
	ctx.strokeRect(-64, 8, 40, 6);
	ctx.beginPath();
	ctx.moveTo(-60, 14);
	ctx.lineTo(-60, 20);
	ctx.moveTo(-28, 14);
	ctx.lineTo(-28, 20);
	ctx.stroke();
	// The iron in its stand, and the little glow at the tip
	ctx.strokeStyle = '#4a4f5a';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(-54, 8);
	ctx.lineTo(-50, -4);
	ctx.stroke();
	ctx.strokeStyle = '#d8d8d0';
	ctx.lineWidth = 1.8;
	ctx.beginPath();
	ctx.moveTo(-50, -4);
	ctx.lineTo(-46, -10);
	ctx.stroke();
	ctx.globalAlpha = 0.5 + Math.sin(timeMs / 300) * 0.2;
	ctx.fillStyle = '#ffce48';
	ctx.beginPath();
	ctx.arc(-45, -11, 3.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.globalAlpha = 1;
	// A spool of solder and a screwdriver on the bench
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.8;
	ctx.fillStyle = '#9aa3aa';
	ctx.beginPath();
	ctx.arc(-38, 5, 4, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#e5484d';
	ctx.fillRect(-44, 2, 5, 3);
	ctx.strokeRect(-44, 2, 5, 3);
	// The sign, a little chip over the door
	ctx.fillStyle = '#e8d9a8';
	rounded(ctx, 11, -26, 16, 10, 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.8;
	ctx.stroke();
	ctx.fillStyle = '#4a4f5a';
	ctx.fillRect(15, -23, 8, 4);
	ctx.strokeStyle = '#e0a93c';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(15, -23);
	ctx.lineTo(23, -23);
	ctx.moveTo(15, -19);
	ctx.lineTo(23, -19);
	ctx.stroke();
	ctx.restore();
}

/** A moose built from heatsinks: finned body, pipe antlers with little fans on the tips */
function drawMoose(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	timeMs: number,
	seed: number
) {
	const step = Math.sin(timeMs / 900 + seed * 2) * 1.5;
	const head = Math.sin(timeMs / 1300 + seed) * 0.08;
	ctx.save();
	ctx.translate(x, y + step);
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	ctx.beginPath();
	ctx.ellipse(0, 12, 26, 5, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.2;
	// The legs: four heat pipes with hooves
	for (const [lx, ly] of [
		[-14, 0],
		[-8, 0],
		[9, 0],
		[15, 0]
	] as const) {
		ctx.beginPath();
		ctx.moveTo(lx, ly);
		ctx.lineTo(lx + (lx < 0 ? -1 : 1), 12);
		ctx.stroke();
		ctx.fillStyle = '#4a4f5a';
		ctx.fillRect(lx - 1.6 + (lx < 0 ? -1 : 1), 11, 4, 2.5);
	}
	// The body: a stack of fins
	rounded(ctx, -22, -14, 44, 16, 3);
	ctx.fillStyle = '#6a7c9b';
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = 'rgba(17,17,17,0.45)';
	ctx.lineWidth = 1.2;
	for (let fin = -18; fin <= 18; fin += 5) {
		ctx.beginPath();
		ctx.moveTo(fin, -11);
		ctx.lineTo(fin, -1);
		ctx.stroke();
	}
	// A glowing GPU on its flank, like a brands mark
	rounded(ctx, -5, -10, 12, 7, 1.5);
	ctx.fillStyle = '#3a4a6a';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.fillStyle = '#7dd3fc';
	ctx.beginPath();
	ctx.arc(-2, -6.5, 2, 0, Math.PI * 2);
	ctx.fill();
	// The head: a smaller heatsink with a snout and ears
	ctx.save();
	ctx.translate(24, -12);
	ctx.rotate(head);
	rounded(ctx, -7, -8, 15, 13, 3);
	ctx.fillStyle = '#6a7c9b';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.2;
	ctx.stroke();
	rounded(ctx, 6, -3, 10, 7, 2);
	ctx.fillStyle = '#c9b48a';
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(2, -4, 1.4, 0, Math.PI * 2);
	ctx.fill();
	// The antlers: bent heat pipes ending in fans
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(-3, -8);
	ctx.quadraticCurveTo(-8, -18, -16, -18);
	ctx.moveTo(1, -8);
	ctx.quadraticCurveTo(6, -20, 14, -20);
	ctx.stroke();
	for (const [ax, ay] of [
		[-16, -18],
		[14, -20]
	] as const) {
		ctx.beginPath();
		ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
		ctx.fillStyle = '#e8e1bc';
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(ax - 3, ay);
		ctx.lineTo(ax + 3, ay);
		ctx.moveTo(ax, ay - 3);
		ctx.lineTo(ax, ay + 3);
		ctx.strokeStyle = '#4a4f5a';
		ctx.lineWidth = 1;
		ctx.stroke();
	}
	ctx.restore();
	ctx.restore();
}

/** The cabin and the moose, drawn over the scattered nature */
function drawSiliconLife(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	if (onScreen(CABIN.x, CABIN.y, 120, cam, view)) drawCabin(ctx, timeMs);
	for (const moose of MOOSE_SPOTS) {
		if (onScreen(moose.x, moose.y, 80, cam, view))
			drawMoose(ctx, moose.x, moose.y, timeMs, moose.seed);
	}
}

/** A lake: a sandy shore, blue water, ripples and a lily pad */
function drawLake(ctx: CanvasRenderingContext2D, lake: Terrain, timeMs: number) {
	const { x, y, radius } = lake;
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, radius + 10, 0, Math.PI * 2);
	ctx.fillStyle = '#d8c890';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.fillStyle = '#6ab0d8';
	ctx.fill();
	ctx.stroke();

	// The water's own rings, drifting with the time
	ctx.strokeStyle = 'rgba(255,255,255,0.55)';
	ctx.lineWidth = 2;
	for (let i = 0; i < 3; i++) {
		const ring = radius * (0.32 + i * 0.2) + Math.sin(timeMs / 900 + i) * 4;
		ctx.beginPath();
		ctx.arc(x - radius * 0.1, y - radius * 0.08, ring, Math.PI * 0.15, Math.PI * 0.75);
		ctx.stroke();
	}

	// A lily pad and its flower, as big as the lake it floats on
	const pad = Math.max(14, Math.min(36, radius * 0.1));
	ctx.beginPath();
	ctx.ellipse(x + radius * 0.35, y + radius * 0.25, pad, pad * 0.64, -0.3, 0, Math.PI * 2);
	ctx.fillStyle = '#5a8a3a';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x + radius * 0.35, y + radius * 0.17, pad * 0.32, 0, Math.PI * 2);
	ctx.fillStyle = '#f0a0c0';
	ctx.fill();
	ctx.stroke();

	// The stream's data: zeros and ones drifting in the current
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, radius - 6, 0, Math.PI * 2);
	ctx.clip();
	ctx.font = `700 11px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = '#ffffff';
	for (let i = 0; i < 14; i++) {
		const angle = (i / 14) * Math.PI * 2 + timeMs / 22000;
		const distance = radius * (0.22 + ((i * 37) % 56) / 100);
		const bx = x + Math.cos(angle) * distance;
		const by = y + Math.sin(angle) * distance * 0.9;
		ctx.globalAlpha = 0.28 + 0.22 * Math.max(0, Math.sin(timeMs / 500 + i));
		ctx.fillText(i % 2 === 0 ? '1' : '0', bx, by);
	}
	ctx.restore();
	ctx.restore();
}

/** A forest: trees packed around the middle of the clearing */
function drawForest(ctx: CanvasRenderingContext2D, forest: Terrain) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(forest.x, forest.y, forest.radius, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(90,138,58,0.22)';
	ctx.fill();
	ctx.restore();
	const count = Math.max(8, Math.min(40, Math.round(forest.radius / 11)));
	for (let i = 0; i < count; i++) {
		// The golden angle spreads the trees evenly instead of clumping them
		const angle = i * 2.399963;
		const distance = Math.sqrt((i + 0.5) / count) * (forest.radius - 26);
		const tx = forest.x + Math.cos(angle) * distance;
		const ty = forest.y + Math.sin(angle) * distance;
		const scale = 0.8 + ((i * 7) % 5) * 0.1;
		if (i % 3 === 0) drawPine(ctx, tx, ty, scale, i);
		else drawOak(ctx, tx, ty, scale);
	}
}

/** A cave: a rocky mound with a black mouth, a warm glimmer inside and a few boulders */
function drawCave(ctx: CanvasRenderingContext2D, cave: Terrain, timeMs: number) {
	const { x, y, radius } = cave;
	ctx.save();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	// The mound
	ctx.beginPath();
	ctx.ellipse(x, y, radius, radius * 0.8, 0, Math.PI, 0);
	ctx.closePath();
	ctx.fillStyle = '#8a8a90';
	ctx.fill();
	ctx.stroke();
	// The mouth
	ctx.beginPath();
	ctx.ellipse(x, y + 6, radius * 0.42, radius * 0.58, 0, Math.PI, 0);
	ctx.closePath();
	ctx.fillStyle = '#16161e';
	ctx.fill();
	ctx.stroke();
	// A warm glimmer deep in the mouth, breathing: the way in
	const pulse = 0.5 + Math.sin(timeMs / 600) * 0.2;
	const glow = ctx.createRadialGradient(x, y + 10, 2, x, y + 10, radius * 0.5);
	glow.addColorStop(0, `rgba(255,206,72,${0.35 * pulse})`);
	glow.addColorStop(1, 'rgba(255,206,72,0)');
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.ellipse(x, y + 6, radius * 0.42, radius * 0.5, 0, Math.PI, 0);
	ctx.fill();
	// Stalactites
	ctx.fillStyle = '#8a8a90';
	for (let i = -1; i <= 1; i++) {
		ctx.beginPath();
		ctx.moveTo(x + i * radius * 0.22 - 6, y - radius * 0.1);
		ctx.lineTo(x + i * radius * 0.22 + 6, y - radius * 0.1);
		ctx.lineTo(x + i * radius * 0.22, y + radius * 0.16);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
	// Two eyes in the dark
	ctx.fillStyle = '#f0c44c';
	ctx.beginPath();
	ctx.arc(x - 10, y + radius * 0.2, 3, 0, Math.PI * 2);
	ctx.arc(x + 10, y + radius * 0.2, 3, 0, Math.PI * 2);
	ctx.fill();
	// Boulders
	ctx.fillStyle = '#a0a0a8';
	for (const [dx, dy, r] of [
		[-radius * 1.05, radius * 0.35, 14],
		[radius * 1.1, radius * 0.3, 11],
		[radius * 0.7, radius * 0.75, 9]
	] as const) {
		ctx.beginPath();
		ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

function drawTerrain(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const feature of TERRAIN) {
		if (!onScreen(feature.x, feature.y, feature.radius + 30, cam, view)) continue;
		if (feature.kind === 'lake') drawLake(ctx, feature, timeMs);
		else if (feature.kind === 'forest') drawForest(ctx, feature);
		else drawCave(ctx, feature, timeMs);
	}
}

// ---------------------------------------------------------------------------------------------
// Underground

/** A stable number from 0 to 1 for the cave's little details */
function caveHash(a: number, b: number, salt: number): number {
	let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(salt, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * The cavern floor: the rooms as one winding space. Every room's rim is laid down first and all
 * the floors over it, so the overlaps disappear and only the outside edge keeps its rock wall.
 */
function drawCavernFloor(
	ctx: CanvasRenderingContext2D,
	cave: Underground,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	ctx.fillStyle = '#211d29';
	ctx.fillRect(cam.x, cam.y, view.width, view.height);
	ctx.fillStyle = '#3a3344';
	for (const room of cave.rooms) {
		ctx.beginPath();
		ctx.arc(room.x, room.y, room.r + 16, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.fillStyle = '#6f6657';
	for (const room of cave.rooms) {
		ctx.beginPath();
		ctx.arc(room.x, room.y, room.r, 0, Math.PI * 2);
		ctx.fill();
	}
	// Grit, pebbles and cracks on the floor, the same on every visit
	for (const room of cave.rooms) {
		for (let i = 0; i < 30; i++) {
			const angle = caveHash(Math.round(room.x), i, 1) * Math.PI * 2;
			const distance = Math.sqrt(caveHash(Math.round(room.y), i, 2)) * (room.r - 14);
			const x = room.x + Math.cos(angle) * distance;
			const y = room.y + Math.sin(angle) * distance;
			const shade = caveHash(i, Math.round(room.x), 3);
			ctx.fillStyle = shade > 0.5 ? 'rgba(17,17,17,0.18)' : 'rgba(255,255,255,0.1)';
			ctx.beginPath();
			ctx.ellipse(x, y, 1 + shade * 2.4, 1 + shade * 1.4, angle, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.strokeStyle = 'rgba(17,17,17,0.16)';
		ctx.lineWidth = 1.4;
		for (let i = 0; i < 3; i++) {
			const angle = caveHash(i, Math.round(room.y), 4) * Math.PI * 2;
			const x = room.x + Math.cos(angle) * room.r * 0.5;
			const y = room.y + Math.sin(angle) * room.r * 0.5;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x + Math.cos(angle + 1.1) * 26, y + Math.sin(angle + 1.1) * 18);
			ctx.lineTo(x + Math.cos(angle + 0.5) * 44, y + Math.sin(angle + 0.5) * 30);
			ctx.stroke();
		}
	}
}

/** The water pool in the cave: dark water with a few rings drifting over it */
function drawCavernPool(
	ctx: CanvasRenderingContext2D,
	pool: { x: number; y: number; radius: number },
	timeMs: number
) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(pool.x, pool.y, pool.radius + 9, 0, Math.PI * 2);
	ctx.fillStyle = '#4a4352';
	ctx.fill();
	ctx.beginPath();
	ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
	ctx.fillStyle = '#3f6a8a';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.stroke();
	ctx.save();
	ctx.clip();
	ctx.strokeStyle = 'rgba(190,230,255,0.4)';
	ctx.lineWidth = 2;
	for (let i = 0; i < 3; i++) {
		const ring = pool.radius * (0.3 + i * 0.22) + Math.sin(timeMs / 800 + i) * 3;
		ctx.beginPath();
		ctx.ellipse(
			pool.x - pool.radius * 0.1,
			pool.y - pool.radius * 0.06,
			ring,
			ring * 0.85,
			0,
			Math.PI * 0.15,
			Math.PI * 0.75
		);
		ctx.stroke();
	}
	ctx.restore();
	// A pale shimmer where the lamp hits the water
	ctx.globalAlpha = 0.2 + Math.sin(timeMs / 700) * 0.05;
	ctx.fillStyle = '#bfe6f2';
	ctx.beginPath();
	ctx.ellipse(
		pool.x - 12,
		pool.y - 10,
		pool.radius * 0.4,
		pool.radius * 0.18,
		-0.3,
		0,
		Math.PI * 2
	);
	ctx.fill();
	ctx.globalAlpha = 1;
	ctx.restore();
}

/** A stalagmite: a jagged stone finger rising from the floor, solid to walk into */
function drawStalagmite(ctx: CanvasRenderingContext2D, prop: CaveProp) {
	ctx.save();
	ctx.translate(prop.x, prop.y);
	ctx.scale(prop.size, prop.size);
	ctx.fillStyle = 'rgba(0,0,0,0.3)';
	ctx.beginPath();
	ctx.ellipse(2, 5, 17, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	// The body: a wide foot, a few jagged shoulders, a blunt wet tip
	ctx.beginPath();
	ctx.moveTo(-14, 4);
	ctx.lineTo(-10, -10);
	ctx.lineTo(-6, -8);
	ctx.lineTo(-3, -24);
	ctx.lineTo(2, -19);
	ctx.lineTo(4, -30);
	ctx.lineTo(8, -14);
	ctx.lineTo(10, -16);
	ctx.lineTo(14, 4);
	ctx.closePath();
	ctx.fillStyle = '#9a8f7c';
	ctx.fill();
	ctx.stroke();
	// The lit side
	ctx.fillStyle = '#c4b9a2';
	ctx.beginPath();
	ctx.moveTo(-6, 2);
	ctx.lineTo(-4, -13);
	ctx.lineTo(-1, -20);
	ctx.lineTo(1, -8);
	ctx.lineTo(2, 2);
	ctx.closePath();
	ctx.fill();
	// The foot
	ctx.beginPath();
	ctx.ellipse(0, 4, 14, 5, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#8a7f6c';
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}

/** A stalactite: a stone spike hanging from the ceiling, drawn over everything it hangs above */
function drawStalactite(ctx: CanvasRenderingContext2D, prop: CaveProp, timeMs: number) {
	ctx.save();
	ctx.translate(prop.x, prop.y);
	ctx.scale(prop.size, prop.size);
	// The shadow it throws on the floor far below: it hangs well over the player's head
	ctx.fillStyle = 'rgba(0,0,0,0.2)';
	ctx.beginPath();
	ctx.ellipse(0, 30, 13, 4.5, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.moveTo(-13, -18);
	ctx.quadraticCurveTo(-9, 2, -2, 18);
	ctx.lineTo(1, 12);
	ctx.lineTo(3, 20);
	ctx.quadraticCurveTo(9, 0, 13, -18);
	ctx.closePath();
	ctx.fillStyle = '#8a8092';
	ctx.fill();
	ctx.stroke();
	// The lit face, and the dark ring where it joins the ceiling
	ctx.fillStyle = '#b4aabc';
	ctx.beginPath();
	ctx.moveTo(-7, -16);
	ctx.quadraticCurveTo(-4, 4, 0, 16);
	ctx.lineTo(2, -4);
	ctx.lineTo(3, -16);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(0, -18, 13, 4.5, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#6f6678';
	ctx.fill();
	ctx.stroke();
	// A drop, now and then
	const t = (((timeMs / 2400 + prop.seed) % 1) + 1) % 1;
	if (t < 0.45) {
		ctx.globalAlpha = 0.75 * (1 - t / 0.45);
		ctx.fillStyle = '#a8d8f0';
		ctx.beginPath();
		ctx.arc(1, 22 + t * 60, 1.8, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}

/** A mushroom glowing on the cave floor, its light breathing */
function drawGlowMushroom(ctx: CanvasRenderingContext2D, prop: CaveProp, timeMs: number) {
	const pulse = 0.55 + Math.sin(timeMs / 700 + prop.seed) * 0.2;
	ctx.save();
	ctx.translate(prop.x, prop.y);
	ctx.scale(prop.size, prop.size);
	const glow = ctx.createRadialGradient(0, -2, 2, 0, -2, 34);
	glow.addColorStop(0, `rgba(126,224,208,${0.45 * pulse})`);
	glow.addColorStop(1, 'rgba(126,224,208,0)');
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(0, -2, 34, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	// A cluster of three, the tall one in the middle
	for (const [dx, dy, cap] of [
		[-7, 4, 6],
		[0, 0, 8.5],
		[7, 5, 5]
	] as const) {
		ctx.fillStyle = '#d8d0bc';
		ctx.fillRect(dx - 1.5, dy - 2, 3, 8);
		ctx.strokeRect(dx - 1.5, dy - 2, 3, 8);
		ctx.beginPath();
		ctx.ellipse(dx, dy - 2, cap, cap * 0.6, 0, Math.PI, 0);
		ctx.closePath();
		ctx.fillStyle = '#7ee0d0';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#d8fff6';
		ctx.beginPath();
		ctx.arc(dx - cap * 0.3, dy - 3, 1.2, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** The way back out: a sunlit arch with an up arrow, impossible to miss underground */
function drawCaveExit(
	ctx: CanvasRenderingContext2D,
	cave: Underground,
	timeMs: number,
	art: GroveArt
) {
	const { x, y } = cave.exit;
	const pulse = 0.6 + Math.sin(timeMs / 500) * 0.15;
	ctx.save();
	ctx.translate(x, y);
	const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 78);
	glow.addColorStop(0, `rgba(255,214,140,${0.4 * pulse})`);
	glow.addColorStop(1, 'rgba(255,214,140,0)');
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(0, 0, 78, 0, Math.PI * 2);
	ctx.fill();
	// A stone step under the opening
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.ellipse(0, 22, 35, 9, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#9a8f7c';
	ctx.fill();
	ctx.stroke();
	// The opening: a dark arch with the daylight above it
	ctx.beginPath();
	ctx.ellipse(0, 2, 30, 22, 0, Math.PI, 0);
	ctx.closePath();
	ctx.fillStyle = '#2a2430';
	ctx.fill();
	ctx.stroke();
	const sky = ctx.createLinearGradient(0, -20, 0, 14);
	sky.addColorStop(0, '#ffce48');
	sky.addColorStop(1, 'rgba(255,206,72,0)');
	ctx.fillStyle = sky;
	ctx.beginPath();
	ctx.ellipse(0, 2, 24, 16, 0, Math.PI, 0);
	ctx.fill();
	// The up arrow, bright against it
	ctx.strokeStyle = '#ffce48';
	ctx.lineWidth = 5;
	ctx.beginPath();
	ctx.moveTo(0, 12);
	ctx.lineTo(0, -14);
	ctx.moveTo(-9, -5);
	ctx.lineTo(0, -16);
	ctx.lineTo(9, -5);
	ctx.stroke();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	// Its name underneath
	ctx.font = `700 12px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	drawTag(ctx, art.caveExit(), 0, 42);
	ctx.restore();
}

/** The whole underground scene: the cavern, its furniture, its cards and the player */
function drawUnderground(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	cam: { x: number; y: number },
	view: { width: number; height: number },
	timeMs: number,
	art: GroveArt
) {
	const cave = world.underground!;
	drawCavernFloor(ctx, cave, cam, view);
	drawCavernPool(ctx, cave.pool, timeMs);
	drawCaveExit(ctx, cave, timeMs, art);
	const props = cave.props.toSorted((a, b) => a.y - b.y);
	for (const prop of props) {
		if (!onScreen(prop.x, prop.y, 60, cam, view)) continue;
		if (prop.kind === 'mushroom') drawGlowMushroom(ctx, prop, timeMs);
		else if (prop.kind === 'rock') drawRock(ctx, prop.x, prop.y, prop.size);
		else if (prop.kind === 'stalagmite') drawStalagmite(ctx, prop);
	}
	for (const spawn of world.spawns) {
		if (!spawn.underground || !onScreen(spawn.x, spawn.y, 48, cam, view)) continue;
		const lit = Math.hypot(spawn.x - world.player.x, spawn.y - world.player.y) <= art.lightRadius;
		drawSpawn(ctx, spawn, timeMs, lit ? 1 : 0.12);
	}
	drawPlayer(ctx, world, timeMs, art);
	// The ceiling comes last: it hangs over everything below it
	for (const prop of props) {
		if (prop.kind !== 'stalactite' || !onScreen(prop.x, prop.y, 60, cam, view)) continue;
		drawStalactite(ctx, prop, timeMs);
	}
}

/**
 * The inside of a card: every kind of hardware gets its own little shape on the same sticker
 * silhouette - fans and a bracket for a GPU, a heat spreader on pins for a CPU, a stick of
 * chips for RAM, a drive with a connector, a boxed PSU with a fan grille, a board with slots.
 */
function drawHardware(
	ctx: CanvasRenderingContext2D,
	card: CardType,
	x: number,
	y: number,
	w: number,
	h: number
) {
	const midY = y + h / 2;
	if (card.kind === 'gpu') {
		// The bracket on the left, the shroud's fans across the rest
		ctx.fillStyle = '#c9d0d6';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.fillRect(x + 1, y + 2, 3, h - 4);
		ctx.strokeRect(x + 1, y + 2, 3, h - 4);
		ctx.fillStyle = '#d8d8d0';
		for (let i = 0; i < card.fans; i++) {
			const fx = x + 8 + (i * (w - 14)) / Math.max(1, card.fans - 1 || 1);
			ctx.beginPath();
			ctx.arc(card.fans === 1 ? x + w / 2 + 1 : fx, midY, 3.4, 0, Math.PI * 2);
			ctx.fill();
		}
		return;
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	if (card.kind === 'cpu') {
		// A square heat spreader over a bed of golden pins
		ctx.fillStyle = '#e0b13c';
		for (let px = x + 10; px <= x + w - 9; px += 3) {
			ctx.fillRect(px, y + 2, 1.4, 2);
			ctx.fillRect(px, y + h - 4, 1.4, 2);
		}
		rounded(ctx, x + 8, y + 3.5, w - 16, h - 7, 2);
		ctx.fillStyle = '#c9c9c9';
		ctx.fill();
		ctx.stroke();
		rounded(ctx, x + 11, y + 6, w - 22, h - 12, 1);
		ctx.stroke();
		// The corner notch
		ctx.fillStyle = INK;
		ctx.beginPath();
		ctx.moveTo(x + 8, y + 6);
		ctx.lineTo(x + 10.5, y + 3.5);
		ctx.lineTo(x + 8, y + 3.5);
		ctx.closePath();
		ctx.fill();
	} else if (card.kind === 'ram') {
		// A long PCB with chips and a row of gold fingers along the bottom
		ctx.fillStyle = '#2f4a3a';
		ctx.fillRect(x + 3, y + 3, w - 6, h - 7);
		ctx.strokeRect(x + 3, y + 3, w - 6, h - 7);
		ctx.fillStyle = '#4a4f5a';
		for (let i = 0; i < 4; i++) ctx.fillRect(x + 6 + i * 5, y + 5, 3.4, 4);
		ctx.fillStyle = '#e0b13c';
		for (let fx = x + 5; fx < x + w - 5; fx += 3) ctx.fillRect(fx, y + h - 4, 1.6, 3);
		ctx.fillStyle = '#111111';
		ctx.fillRect(x + w / 2 - 1, y + h - 4, 2, 3);
	} else if (card.kind === 'ssd') {
		// A drive slab with a label, two chips and a toothed connector
		rounded(ctx, x + 4, y + 3, w - 12, h - 6, 1.5);
		ctx.fillStyle = card.shroud;
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#f2ead8';
		ctx.fillRect(x + 7, y + 5.5, 8, h - 11);
		ctx.fillStyle = '#4a4f5a';
		ctx.fillRect(x + 17, y + 6, 3.5, 3);
		ctx.fillRect(x + 17, y + h - 7, 3.5, 3);
		ctx.fillStyle = '#e0b13c';
		for (let i = 0; i < 4; i++) ctx.fillRect(x + w - 7, y + 4 + i * 2.6, 5, 1.4);
	} else if (card.kind === 'psu') {
		// A box with a fan grille on one side and cables out the other
		rounded(ctx, x + 4, y + 2.5, w - 12, h - 5, 2);
		ctx.fillStyle = '#4a4f5a';
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(x + w / 2 - 2, midY, 4.2, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x + w / 2 - 6, midY);
		ctx.lineTo(x + w / 2 + 2, midY);
		ctx.moveTo(x + w / 2 - 2, midY - 4);
		ctx.lineTo(x + w / 2 - 2, midY + 4);
		ctx.stroke();
		ctx.strokeStyle = '#e5484d';
		ctx.beginPath();
		ctx.moveTo(x + w - 8, midY - 3);
		ctx.quadraticCurveTo(x + w - 3, midY - 1, x + w - 2, midY + 3);
		ctx.stroke();
		ctx.strokeStyle = '#ffce48';
		ctx.beginPath();
		ctx.moveTo(x + w - 8, midY + 1);
		ctx.quadraticCurveTo(x + w - 4, midY + 3, x + w - 2, midY + 5);
		ctx.stroke();
	} else {
		// A motherboard: slots, a chipset and a few traces
		rounded(ctx, x + 3, y + 3, w - 6, h - 6, 1.5);
		ctx.fillStyle = '#2f5d3a';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#e0b13c';
		ctx.fillRect(x + 6, y + 5, 9, 2);
		ctx.fillStyle = '#d8d8d0';
		ctx.fillRect(x + 6, y + 9, 11, 1.6);
		for (let i = 0; i < 3; i++) ctx.fillRect(x + 19 + i * 2.6, y + 4.5, 1.4, 6);
		ctx.fillStyle = '#111111';
		ctx.fillRect(x + w - 9, y + h - 7, 5, 3);
		ctx.strokeStyle = 'rgba(255,255,255,0.45)';
		ctx.beginPath();
		ctx.moveTo(x + 6, y + h - 5);
		ctx.lineTo(x + 13, y + h - 5);
		ctx.lineTo(x + 16, y + 7);
		ctx.stroke();
	}
}

/** A growing card: a mini hardware card on a little stem */
function drawSpawn(ctx: CanvasRenderingContext2D, spawn: WorldSpawn, timeMs: number, alpha = 1) {
	const card = cardById(spawn.card);
	const spec = RARITY_SPECS[card.rarity];
	const age = Math.max(0, timeMs - spawn.bornMs);
	const pop = Math.min(1, age / 320);
	const bob = Math.sin(timeMs / 380 + spawn.id) * 2;
	const w = 30;
	const h = 15;
	const x = spawn.x - w / 2;
	const y = spawn.y - h - 10 + bob;

	// The stem: gold fingers in the soil
	ctx.fillStyle = '#6a5432';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.fillRect(spawn.x - 3, y + h, 6, 12);
	ctx.strokeRect(spawn.x - 3, y + h, 6, 12);

	ctx.save();
	ctx.translate(spawn.x, y + h / 2);
	ctx.scale(pop, pop);
	ctx.translate(-spawn.x, -(y + h / 2));
	// The rarity glow as a flat halo: a canvas shadow per card is far too slow
	ctx.globalAlpha = alpha * 0.22;
	ctx.fillStyle = spec.color;
	ctx.beginPath();
	ctx.ellipse(spawn.x, y + h / 2, w * 0.85, h * 1.5, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.globalAlpha = alpha;
	rounded(ctx, x, y, w, h, 3);
	ctx.fillStyle = card.shroud;
	ctx.fill();
	ctx.strokeStyle = spec.color;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	drawHardware(ctx, card, x, y, w, h);
	// The VRAM it has grown while it sat here: a little memory bar over the card
	const base = RARITY_SPECS[card.rarity].vram;
	const steps = Math.min(3, Math.round(vramAt(spawn.card, age) / base) - 1);
	for (let i = 0; i < 3; i++) {
		ctx.fillStyle = i < steps ? '#ffce48' : 'rgba(17,17,17,0.18)';
		ctx.fillRect(x + w / 2 - 12 + i * 9, y - 8, 7, 3.5);
	}
	if (spawn.mutation) {
		ctx.strokeStyle = mutationById(spawn.mutation).color;
		ctx.lineWidth = 2;
		ctx.setLineDash([3, 3]);
		rounded(ctx, x - 3, y - 3, w + 6, h + 6, 5);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	ctx.restore();
}

function drawJacket(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	timeMs: number,
	art: GroveArt
) {
	const jacket = world.jacket;
	if (!jacket) return;
	const bob = Math.sin(timeMs / 500) * 6;
	const x = jacket.x;
	const y = jacket.y + bob;
	// A cold glow underneath it
	const glow = ctx.createRadialGradient(x, y, 4, x, y, 60);
	glow.addColorStop(0, 'rgba(125,211,252,0.55)');
	glow.addColorStop(1, 'rgba(125,211,252,0)');
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(x, y, 60, 0, Math.PI * 2);
	ctx.fill();
	if (art.jacket) {
		ctx.drawImage(art.jacket, x - 26, y - 22, 52, 43);
	} else {
		rounded(ctx, x - 18, y - 18, 36, 34, 6);
		ctx.fillStyle = '#3a2a22';
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.stroke();
	}
}

/** The player: the agent, walking, with a basket for the finds */
function drawAgent(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	look: GroveLook,
	walk: number,
	alpha = 1
) {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.translate(x, y);

	// Shadow
	ctx.fillStyle = 'rgba(17,17,17,0.22)';
	ctx.beginPath();
	ctx.ellipse(0, 18, 15, 6, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	// Legs
	ctx.fillStyle = '#34495e';
	ctx.fillRect(-7, 6 + walk * 2, 6, 12);
	ctx.strokeRect(-7, 6 + walk * 2, 6, 12);
	ctx.fillRect(1, 6 - walk * 2, 6, 12);
	ctx.strokeRect(1, 6 - walk * 2, 6, 12);

	// Body
	rounded(ctx, -10, -10, 20, 20, 5);
	ctx.fillStyle = look.shirt;
	ctx.fill();
	ctx.stroke();

	// Basket at the side
	rounded(ctx, 10, 2, 12, 9, 2);
	ctx.fillStyle = '#c89a3a';
	ctx.fill();
	ctx.stroke();

	// Head
	ctx.beginPath();
	ctx.arc(0, -18, 9, 0, Math.PI * 2);
	ctx.fillStyle = look.skin;
	ctx.fill();
	ctx.stroke();
	// Hair as a cap
	ctx.beginPath();
	ctx.arc(0, -20, 9, Math.PI, 0);
	ctx.fillStyle = look.hair;
	ctx.fill();
	ctx.stroke();

	// Eyes
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(-2.5, -18, 1.4, 0, Math.PI * 2);
	ctx.arc(2.5, -18, 1.4, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

/** The player: the agent, walking, with a basket for the finds */
function drawPlayer(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	timeMs: number,
	art: GroveArt
) {
	const { x, y, moving } = world.player;
	drawAgent(ctx, x, y, art.look, moving ? Math.sin(timeMs / 90) : 0);
}

/** Friends in the shared grove that are on screen */
function drawFriends(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const friend of art.friends) {
		if (!onScreen(friend.x, friend.y, 40, cam, view)) continue;
		const walk = friend.moving ? Math.sin(timeMs / 90 + friend.x * 0.01) : 0;
		drawAgent(ctx, friend.x, friend.y, friend, walk, 0.85);
	}
}

/** A name tag: a white chip with an ink edge, centred on a point */
function drawTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, dot?: string) {
	const width = ctx.measureText(text).width + (dot ? 26 : 12);
	rounded(ctx, x - width / 2, y - 9, width, 18, 6);
	ctx.fillStyle = 'rgba(255,255,255,0.92)';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	if (dot) {
		ctx.beginPath();
		ctx.arc(x - width / 2 + 10, y, 4.5, 0, Math.PI * 2);
		ctx.fillStyle = dot;
		ctx.fill();
		ctx.stroke();
	}
	ctx.fillStyle = INK;
	ctx.fillText(text, x + (dot ? 7 : 0), y + 1);
}

/**
 * Friends' names, over the light so they read at night too; a friend off screen gets a tag at
 * the edge with an arrow pointing their way.
 */
function drawFriendTags(
	ctx: CanvasRenderingContext2D,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	if (art.friends.length === 0) return;
	ctx.save();
	ctx.font = `700 12px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const pad = 14;
	for (const friend of art.friends) {
		const sx = friend.x - cam.x;
		const sy = friend.y - cam.y;
		// Partly on screen still counts: the body shows, so the tag sits over it, kept inside
		if (sx >= -24 && sx <= view.width + 24 && sy >= -8 && sy <= view.height + 40) {
			const half = ctx.measureText(friend.name).width / 2 + 6;
			drawTag(
				ctx,
				friend.name,
				clamp(sx, half + 2, view.width - half - 2),
				clamp(sy - 37, 12, view.height - 12)
			);
			continue;
		}
		// Off screen: an arrow at the edge, on the line from the middle towards the friend, and
		// their name just inside it
		const cx = view.width / 2;
		const cy = view.height / 2;
		const dx = sx - cx;
		const dy = sy - cy;
		const scale = Math.min(
			dx === 0 ? Infinity : (cx - pad) / Math.abs(dx),
			dy === 0 ? Infinity : (cy - pad) / Math.abs(dy)
		);
		const ex = cx + dx * scale;
		const ey = cy + dy * scale;
		const angle = Math.atan2(dy, dx);
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		ctx.save();
		ctx.translate(ex, ey);
		ctx.rotate(angle);
		ctx.beginPath();
		ctx.moveTo(8, 0);
		ctx.lineTo(-6, -7);
		ctx.lineTo(-6, 7);
		ctx.closePath();
		ctx.fillStyle = friend.shirt;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.5;
		ctx.stroke();
		ctx.restore();
		const name = friend.name.length > 10 ? `${friend.name.slice(0, 9)}…` : friend.name;
		const half = ctx.measureText(name).width / 2 + 13;
		// Back from the arrow by the tag's own size along the way it points
		const back = Math.abs(cos) * (half + 10) + Math.abs(sin) * 20;
		drawTag(
			ctx,
			name,
			clamp(ex - cos * back, half + 2, view.width - half - 2),
			clamp(ey - sin * back, 12, view.height - 12),
			friend.shirt
		);
	}
	ctx.restore();
}

/** The portals: a swirling ring, lit once the town is open and grey until then */
function drawPortals(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const portal of PORTALS) {
		if (!onScreen(portal.x, portal.y, 120, cam, view)) continue;
		const open = art.portalOpen(portal.region);
		ctx.save();
		ctx.translate(portal.x, portal.y);
		// A gateway stands well over a person's head
		ctx.scale(1.7, 1.7);
		// The stone base
		ctx.fillStyle = 'rgba(0,0,0,0.16)';
		ctx.beginPath();
		ctx.ellipse(0, 30, 40, 11, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#9a9488';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.5;
		ctx.beginPath();
		ctx.ellipse(0, 26, 34, 9, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		// The ring and the swirl inside it
		ctx.beginPath();
		ctx.ellipse(0, -4, 26, 32, 0, 0, Math.PI * 2);
		ctx.fillStyle = open ? '#3b2b6e' : '#6b6b6b';
		ctx.fill();
		if (open) {
			ctx.save();
			ctx.clip();
			ctx.strokeStyle = '#7ee0d0';
			ctx.lineWidth = 3;
			for (let i = 0; i < 3; i++) {
				const spin = timeMs / 600 + (i * Math.PI * 2) / 3;
				ctx.beginPath();
				ctx.ellipse(0, -4, 8 + i * 6, 12 + i * 6, 0, spin, spin + Math.PI * 1.1);
				ctx.stroke();
			}
			ctx.restore();
		}
		ctx.beginPath();
		ctx.ellipse(0, -4, 26, 32, 0, 0, Math.PI * 2);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		ctx.stroke();
		ctx.beginPath();
		ctx.ellipse(0, -4, 21, 27, 0, 0, Math.PI * 2);
		ctx.strokeStyle = open ? '#c9a3ff' : '#9a9a9a';
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.restore();
	}
}

/** The techbros, each a portrait on a little stand, with a mark when they have work */
function drawNpcs(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const spot of NPC_SPOTS) {
		if (!onScreen(spot.x, spot.y, 70, cam, view)) continue;
		const { x, y } = spot;
		const id = spot.npc.id;
		ctx.save();
		ctx.fillStyle = 'rgba(0,0,0,0.18)';
		ctx.beginPath();
		ctx.ellipse(x, y + 24, 22, 7, 0, 0, Math.PI * 2);
		ctx.fill();
		// The body: a hoodie, the uniform of the trade
		ctx.fillStyle = '#4a4f5a';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.5;
		rounded(ctx, x - 15, y - 2, 30, 26, 9);
		ctx.fill();
		ctx.stroke();
		// The head: the portrait in a ring
		const r = 19;
		const hy = y - 20;
		ctx.beginPath();
		ctx.arc(x, hy, r, 0, Math.PI * 2);
		ctx.fillStyle = '#f2ead8';
		ctx.fill();
		const image = art.npcImage(id);
		if (image) {
			ctx.save();
			ctx.clip();
			ctx.drawImage(image, x - r, hy - r, r * 2, r * 2);
			ctx.restore();
		}
		ctx.beginPath();
		ctx.arc(x, hy, r, 0, Math.PI * 2);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.5;
		ctx.stroke();
		// The mark: ! for a job to give, ? for one to hand in
		const mark = art.npcMark(id);
		if (mark) {
			const bob = Math.sin(timeMs / 260) * 3;
			const my = hy - r - 16 + bob;
			ctx.beginPath();
			ctx.arc(x, my, 11, 0, Math.PI * 2);
			ctx.fillStyle = mark === 'offer' ? '#f5c518' : '#5fbf5f';
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = INK;
			ctx.font = `800 15px ${DISPLAY_FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(mark === 'offer' ? '!' : '?', x, my + 1);
		}
		ctx.font = `700 11px ${DISPLAY_FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		drawTag(ctx, art.npcName(id), x, y + 38);
		ctx.restore();
	}
}

/** The colour each shop flies over its stall */
const GEAR_COLOURS: Record<UpgradeKind, string> = {
	lens: '#7c5cd8',
	screwdriver: '#e0a93c',
	backpack: '#4fa8d8',
	scanner: '#5fbf5f',
	light: '#f5c518'
};

/** A small badge with a hint of what a shop sells */
function drawGearGlyph(ctx: CanvasRenderingContext2D, gear: UpgradeKind, x: number, y: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.fillStyle = GEAR_COLOURS[gear];
	ctx.beginPath();
	ctx.arc(0, 0, 12, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#ffffff';
	if (gear === 'lens') {
		ctx.beginPath();
		ctx.arc(-2, -2, 4.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(2, 2);
		ctx.lineTo(6, 6);
		ctx.lineWidth = 3;
		ctx.stroke();
	} else if (gear === 'screwdriver') {
		ctx.fillRect(-2, -7, 4, 8);
		ctx.strokeRect(-2, -7, 4, 8);
		ctx.beginPath();
		ctx.moveTo(-1, 1);
		ctx.lineTo(1, 1);
		ctx.lineTo(0.5, 7);
		ctx.lineTo(-0.5, 7);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	} else if (gear === 'backpack') {
		rounded(ctx, -4.5, -4, 9, 10, 2.5);
		ctx.fill();
		ctx.stroke();
		rounded(ctx, -2.5, -7.5, 5, 4, 1.5);
		ctx.fill();
		ctx.stroke();
	} else if (gear === 'scanner') {
		for (let i = 1; i <= 3; i++) {
			ctx.beginPath();
			ctx.arc(0, 5, i * 3.5, Math.PI, 0);
			ctx.stroke();
		}
		ctx.beginPath();
		ctx.arc(0, 5, 1.5, 0, Math.PI * 2);
		ctx.fill();
	} else {
		ctx.beginPath();
		ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.fillRect(-2.5, 2.5, 5, 3);
		ctx.strokeRect(-2.5, 2.5, 5, 3);
		ctx.beginPath();
		ctx.moveTo(-4.5, 8);
		ctx.lineTo(4.5, 8);
		ctx.stroke();
	}
	ctx.restore();
}

/** The stores, the scrapyard and the datacenter, each with its own shape */
function drawSites(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const site of SITES) {
		if (!onScreen(site.x, site.y, 240, cam, view)) continue;
		const { x, y } = site;
		ctx.save();
		ctx.translate(x, y);
		// Buildings are drawn at their real size against a person: a datacenter is not a shed
		ctx.scale(2.6, 2.6);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		const gear = gearOf(site.kind);
		if (gear) {
			// A kiosk with a striped awning in the shop's own colour
			rounded(ctx, -34, -26, 68, 46, 5);
			ctx.fillStyle = '#e8d9a8';
			ctx.fill();
			ctx.stroke();
			for (let i = 0; i < 5; i++) {
				ctx.fillStyle = i % 2 === 0 ? GEAR_COLOURS[gear] : '#ffffff';
				ctx.fillRect(-34 + i * 13.6, -34, 13.6, 10);
			}
			ctx.strokeRect(-34, -34, 68, 10);
			ctx.fillStyle = '#7dd3fc';
			ctx.fillRect(-24, -14, 18, 16);
			ctx.strokeRect(-24, -14, 18, 16);
			ctx.fillStyle = '#6a5432';
			ctx.fillRect(8, -8, 18, 28);
			ctx.strokeRect(8, -8, 18, 28);
			// What the shop sells hangs over the door
			drawGearGlyph(ctx, gear, 17, -48);
		} else if (site.kind === 'scraper') {
			// A crane over a pile of dead cards
			ctx.fillStyle = '#9aa3aa';
			ctx.fillRect(-30, -70, 8, 88);
			ctx.strokeRect(-30, -70, 8, 88);
			ctx.fillRect(-30, -70, 54, 7);
			ctx.strokeRect(-30, -70, 54, 7);
			ctx.fillRect(16, -63, 4, 26);
			ctx.strokeRect(16, -63, 4, 26);
			for (let i = 0; i < 4; i++) {
				rounded(ctx, -46 + i * 9, 6 - i * 3, 34, 13, 3);
				ctx.fillStyle = ['#3a4a3a', '#7a3a3a', '#2a3a4a', '#4a3a6a'][i];
				ctx.fill();
				ctx.stroke();
			}
			ctx.fillStyle = '#e0a93c';
			ctx.fillRect(-8, -46, 14, 10);
			ctx.strokeRect(-8, -46, 14, 10);
		} else {
			// A long hall with roof units and blinking lights
			rounded(ctx, -52, -30, 104, 48, 5);
			ctx.fillStyle = '#c8c8d8';
			ctx.fill();
			ctx.stroke();
			for (let i = 0; i < 4; i++) {
				ctx.fillStyle = '#9aa3aa';
				ctx.fillRect(-44 + i * 24, -40, 16, 10);
				ctx.strokeRect(-44 + i * 24, -40, 16, 10);
				ctx.fillStyle = (Math.floor(timeMs / 400) + i) % 2 === 0 ? '#7ff0a0' : '#3a5a3a';
				ctx.fillRect(-40 + i * 24, -22, 5, 5);
			}
			ctx.fillStyle = '#7dd3fc';
			ctx.fillRect(-14, -14, 28, 18);
			ctx.strokeRect(-14, -14, 28, 18);
		}
		ctx.restore();

		// The sign, at human scale under the building
		ctx.save();
		ctx.translate(x, y + 84);
		ctx.font = `700 15px ${DISPLAY_FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const label = art.siteName(site.kind);
		const width = ctx.measureText(label).width + 18;
		rounded(ctx, -width / 2, -10, width, 24, 7);
		ctx.fillStyle = '#ffffff';
		ctx.strokeStyle = INK;
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.fillStyle = INK;
		ctx.fillText(label, 0, 3);
		ctx.restore();
	}
}

/** The lost things: a glimmer grows as the player comes close, and the thing shows near */
function drawHidden(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	timeMs: number,
	art: GroveArt,
	cam: { x: number; y: number },
	view: { width: number; height: number }
) {
	for (const thing of HIDDEN_THINGS) {
		if (art.found.includes(thing.id)) continue;
		const distance = Math.hypot(thing.x - world.player.x, thing.y - world.player.y);
		if (distance > HIDDEN_GLIMMER || !onScreen(thing.x, thing.y, 40, cam, view)) continue;
		const near = 1 - Math.max(0, distance - HIDDEN_REACH) / (HIDDEN_GLIMMER - HIDDEN_REACH);
		const pulse = 0.65 + Math.sin(timeMs / 220) * 0.2;
		ctx.save();
		ctx.translate(thing.x, thing.y);
		// The glimmer first, then the thing itself once it is near
		ctx.globalAlpha = Math.max(0.12, near * pulse);
		const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
		glow.addColorStop(0, thing.tint);
		glow.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(0, 0, 28, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = Math.max(0.55, near);
		ctx.fillStyle = '#fffdf5';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		if (thing.id === 'drawing') {
			rounded(ctx, -12, -9, 24, 18, 2);
			ctx.fill();
			ctx.stroke();
			ctx.strokeStyle = '#e07090';
			ctx.beginPath();
			ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
			ctx.moveTo(-10, 6);
			ctx.lineTo(-5, 1);
			ctx.lineTo(0, 6);
			ctx.moveTo(2, 6);
			ctx.lineTo(6, 0);
			ctx.lineTo(10, 6);
			ctx.stroke();
		} else if (thing.id === 'card') {
			rounded(ctx, -12, -7, 24, 14, 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(-4, 0, 3.5, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = '#7dd3fc';
			ctx.fillRect(3, -3, 6, 6);
		} else if (thing.id === 'letter') {
			rounded(ctx, -12, -8, 24, 16, 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(-12, -8);
			ctx.lineTo(0, 2);
			ctx.lineTo(12, -8);
			ctx.stroke();
		} else {
			// A folded poem, a few lines showing
			rounded(ctx, -10, -12, 20, 24, 2);
			ctx.fill();
			ctx.stroke();
			ctx.strokeStyle = '#b08040';
			for (let i = 0; i < 4; i++) {
				ctx.beginPath();
				ctx.moveTo(-6, -7 + i * 4.5);
				ctx.lineTo(i === 3 ? 1 : 6, -7 + i * 4.5);
				ctx.stroke();
			}
		}
		ctx.restore();
	}
}

/** Night, rain and fog over the finished scene, in screen space */
function drawWeather(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	view: { width: number; height: number },
	timeMs: number,
	cam: { x: number; y: number },
	lightRadius: number
) {
	const phase = phaseOf(world.clockMs);
	const underground = world.layer === 'underground';
	// A cave is dark whatever the hour, and darker than any night on the surface
	const dark = underground
		? 0.8
		: Math.max(
				darknessOf(world.clockMs),
				terrainAt(world.player.x, world.player.y, 'cave') ? 0.5 : 0
			);
	const px = world.player.x - cam.x;
	const py = world.player.y - cam.y;

	if (phase === 'dusk' || phase === 'dawn') {
		ctx.fillStyle = 'rgba(255,140,60,0.16)';
		ctx.fillRect(0, 0, view.width, view.height);
	}
	if (dark > 0.01) {
		// The night closes in: only the lamp's circle stays readable, and it falls off fast
		const light = ctx.createRadialGradient(px, py, lightRadius * 0.12, px, py, lightRadius);
		light.addColorStop(0, `rgba(14,18,52,${dark * 0.05})`);
		light.addColorStop(0.5, `rgba(14,18,52,${dark * 0.4})`);
		light.addColorStop(1, `rgba(10,12,42,${dark})`);
		ctx.fillStyle = light;
		ctx.fillRect(0, 0, view.width, view.height);
		// A warm little glow right where the lamp is
		const warm = ctx.createRadialGradient(px, py, 0, px, py, lightRadius * 0.55);
		warm.addColorStop(0, `rgba(255,214,140,${0.18 * Math.min(1, dark)})`);
		warm.addColorStop(1, 'rgba(255,214,140,0)');
		ctx.fillStyle = warm;
		ctx.fillRect(0, 0, view.width, view.height);
		// Fireflies drifting over the dark: a soft halo and a bright little body
		if (dark > 0.2) {
			for (let i = 0; i < 26; i++) {
				const fx = wrap(i * 197 + Math.sin(timeMs / 2100 + i) * 40 + timeMs * 0.012, view.width);
				const fy = wrap(i * 131 + Math.cos(timeMs / 1700 + i * 2) * 30, view.height - 30) + 15;
				const blink = Math.max(0, Math.sin(timeMs / 640 + i * 1.7));
				ctx.globalAlpha = blink * 0.5 * Math.min(1, dark);
				ctx.fillStyle = '#ffe27a';
				ctx.beginPath();
				ctx.arc(fx, fy, 5, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = blink * 0.95;
				ctx.fillStyle = '#fff8c0';
				ctx.beginPath();
				ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		}
	}

	if (!underground && world.weather === 'rain') {
		ctx.strokeStyle = 'rgba(190,220,255,0.55)';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		for (let i = 0; i < 90; i++) {
			const x = (i * 137 + ((timeMs * 0.12) % 137)) % view.width;
			const y = ((i * 97 + timeMs * 0.5) % (view.height + 40)) - 20;
			ctx.moveTo(x, y);
			ctx.lineTo(x - 3, y + 16);
		}
		ctx.stroke();
	}

	if (!underground && world.weather === 'fog') {
		// A thick veil first, then slow banks rolling over it
		ctx.fillStyle = 'rgba(228,236,240,0.24)';
		ctx.fillRect(0, 0, view.width, view.height);
		for (let i = 0; i < 7; i++) {
			const drift = ((timeMs / 55 + i * 173) % (view.width + 560)) - 280;
			const y = view.height * (0.08 + (i % 5) * 0.2);
			ctx.fillStyle = `rgba(255,255,255,${0.1 + (i % 3) * 0.035})`;
			ctx.beginPath();
			ctx.ellipse(drift, y, 300, 120, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	// Vignette, so the edges of the screen fall away; it only changes with the view size
	ctx.fillStyle = vignetteOf(ctx, view);
	ctx.fillRect(0, 0, view.width, view.height);
}

/** The vignette gradient, kept until the canvas or its size changes */
let vignetteCache: {
	ctx: CanvasRenderingContext2D;
	width: number;
	height: number;
	gradient: CanvasGradient;
} | null = null;

function vignetteOf(
	ctx: CanvasRenderingContext2D,
	view: { width: number; height: number }
): CanvasGradient {
	if (
		vignetteCache &&
		vignetteCache.ctx === ctx &&
		vignetteCache.width === view.width &&
		vignetteCache.height === view.height
	) {
		return vignetteCache.gradient;
	}
	const gradient = ctx.createRadialGradient(
		view.width / 2,
		view.height / 2,
		Math.min(view.width, view.height) * 0.35,
		view.width / 2,
		view.height / 2,
		Math.max(view.width, view.height) * 0.75
	);
	gradient.addColorStop(0, 'rgba(0,0,0,0)');
	gradient.addColorStop(1, 'rgba(0,0,0,0.22)');
	vignetteCache = { ctx, width: view.width, height: view.height, gradient };
	return gradient;
}

export function drawGrove(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	view: { width: number; height: number },
	art: GroveArt
): void {
	const timeMs = world.elapsedMs;
	const cam = cameraOf(world, view);
	const underground = world.layer === 'underground' && world.underground !== null;
	// In the dark, a card outside the lamp is only a hint of a shape
	const dark =
		underground ||
		darknessOf(world.clockMs) > 0.15 ||
		terrainAt(world.player.x, world.player.y, 'cave') !== null;
	ctx.save();
	ctx.translate(-cam.x, -cam.y);
	if (underground) {
		drawUnderground(ctx, world, cam, view, timeMs, art);
	} else {
		drawGround(ctx, cam, view);
		drawRegions(ctx, art, cam, view);
		drawTerrain(ctx, timeMs, cam, view);
		drawNature(ctx, cam, view, timeMs);
		drawSiliconLife(ctx, timeMs, cam, view);
		for (const spawn of world.spawns) {
			if (spawn.underground || !onScreen(spawn.x, spawn.y, 48, cam, view)) continue;
			const lit =
				!dark || Math.hypot(spawn.x - world.player.x, spawn.y - world.player.y) <= art.lightRadius;
			// A card a squad mate is cutting fades: it is theirs for now
			drawSpawn(ctx, spawn, timeMs, (lit ? 1 : 0.12) * (spawn.claimedBy === undefined ? 1 : 0.45));
		}
		drawSites(ctx, timeMs, art, cam, view);
		drawPortals(ctx, timeMs, art, cam, view);
		drawNpcs(ctx, timeMs, art, cam, view);
		drawJacket(ctx, world, timeMs, art);
		drawHidden(ctx, world, timeMs, art, cam, view);
		drawPlayer(ctx, world, timeMs, art);
		drawFriends(ctx, timeMs, art, cam, view);
	}
	ctx.restore();
	drawWeather(ctx, world, view, timeMs, cam, art.lightRadius);
	if (!underground) drawFriendTags(ctx, art, cam, view);
}
