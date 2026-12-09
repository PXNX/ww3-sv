/*
 * Draws the Grove world on a canvas: the chip regions on one big map, the cards growing there,
 * the player walking between them, Jensen's jacket when it drifts in, and the weather and
 * day/night light over it all. Everything is in world units, shifted by the camera; only the
 * weather layer works in screen space.
 */
import { RARITY_SPECS, cardById, mutationById, regionById, type RegionId } from './cards.js';
import {
	REGION_AREAS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	darknessOf,
	phaseOf,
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

export interface GroveArt {
	/** Jensen's floating jacket, once loaded */
	jacket: CanvasImageSource | null;
	regionName: (region: RegionId) => string;
	look: GroveLook;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Where the camera is: follows the player and never shows past the map */
export function cameraOf(world: WorldState, view: { width: number; height: number }) {
	const x =
		view.width >= WORLD_WIDTH
			? (WORLD_WIDTH - view.width) / 2
			: clamp(world.player.x - view.width / 2, 0, WORLD_WIDTH - view.width);
	const y =
		view.height >= WORLD_HEIGHT
			? (WORLD_HEIGHT - view.height) / 2
			: clamp(world.player.y - view.height / 2, 0, WORLD_HEIGHT - view.height);
	return { x, y };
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
	ctx.fillStyle = '#7a845c';
	ctx.fillRect(cam.x, cam.y, view.width, view.height);
	const left = Math.max(cam.x, 0);
	const top = Math.max(cam.y, 0);
	const right = Math.min(cam.x + view.width, WORLD_WIDTH);
	const bottom = Math.min(cam.y + view.height, WORLD_HEIGHT);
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

		drawSkyline(ctx, area.id, area.x, area.y - area.radius * 0.45);

		// The signpost at the bottom of the clearing
		const signY = area.y + area.radius * 0.5;
		ctx.fillStyle = '#6a5432';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		ctx.fillRect(area.x - 4, signY, 8, 46);
		ctx.strokeRect(area.x - 4, signY, 8, 46);
		rounded(ctx, area.x - 82, signY - 34, 164, 40, 8);
		ctx.fillStyle = '#e8d9a8';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = INK;
		ctx.font = `700 17px ${DISPLAY_FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const name = art.regionName(area.id);
		ctx.fillText(name.length > 20 ? `${name.slice(0, 19)}…` : name, area.x, signY - 13);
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
	const heights = [42, 62, 34];
	for (let i = 0; i < 3; i++) {
		const w = 40;
		const h = heights[i];
		const bx = (i - 1) * 48 - w / 2;
		ctx.fillStyle = colours[region];
		ctx.fillRect(bx, -h, w, h);
		ctx.strokeRect(bx, -h, w, h);
		ctx.fillStyle = '#7dd3fc';
		for (let row = 0; row < Math.floor(h / 14); row++) {
			ctx.fillRect(bx + 8, -h + 8 + row * 14, 8, 6);
			ctx.fillRect(bx + 24, -h + 8 + row * 14, 8, 6);
		}
	}
	ctx.restore();
}

/** A growing card: a mini graphics card on a little stem */
function drawSpawn(ctx: CanvasRenderingContext2D, spawn: WorldSpawn, timeMs: number) {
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
	// The rarity glow
	ctx.shadowColor = spec.color;
	ctx.shadowBlur = 12;
	rounded(ctx, x, y, w, h, 3);
	ctx.fillStyle = card.shroud;
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = spec.color;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	// Fans
	ctx.fillStyle = '#d8d8d0';
	for (let i = 0; i < card.fans; i++) {
		const fx = x + 6 + (i * (w - 12)) / Math.max(1, card.fans - 1 || 1);
		ctx.beginPath();
		ctx.arc(card.fans === 1 ? x + w / 2 : fx, y + h / 2, 3.4, 0, Math.PI * 2);
		ctx.fill();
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
function drawPlayer(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	timeMs: number,
	art: GroveArt
) {
	const { x, y, facing, moving } = world.player;
	const walk = moving ? Math.sin(timeMs / 90) : 0;
	ctx.save();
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
	ctx.fillStyle = art.look.shirt;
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
	ctx.fillStyle = art.look.skin;
	ctx.fill();
	ctx.stroke();
	// Hair as a cap
	ctx.beginPath();
	ctx.arc(0, -20, 9, Math.PI, 0);
	ctx.fillStyle = art.look.hair;
	ctx.fill();
	ctx.stroke();

	// Eyes looking the way the player walks
	const eye = facing >= 0 ? 2.5 : -2.5;
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(-3 + eye * 0.4, -18, 1.4, 0, Math.PI * 2);
	ctx.arc(3 + eye * 0.4, -18, 1.4, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

/** Night, rain and fog over the finished scene, in screen space */
function drawWeather(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	view: { width: number; height: number },
	timeMs: number,
	cam: { x: number; y: number }
) {
	const phase = phaseOf(world.clockMs);
	const dark = darknessOf(world.clockMs);
	const px = world.player.x - cam.x;
	const py = world.player.y - cam.y;

	if (phase === 'dusk' || phase === 'dawn') {
		ctx.fillStyle = 'rgba(255,150,70,0.10)';
		ctx.fillRect(0, 0, view.width, view.height);
	}
	if (dark > 0.01) {
		// A lit circle around the player instead of a flat dark screen
		const light = ctx.createRadialGradient(px, py, 60, px, py, 300);
		light.addColorStop(0, `rgba(18,22,60,${dark * 0.2})`);
		light.addColorStop(1, `rgba(18,22,60,${dark})`);
		ctx.fillStyle = light;
		ctx.fillRect(0, 0, view.width, view.height);
	}

	if (world.weather === 'rain') {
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

	if (world.weather === 'fog') {
		for (let i = 0; i < 4; i++) {
			const drift = ((timeMs / 40 + i * 260) % (view.width + 400)) - 200;
			ctx.fillStyle = 'rgba(255,255,255,0.09)';
			ctx.beginPath();
			ctx.ellipse(drift, view.height * (0.25 + i * 0.18), 260, 90, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	// Vignette, so the edges of the screen fall away
	const vignette = ctx.createRadialGradient(
		view.width / 2,
		view.height / 2,
		Math.min(view.width, view.height) * 0.35,
		view.width / 2,
		view.height / 2,
		Math.max(view.width, view.height) * 0.75
	);
	vignette.addColorStop(0, 'rgba(0,0,0,0)');
	vignette.addColorStop(1, 'rgba(0,0,0,0.22)');
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, view.width, view.height);
}

export function drawGrove(
	ctx: CanvasRenderingContext2D,
	world: WorldState,
	view: { width: number; height: number },
	art: GroveArt
): void {
	const timeMs = world.elapsedMs;
	const cam = cameraOf(world, view);
	ctx.save();
	ctx.translate(-cam.x, -cam.y);
	drawGround(ctx, cam, view);
	drawRegions(ctx, art, cam, view);
	for (const spawn of world.spawns) drawSpawn(ctx, spawn, timeMs);
	drawJacket(ctx, world, timeMs, art);
	drawPlayer(ctx, world, timeMs, art);
	ctx.restore();
	drawWeather(ctx, world, view, timeMs, cam);
}
