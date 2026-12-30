/*
 * Draws the scope: the terrain and every contact as the active sensor sees them, the lock-on
 * ring, missiles, blasts and smoke, and the camera overlay (brackets, ticks, reticle, minimap).
 * Everything is procedural; nothing here changes game state. The context is expected to be scaled
 * so that one unit is one world unit of the VIEW_W by VIEW_H scope.
 */
import {
	AA_RADIUS,
	MAP_H,
	MAP_W,
	MISSILE_FLIGHT_S,
	VIEW_H,
	VIEW_SCALE,
	VIEW_W,
	type View
} from './config.js';
import { cachedGradient } from '../gradients.js';
import type { Contact, Sensor } from './contacts.js';
import type { Run, Track } from './run.js';
import type { Road, Terrain } from './terrain.js';

export interface RenderState {
	run: Run;
	/** Milliseconds since the page started drawing; drives animation only */
	timeMs: number;
	/** Milliseconds of sensor-switch static left */
	switchMs: number;
	/** A red or white flash over the whole scope that fades out, in milliseconds left */
	flashMs: number;
	flashBad: boolean;
	/** Drops the flicker, sweep and drift animations; the picture itself stays complete */
	reducedMotion?: boolean;
}

const INK = '#111111';

const ACCENT: Record<Sensor, string> = { eo: '#ffd84a', ir: '#ffffff', sar: '#7dffb0' };
const LABEL: Record<Sensor, string> = {
	eo: 'EO · DAY OPTICAL',
	ir: 'IR · WHITE HOT',
	sar: 'SAR · X-BAND'
};

/** What the platform line of the HUD calls each view */
const VIEW_LABEL: Record<View, string> = {
	fpv: 'FPV · DRONE CAM',
	satellite: 'SAT · ORBIT',
	uav: 'UAV · PREDATOR'
};

/** Screen pixels per world unit for the active view */
const viewScale = (view: View) => VIEW_SCALE[view];

/** Positive remainder, so scrolled grids and ticks never jump */
const mod = (v: number, m: number) => ((v % m) + m) % m;

interface GroundPalette {
	base: string;
	fields: string[];
	furrow: string;
	field: string;
	wood: string;
	woodLine: string;
	road: string;
	roadEdge: string;
	house: string;
	roofs: string[];
	line: number;
}

const GROUND: Record<Sensor, GroundPalette> = {
	eo: {
		base: '#c7c08a',
		fields: ['#d6cf98', '#bfc882', '#dfd59f', '#b3c27c'],
		furrow: 'rgba(17,17,17,0.13)',
		field: INK,
		wood: '#5f8a4a',
		woodLine: '#3f6a34',
		road: '#ece5c4',
		roadEdge: INK,
		house: '#b5b08a',
		roofs: ['#a88a74', '#8a7a6c', '#80706a'],
		line: 2
	},
	ir: {
		base: '#202020',
		fields: ['#2b2b2b', '#303030', '#262626', '#343434'],
		furrow: 'rgba(255,255,255,0.03)',
		field: 'rgba(0,0,0,0.5)',
		wood: '#454545',
		woodLine: '#3a3a3a',
		road: '#181818',
		roadEdge: '#101010',
		house: '#404040',
		roofs: ['#383838', '#323232', '#3a3a3a'],
		line: 1
	},
	sar: {
		base: '#12201a',
		fields: ['#17271f', '#1a2d23', '#14231b', '#1d3226'],
		furrow: 'rgba(125,255,176,0.06)',
		field: 'rgba(0,0,0,0.35)',
		wood: '#4d7a5e',
		woodLine: '#3a6249',
		road: '#050b08',
		roadEdge: '#030605',
		house: '#5a7a6e',
		roofs: ['#4a6a5c', '#5e7a6a', '#527a5e'],
		line: 1
	}
};

let noiseTile: HTMLCanvasElement | null = null;

function noise(): HTMLCanvasElement {
	if (noiseTile) return noiseTile;
	const tile = document.createElement('canvas');
	tile.width = tile.height = 96;
	const c = tile.getContext('2d')!;
	const data = c.createImageData(96, 96);
	for (let i = 0; i < data.data.length; i += 4) {
		const v = Math.random() * 255;
		data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
		data.data[i + 3] = 255;
	}
	c.putImageData(data, 0, 0);
	noiseTile = tile;
	return tile;
}

/** A stable pseudo-random number in [0, 1) for a seed and a slot */
function hash(seed: number, slot: number): number {
	const s = Math.sin(seed * 127.1 + slot * 311.7) * 43758.5453;
	return s - Math.floor(s);
}

// ---------- ground texture ----------

/** One tiling ground texture per sensor, painted once and repeated over the whole map */
const groundTiles: Partial<Record<Sensor, HTMLCanvasElement>> = {};

function groundTile(sensor: Sensor): HTMLCanvasElement {
	const cached = groundTiles[sensor];
	if (cached) return cached;
	const p = GROUND[sensor];
	const size = 192;
	const tile = document.createElement('canvas');
	tile.width = tile.height = size;
	const c = tile.getContext('2d')!;
	c.fillStyle = p.base;
	c.fillRect(0, 0, size, size);

	// Soft tonal patches, drawn nine times so the tile repeats without visible seams
	const patch = (x: number, y: number, r: number, tone: string) => {
		for (const ox of [-size, 0, size]) {
			for (const oy of [-size, 0, size]) {
				const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
				g.addColorStop(0, tone);
				g.addColorStop(1, 'rgba(0,0,0,0)');
				c.fillStyle = g;
				c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
			}
		}
	};
	for (let i = 0; i < 18; i++) {
		const light = hash(i, 1) > 0.5;
		const tone =
			sensor === 'eo'
				? light
					? 'rgba(255,248,214,0.10)'
					: 'rgba(58,50,22,0.10)'
				: sensor === 'ir'
					? light
						? 'rgba(255,255,255,0.035)'
						: 'rgba(0,0,0,0.14)'
					: light
						? 'rgba(125,255,176,0.06)'
						: 'rgba(0,0,0,0.16)';
		patch(hash(i, 2) * size, hash(i, 3) * size, 16 + hash(i, 4) * 52, tone);
	}

	// Grain: fine speckle so large fields never look like flat vector fills
	for (let i = 0; i < 2200; i++) {
		const v = Math.random();
		c.fillStyle =
			sensor === 'eo'
				? `rgba(36,32,14,${0.02 + v * 0.05})`
				: sensor === 'ir'
					? `rgba(255,255,255,${0.015 + v * 0.03})`
					: `rgba(125,255,176,${0.015 + v * 0.035})`;
		c.fillRect(Math.random() * size, Math.random() * size, 1, 1);
	}
	groundTiles[sensor] = tile;
	return tile;
}

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	c.beginPath();
	if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r);
	else c.rect(x, y, w, h);
}

function fillStroke(c: CanvasRenderingContext2D, fill: string) {
	c.fillStyle = fill;
	c.fill();
	if (c.lineWidth > 0) c.stroke();
}

function box(
	c: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	fill: string
) {
	c.beginPath();
	c.rect(x, y, w, h);
	fillStroke(c, fill);
}

function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
	c.beginPath();
	c.arc(x, y, r, 0, Math.PI * 2);
	fillStroke(c, fill);
}

// ---------- terrain ----------

/** Strokes a road's polyline into the current path */
function traceRoad(c: CanvasRenderingContext2D, road: Road) {
	c.beginPath();
	road.points.forEach((pt, i) => (i === 0 ? c.moveTo(pt.x, pt.y) : c.lineTo(pt.x, pt.y)));
}

/** One building footprint: a drop shadow, a body and a pitched roof with a ridge line */
function drawStructure(
	c: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	p: GroundPalette,
	sensor: Sensor,
	roof = 0
) {
	c.fillStyle = 'rgba(0,0,0,0.20)';
	c.fillRect(x + 2, y + 3, w, h);
	c.fillStyle = p.house;
	c.fillRect(x, y, w, h);
	c.strokeStyle = sensor === 'eo' ? INK : p.house;
	c.lineWidth = p.line;
	if (p.line > 0) c.strokeRect(x, y, w, h);
	c.fillStyle = p.roofs[roof % p.roofs.length];
	c.fillRect(x, y, w, h * 0.55);
	c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.55)' : 'rgba(255,255,255,0.10)';
	c.lineWidth = 1;
	c.beginPath();
	c.moveTo(x, y + h * 0.55);
	c.lineTo(x + w, y + h * 0.55);
	c.stroke();
}

/** A river ribbon with banks; water is dark in IR and black in SAR, where it has no return */
function drawRiver(c: CanvasRenderingContext2D, terrain: Terrain, sensor: Sensor) {
	if (terrain.river.length < 2) return;
	const trace = () => {
		c.beginPath();
		terrain.river.forEach((pt, i) => (i === 0 ? c.moveTo(pt.x, pt.y) : c.lineTo(pt.x, pt.y)));
	};
	trace();
	c.strokeStyle = sensor === 'eo' ? '#a89f76' : sensor === 'ir' ? '#2c2c2c' : '#24452f';
	c.lineWidth = 30;
	c.stroke();
	trace();
	c.strokeStyle = sensor === 'eo' ? '#87b3c2' : sensor === 'ir' ? '#0b0b0b' : '#030806';
	c.lineWidth = 22;
	c.stroke();
	if (sensor === 'eo') {
		trace();
		c.strokeStyle = 'rgba(255,255,255,0.35)';
		c.lineWidth = 2;
		c.setLineDash([14, 20]);
		c.stroke();
		c.setLineDash([]);
	} else if (sensor === 'sar') {
		trace();
		c.strokeStyle = 'rgba(125,255,176,0.25)';
		c.lineWidth = 1.5;
		c.setLineDash([3, 7]);
		c.stroke();
		c.setLineDash([]);
	}
}

/** A town block: a paved base with a grid of small roofs and courtyards */
function drawBlock(
	c: CanvasRenderingContext2D,
	b: { x: number; y: number; w: number; h: number },
	sensor: Sensor,
	p: GroundPalette
) {
	const left = b.x - b.w / 2;
	const top = b.y - b.h / 2;
	c.save();
	c.fillStyle =
		sensor === 'eo'
			? 'rgba(150,140,110,0.45)'
			: sensor === 'ir'
				? 'rgba(52,52,52,0.55)'
				: 'rgba(28,52,40,0.7)';
	c.fillRect(left, top, b.w, b.h);
	c.strokeStyle = p.field;
	c.lineWidth = p.line;
	c.strokeRect(left, top, b.w, b.h);
	const cell = 27;
	for (let y = top + 5; y < top + b.h - 12; y += cell) {
		for (let x = left + 5; x < left + b.w - 12; x += cell) {
			if (hash(x, y) > 0.86) continue;
			const w = 9 + hash(x + y, 1) * 11;
			const h = 8 + hash(x - y, 2) * 11;
			c.fillStyle = p.roofs[Math.floor(hash(x * y, 3) * p.roofs.length)];
			c.fillRect(x, y, w, h);
			c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.45)' : 'rgba(0,0,0,0.30)';
			c.lineWidth = 1;
			c.strokeRect(x, y, w, h);
		}
	}
	c.restore();
}

/** A tree seen from above: shadow, canopy, outline and a sunlit crown */
function drawTree(
	c: CanvasRenderingContext2D,
	tree: { x: number; y: number; r: number },
	p: GroundPalette,
	sensor: Sensor
) {
	if (sensor !== 'ir') {
		c.fillStyle = sensor === 'eo' ? 'rgba(0,0,0,0.20)' : 'rgba(0,0,0,0.35)';
		c.beginPath();
		c.arc(tree.x + 3, tree.y + 4, tree.r, 0, Math.PI * 2);
		c.fill();
	}
	c.beginPath();
	c.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
	c.fillStyle = p.wood;
	c.fill();
	c.strokeStyle = p.woodLine;
	c.lineWidth = p.line;
	c.stroke();
	c.fillStyle =
		sensor === 'eo'
			? 'rgba(255,255,255,0.10)'
			: sensor === 'ir'
				? 'rgba(255,255,255,0.05)'
				: 'rgba(255,255,255,0.08)';
	c.beginPath();
	c.arc(tree.x - tree.r * 0.3, tree.y - tree.r * 0.3, tree.r * 0.55, 0, Math.PI * 2);
	c.fill();
}

/** A lattice power pylon with its shadow */
function drawPylon(
	c: CanvasRenderingContext2D,
	pylon: { x: number; y: number; h: number },
	sensor: Sensor
) {
	const baseY = pylon.y + pylon.h;
	c.strokeStyle = 'rgba(0,0,0,0.22)';
	c.lineWidth = 2;
	c.beginPath();
	c.moveTo(pylon.x, baseY);
	c.lineTo(pylon.x + pylon.h * 0.5, baseY + 2);
	c.stroke();
	c.strokeStyle = sensor === 'eo' ? '#6f6f66' : sensor === 'ir' ? '#6a6a6a' : '#7dffb0';
	c.lineWidth = 2;
	c.beginPath();
	c.moveTo(pylon.x - 6, baseY);
	c.lineTo(pylon.x, pylon.y);
	c.lineTo(pylon.x + 6, baseY);
	for (const k of [0.3, 0.55, 0.8]) {
		const y = baseY - pylon.h * k;
		const w = 6 * (1 - k) + 1.5;
		c.moveTo(pylon.x - w, y);
		c.lineTo(pylon.x + w, y);
	}
	c.stroke();
	c.fillStyle = sensor === 'eo' ? '#8a8a80' : sensor === 'ir' ? '#7a7a7a' : '#7dffb0';
	c.beginPath();
	c.arc(pylon.x, pylon.y, 3.5, 0, Math.PI * 2);
	c.fill();
}

function drawTerrain(c: CanvasRenderingContext2D, terrain: Terrain, sensor: Sensor, run: Run) {
	const p = GROUND[sensor];
	const halfW = VIEW_W / (2 * viewScale(run.view)) + 30;
	const halfH = VIEW_H / (2 * viewScale(run.view)) + 30;
	const x0 = run.cam.x - halfW;
	const x1 = run.cam.x + halfW;
	const y0 = run.cam.y - halfH;
	const y1 = run.cam.y + halfH;
	const seen = (x: number, y: number, w: number, h: number) =>
		x < x1 && x + w > x0 && y < y1 && y + h > y0;

	c.fillStyle = c.createPattern(groundTile(sensor), 'repeat') ?? p.base;
	// A margin of ground beyond the theatre, so a shake at the map edge never shows a gap
	c.fillRect(-60, -60, MAP_W + 120, MAP_H + 120);
	c.lineJoin = 'round';
	c.lineCap = 'round';

	for (const f of terrain.fields) {
		if (!seen(f.x, f.y, f.w, f.h)) continue;
		c.fillStyle = p.fields[f.tone % p.fields.length];
		c.fillRect(f.x, f.y, f.w, f.h);
		c.strokeStyle = p.furrow;
		c.lineWidth = 1;
		c.beginPath();
		if (f.vertical) {
			for (let x = f.x + 9; x < f.x + f.w; x += 9) {
				c.moveTo(x, f.y);
				c.lineTo(x, f.y + f.h);
			}
		} else {
			for (let y = f.y + 9; y < f.y + f.h; y += 9) {
				c.moveTo(f.x, y);
				c.lineTo(f.x + f.w, y);
			}
		}
		c.stroke();
		// Some fields are orchards: a regular grid of small crowns
		if (hash(f.x + f.y, 7) > 0.78) {
			c.fillStyle =
				sensor === 'eo'
					? 'rgba(70,96,48,0.55)'
					: sensor === 'ir'
						? 'rgba(255,255,255,0.10)'
						: 'rgba(125,255,176,0.20)';
			for (let x = f.x + 12; x < f.x + f.w - 6; x += 18) {
				for (let y = f.y + 12; y < f.y + f.h - 6; y += 18) {
					c.beginPath();
					c.arc(x, y, 2.4, 0, Math.PI * 2);
					c.fill();
				}
			}
		}
		c.strokeStyle = p.field;
		c.lineWidth = p.line;
		c.strokeRect(f.x, f.y, f.w, f.h);
		// Hedgerows: a dashed green seam around the field
		c.save();
		c.setLineDash([5, 4]);
		c.lineWidth = sensor === 'eo' ? 2.5 : 1.5;
		c.strokeStyle =
			sensor === 'eo'
				? 'rgba(63,106,52,0.75)'
				: sensor === 'ir'
					? 'rgba(255,255,255,0.06)'
					: 'rgba(125,255,176,0.16)';
		c.strokeRect(f.x + 1.5, f.y + 1.5, f.w - 3, f.h - 3);
		c.restore();
	}

	// The river runs under the roads, so the bridges cross it
	drawRiver(c, terrain, sensor);

	for (const road of terrain.roads) {
		traceRoad(c, road);
		c.strokeStyle = p.roadEdge;
		c.lineWidth = road.width + p.line * 2 + 2;
		c.stroke();
		traceRoad(c, road);
		c.strokeStyle = p.road;
		c.lineWidth = road.width;
		c.stroke();
		// A lighter crown down the middle of the tarmac
		traceRoad(c, road);
		c.strokeStyle = sensor === 'eo' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.05)';
		c.lineWidth = Math.max(2, road.width * 0.28);
		c.stroke();
		if (sensor === 'eo') {
			traceRoad(c, road);
			c.strokeStyle = 'rgba(17,17,17,0.35)';
			c.lineWidth = 1.5;
			c.setLineDash([8, 9]);
			c.stroke();
			c.setLineDash([]);
		}
	}

	for (const w of terrain.woods) {
		if (!seen(w.x - 50, w.y - 50, 100, 100)) continue;
		for (const tree of w.trees) drawTree(c, tree, p, sensor);
	}

	// Villages: a faint settlement halo with a green and a well at its heart
	for (const v of terrain.villages) {
		if (!seen(v.x - v.r, v.y - v.r, v.r * 2, v.r * 2)) continue;
		c.save();
		c.fillStyle =
			sensor === 'eo'
				? 'rgba(95,138,74,0.20)'
				: sensor === 'ir'
					? 'rgba(255,255,255,0.03)'
					: 'rgba(125,255,176,0.05)';
		c.beginPath();
		c.arc(v.x, v.y, v.r * 0.55, 0, Math.PI * 2);
		c.fill();
		c.strokeStyle =
			sensor === 'eo'
				? 'rgba(96,78,44,0.30)'
				: sensor === 'ir'
					? 'rgba(255,255,255,0.05)'
					: 'rgba(125,255,176,0.10)';
		c.lineWidth = 1.5;
		c.setLineDash([4, 7]);
		c.beginPath();
		c.ellipse(v.x, v.y, v.r, v.r * 0.82, 0, 0, Math.PI * 2);
		c.stroke();
		c.setLineDash([]);
		c.fillStyle = sensor === 'eo' ? 'rgba(60,60,50,0.6)' : 'rgba(255,255,255,0.2)';
		c.beginPath();
		c.arc(v.x, v.y, 2.5, 0, Math.PI * 2);
		c.fill();
		c.restore();
	}

	// Town blocks, with a red frame when a hostile is hiding among the buildings
	for (const b of terrain.blocks) {
		if (!seen(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h)) continue;
		drawBlock(c, b, sensor, p);
		const nearSoldier = run.tracks.some(
			(t) =>
				t.status === 'open' &&
				t.contact.role === 'hostile' &&
				Math.hypot(t.contact.x - b.x, t.contact.y - b.y) < 70
		);
		if (nearSoldier) {
			c.strokeStyle = '#e5484d';
			c.lineWidth = 3;
			c.strokeRect(b.x - b.w / 2 + 2, b.y - b.h / 2 + 2, b.w - 4, b.h - 4);
		}
	}

	for (const h of terrain.houses) {
		if (!seen(h.x - 10, h.y - 10, 30, 30)) continue;
		drawStructure(c, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, p, sensor, h.roof);
	}

	for (const b of terrain.barns ?? []) {
		if (!seen(b.x - 20, b.y - 20, 50, 50)) continue;
		drawStructure(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, p, sensor, 0);
		// A big sliding door on the long wall
		c.fillStyle = sensor === 'eo' ? 'rgba(17,17,17,0.35)' : 'rgba(0,0,0,0.35)';
		c.fillRect(b.x - b.w * 0.18, b.y + b.h * 0.12, b.w * 0.36, b.h * 0.32);
	}

	for (const w of terrain.warehouses ?? []) {
		if (!seen(w.x - w.w, w.y - w.h, w.w * 2, w.h * 2)) continue;
		drawStructure(c, w.x - w.w / 2, w.y - w.h / 2, w.w, w.h, p, sensor, 1);
		c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.35)' : 'rgba(255,255,255,0.08)';
		c.lineWidth = 1;
		c.beginPath();
		for (let x = w.x - w.w / 2 + 5; x < w.x + w.w / 2; x += 7) {
			c.moveTo(x, w.y - w.h / 2 + 2);
			c.lineTo(x, w.y - w.h / 2 + w.h * 0.52);
		}
		c.stroke();
	}

	for (const b of terrain.bunkers ?? []) {
		if (!seen(b.x - b.w, b.y - b.h, b.w * 2, b.h * 2)) continue;
		const x = b.x - b.w / 2;
		const y = b.y - b.h / 2;
		c.fillStyle = 'rgba(0,0,0,0.4)';
		c.fillRect(x + 3, y + 3, b.w, b.h);
		c.fillStyle = sensor === 'ir' ? '#4a4a4a' : sensor === 'sar' ? '#6b8a7a' : '#8f8a78';
		c.fillRect(x, y, b.w, b.h);
		c.strokeStyle = sensor === 'eo' ? INK : '#0a0a0a';
		c.lineWidth = 4;
		c.strokeRect(x, y, b.w, b.h);
		c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.5)' : 'rgba(255,255,255,0.12)';
		c.lineWidth = 1.5;
		c.strokeRect(x + 4, y + 4, b.w - 8, b.h - 8);
	}

	for (const s of terrain.substations ?? []) {
		if (!seen(s.x - 30, s.y - 30, 60, 60)) continue;
		c.save();
		c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.6)' : 'rgba(255,255,255,0.18)';
		c.lineWidth = 1.5;
		c.setLineDash([3, 3]);
		c.strokeRect(s.x - s.w / 2 - 7, s.y - s.h / 2 - 7, s.w + 14, s.h + 14);
		c.restore();
		box(c, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, p.house);
		c.fillStyle = p.roofs[2];
		c.fillRect(s.x - s.w / 2 + 3, s.y - s.h / 2 + 3, s.w - 6, s.h - 10);
		c.strokeStyle = sensor === 'eo' ? '#777' : 'rgba(255,255,255,0.3)';
		c.lineWidth = 1.5;
		for (let i = 0; i < 3; i++) {
			const px = s.x - s.w / 3 + i * (s.w / 3);
			c.beginPath();
			c.moveTo(px, s.y - s.h / 2);
			c.lineTo(px, s.y - s.h / 2 - 8);
			c.stroke();
		}
	}

	// Power lines strung between the pylons, then the masts themselves
	const pylons = terrain.pylons ?? [];
	for (let i = 1; i < pylons.length; i++) {
		const a = pylons[i - 1];
		const b = pylons[i];
		if (
			!seen(
				Math.min(a.x, b.x) - 20,
				Math.min(a.y, b.y) - a.h - 40,
				Math.abs(a.x - b.x) + 40,
				Math.abs(a.y - b.y) + a.h + b.h + 80
			)
		) {
			continue;
		}
		c.strokeStyle = sensor === 'eo' ? 'rgba(17,17,17,0.45)' : 'rgba(255,255,255,0.10)';
		c.lineWidth = 1.2;
		for (const off of [-4, 4]) {
			c.beginPath();
			c.moveTo(a.x + off, a.y - a.h);
			c.quadraticCurveTo(
				(a.x + b.x) / 2 + off,
				Math.max(a.y - a.h, b.y - b.h) + 30,
				b.x + off,
				b.y - b.h
			);
			c.stroke();
		}
	}
	for (const pylon of pylons) {
		if (!seen(pylon.x - 8, pylon.y - 8, 20, pylon.h + 20)) continue;
		drawPylon(c, pylon, sensor);
	}

	// Cloud shadows drifting over the ground: atmosphere for EO and IR, nothing for SAR
	if (sensor !== 'sar') {
		const t = run.clock * 8;
		for (let i = 0; i < 3; i++) {
			const x = mod(hash(i, 11) * MAP_W + t, MAP_W + 400) - 200;
			const y = hash(i, 12) * MAP_H + Math.sin(run.clock * 0.05 + i * 2) * 40;
			const g = c.createRadialGradient(x, y, 10, x, y, 170);
			g.addColorStop(0, sensor === 'ir' ? 'rgba(0,0,0,0.10)' : 'rgba(20,25,15,0.07)');
			g.addColorStop(1, 'rgba(0,0,0,0)');
			c.fillStyle = g;
			c.beginPath();
			c.ellipse(x, y, 190, 110, 0.35, 0, Math.PI * 2);
			c.fill();
		}
	}

	for (const br of terrain.bridges ?? []) {
		if (!seen(br.x - br.w, br.y - 20, br.w * 2, 40)) continue;
		c.fillStyle = 'rgba(0,0,0,0.28)';
		c.fillRect(br.x - br.w / 2 + 3, br.y - 3, br.w, 12);
		c.fillStyle = sensor === 'eo' ? '#c9c1a0' : sensor === 'ir' ? '#3a3a3a' : '#527a68';
		c.fillRect(br.x - br.w / 2, br.y - 6, br.w, 12);
		c.strokeStyle = sensor === 'eo' ? INK : 'rgba(0,0,0,0.6)';
		c.lineWidth = 1.5;
		c.strokeRect(br.x - br.w / 2, br.y - 6, br.w, 12);
		c.beginPath();
		for (let x = br.x - br.w / 2 + 4; x < br.x + br.w / 2; x += 6) {
			c.moveTo(x, br.y - 5);
			c.lineTo(x, br.y + 5);
		}
		c.stroke();
		c.lineWidth = 2;
		c.beginPath();
		c.moveTo(br.x - br.w / 2, br.y - 6);
		c.lineTo(br.x + br.w / 2, br.y - 6);
		c.moveTo(br.x - br.w / 2, br.y + 6);
		c.lineTo(br.x + br.w / 2, br.y + 6);
		c.stroke();
	}
}

// ---------- contacts ----------

interface Look {
	body: string;
	dark: string;
	light: string;
	glass: string;
	line: string;
	lineWidth: number;
}

const CIVILIAN_PAINT = ['#e5484d', '#4fa8d8', '#f2efe2', '#ddb93c', '#d9823b'];

/** How a contact looks to a sensor, or null when the sensor does not see it at all */
function lookFor(contact: Contact, sensor: Sensor): Look | null {
	if (sensor === 'eo') {
		if (contact.olive) {
			return {
				body: '#6f7f3c',
				dark: '#3f4b23',
				light: '#8a9a50',
				glass: '#2c3a28',
				line: INK,
				lineWidth: 2
			};
		}
		const paint = CIVILIAN_PAINT[Math.floor(hash(contact.id, 1) * CIVILIAN_PAINT.length)];
		return {
			body: contact.kind === 'herd' ? '#f4f1e6' : paint,
			dark: '#2b2b2b',
			light: '#ffffff',
			glass: '#27425a',
			line: INK,
			lineWidth: 2
		};
	}
	if (sensor === 'ir') {
		return contact.hot
			? {
					body: '#ffffff',
					dark: '#dcdcdc',
					light: '#ffffff',
					glass: '#9a9a9a',
					line: 'rgba(0,0,0,0)',
					lineWidth: 0
				}
			: {
					body: '#41464b',
					dark: '#2f3338',
					light: '#4b5157',
					glass: '#25282b',
					line: '#5a616b',
					lineWidth: 1
				};
	}
	if (!contact.metal) return null;
	return {
		body: '#e9fff1',
		dark: '#a9ecc4',
		light: '#ffffff',
		glass: '#7fcfa0',
		line: '#0d2417',
		lineWidth: 1
	};
}

/** Kinds that do not turn with a heading */
const UPRIGHT = new Set(['aa', 'command', 'troops', 'herd', 'radar', 'mortar', 'supply']);

function drawSprite(c: CanvasRenderingContext2D, contact: Contact, look: Look, timeMs: number) {
	c.save();
	c.translate(contact.x, contact.y);
	if (!UPRIGHT.has(contact.kind)) c.rotate(contact.heading);
	c.lineWidth = look.lineWidth;
	c.strokeStyle = look.line;
	c.lineJoin = 'round';

	switch (contact.kind) {
		case 'tank':
			box(c, -17, -11, 34, 5, look.dark);
			box(c, -17, 6, 34, 5, look.dark);
			rrect(c, -15, -7, 30, 14, 3);
			fillStroke(c, look.body);
			disc(c, -1, 0, 6.5, look.light);
			box(c, 4, -1.6, 17, 3.2, look.dark);
			break;
		case 'truck':
			box(c, -17, -8, 22, 16, look.body);
			box(c, 5, -7, 12, 14, look.dark);
			box(c, 12, -5, 3.5, 10, look.glass);
			break;
		case 'artillery':
			box(c, -12, -11, 8, 4, look.dark);
			box(c, -12, 7, 8, 4, look.dark);
			rrect(c, -15, -7, 22, 14, 3);
			fillStroke(c, look.body);
			box(c, 2, -2.2, 28, 4.4, look.dark);
			box(c, 26, -3.2, 5, 6.4, look.dark);
			break;
		case 'aa': {
			rrect(c, -11, -11, 22, 22, 3);
			fillStroke(c, look.body);
			for (const tilt of [-0.4, 0.4]) {
				c.save();
				c.rotate(tilt);
				box(c, -3, -19, 6, 17, look.dark);
				c.restore();
			}
			c.beginPath();
			c.ellipse(0, 3, 8 * Math.abs(Math.cos(timeMs / 450)) + 1.5, 8, 0, 0, Math.PI * 2);
			fillStroke(c, look.light);
			break;
		}
		case 'troops':
			for (const [x, y] of [
				[-9, -5],
				[6, -8],
				[-3, 6],
				[10, 4]
			]) {
				disc(c, x, y, 3.8, look.body);
				box(c, x + 3, y - 0.8, 6, 1.6, look.dark);
			}
			break;
		case 'command':
			c.beginPath();
			c.moveTo(-16, 11);
			c.lineTo(0, -13);
			c.lineTo(16, 11);
			c.closePath();
			fillStroke(c, look.body);
			c.beginPath();
			c.moveTo(-4, 11);
			c.lineTo(0, 0);
			c.lineTo(4, 11);
			c.closePath();
			fillStroke(c, look.dark);
			c.beginPath();
			c.moveTo(0, -13);
			c.lineTo(0, -25);
			c.stroke();
			disc(c, 0, -25, 2, look.light);
			break;
		case 'car':
			rrect(c, -10, -6, 20, 12, 3);
			fillStroke(c, look.body);
			box(c, 2.5, -4.5, 4.5, 9, look.glass);
			box(c, -7, -4.5, 3, 9, look.glass);
			break;
		case 'radar':
			rrect(c, -14, -10, 28, 20, 3);
			fillStroke(c, look.body);
			c.strokeStyle = look.dark;
			c.lineWidth = 1.5;
			c.beginPath();
			c.moveTo(-10, -5);
			c.lineTo(0, -10);
			c.lineTo(10, -5);
			c.lineTo(0, 0);
			c.lineTo(-10, -5);
			c.stroke();
			break;
		case 'mortar':
			rrect(c, -9, -7, 18, 14, 2);
			fillStroke(c, look.body);
			disc(c, 0, -3, 5, look.dark);
			box(c, -3, 3, 6, 4, look.dark);
			break;
		case 'drone':
			rrect(c, -12, -8, 24, 16, 4);
			fillStroke(c, look.body);
			disc(c, 0, -2, 7, look.dark);
			box(c, -4, 6, 8, 2, look.dark);
			break;
		case 'supply':
			box(c, -12, -6, 24, 12, look.body);
			box(c, -6, 0, 12, 6, look.dark);
			disc(c, 0, -2, 3, look.dark);
			break;
		case 'tractor':
			disc(c, -7, -8, 5, look.dark);
			disc(c, -7, 8, 5, look.dark);
			disc(c, 9, -6, 3, look.dark);
			disc(c, 9, 6, 3, look.dark);
			rrect(c, -9, -5, 18, 10, 2);
			fillStroke(c, look.body);
			box(c, -5, -4, 6, 8, look.glass);
			break;
		case 'bus':
			rrect(c, -19, -7, 38, 14, 3);
			fillStroke(c, look.body);
			for (let i = 0; i < 5; i++) box(c, -15 + i * 6.5, -5, 4.5, 3.5, look.glass);
			box(c, 14, -5, 3, 10, look.glass);
			break;
		case 'herd':
			for (const [x, y] of [
				[-10, -6],
				[2, -9],
				[11, -2],
				[-5, 5],
				[6, 8],
				[-13, 4]
			]) {
				c.beginPath();
				c.ellipse(x, y, 4.6, 3.4, 0, 0, Math.PI * 2);
				fillStroke(c, look.body);
				disc(c, x + 4.5, y, 1.8, look.dark);
			}
			break;
		case 'farm':
			box(c, -14, -10, 28, 20, look.body);
			box(c, -14, -10, 28, 5, look.dark);
			c.beginPath();
			c.moveTo(0, -10);
			c.lineTo(0, 10);
			c.stroke();
			break;
	}
	c.restore();
}

function drawNet(c: CanvasRenderingContext2D, contact: Contact) {
	c.save();
	c.translate(contact.x, contact.y);
	c.lineJoin = 'round';
	c.beginPath();
	const points = 11;
	for (let i = 0; i < points; i++) {
		const angle = (i / points) * Math.PI * 2;
		const r = 20 + hash(contact.id, 10 + i) * 11;
		const x = Math.cos(angle) * r * 1.2;
		const y = Math.sin(angle) * r * 0.9;
		if (i === 0) c.moveTo(x, y);
		else c.lineTo(x, y);
	}
	c.closePath();
	c.fillStyle = '#566632';
	c.fill();
	c.lineWidth = 2;
	c.strokeStyle = INK;
	c.stroke();
	const patches = ['#3f4b23', '#7d8c48', '#4a5a2a'];
	for (let i = 0; i < 6; i++) {
		c.beginPath();
		c.arc(
			(hash(contact.id, 30 + i) - 0.5) * 30,
			(hash(contact.id, 40 + i) - 0.5) * 20,
			4 + hash(contact.id, 50 + i) * 5,
			0,
			Math.PI * 2
		);
		c.fillStyle = patches[i % patches.length];
		c.fill();
	}
	c.restore();
}

function drawBrackets(
	c: CanvasRenderingContext2D,
	x: number,
	y: number,
	size: number,
	len: number
) {
	c.beginPath();
	for (const [sx, sy] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		c.moveTo(x + sx * size, y + sy * (size - len));
		c.lineTo(x + sx * size, y + sy * size);
		c.lineTo(x + sx * (size - len), y + sy * size);
	}
	c.stroke();
}

function outlinedText(
	c: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	fill: string
) {
	c.lineWidth = 3;
	c.strokeStyle = 'rgba(0,0,0,0.75)';
	c.strokeText(text, x, y);
	c.fillStyle = fill;
	c.fillText(text, x, y);
}

const PIP_COLOUR: Record<Sensor, string> = { eo: '#ffd84a', ir: '#ff6a4d', sar: '#7dffb0' };

/** Kinds that drive around during a sortie, so a dust wake behind them makes sense */
const MOVING_KINDS = new Set(['tank', 'truck', 'command', 'radar', 'mortar']);

/** A soft shadow under a sprite, only where daylight (or radar) would cast one */
function drawContactShadow(c: CanvasRenderingContext2D, contact: Contact) {
	c.save();
	c.fillStyle = 'rgba(0,0,0,0.20)';
	c.translate(contact.x + 2.5, contact.y + 3.5);
	if (!UPRIGHT.has(contact.kind)) c.rotate(contact.heading);
	c.beginPath();
	c.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
	c.fill();
	c.restore();
}

/** Dust kicked up behind a moving vehicle */
function drawWake(
	c: CanvasRenderingContext2D,
	contact: Contact,
	sensor: Sensor,
	timeMs: number,
	reduced: boolean
) {
	if (reduced || !MOVING_KINDS.has(contact.kind)) return;
	const back = contact.heading + Math.PI;
	for (let i = 0; i < 3; i++) {
		const phase = (((timeMs / 1400 + i / 3) % 1) + 1) % 1;
		const dist = 18 + phase * 26;
		const x = contact.x + Math.cos(back) * dist + Math.sin(phase * 8 + i) * 3;
		const y = contact.y + Math.sin(back) * dist + Math.cos(phase * 8 + i) * 3;
		const alpha = (1 - phase) * 0.18;
		c.fillStyle =
			sensor === 'ir'
				? `rgba(255,255,255,${alpha * 0.5})`
				: sensor === 'sar'
					? `rgba(125,255,176,${alpha * 0.8})`
					: `rgba(120,110,80,${alpha})`;
		c.beginPath();
		c.arc(x, y, 2 + phase * 4, 0, Math.PI * 2);
		c.fill();
	}
}

function drawContact(c: CanvasRenderingContext2D, t: Track, rs: RenderState) {
	const { run } = rs;
	const sensor = run.sensor;
	const contact = t.contact;
	const gone = t.status === 'struck' && run.clock >= t.struckAt;

	if (gone) {
		drawWreck(c, t, rs);
		return;
	}

	const look = lookFor(contact, sensor);
	c.save();
	c.globalAlpha = t.status === 'cleared' ? 0.5 : 1;

	if (sensor !== 'ir' && t.status !== 'cleared') drawContactShadow(c, contact);
	if (t.status === 'open') drawWake(c, contact, sensor, rs.timeMs, rs.reducedMotion ?? false);

	if (sensor === 'ir' && contact.hot) {
		const glow = c.createRadialGradient(contact.x, contact.y, 2, contact.x, contact.y, 30);
		glow.addColorStop(0, 'rgba(255,255,255,0.65)');
		glow.addColorStop(1, 'rgba(255,255,255,0)');
		c.fillStyle = glow;
		c.fillRect(contact.x - 32, contact.y - 32, 64, 64);
	}

	if (sensor === 'eo' && contact.covered) {
		drawNet(c, contact);
	} else if (look) {
		if (sensor === 'sar') {
			// A dark radar shadow cast away from the drone, the way SAR lights a target
			const away = Math.atan2(contact.y - run.cam.y, contact.x - run.cam.x);
			c.save();
			c.globalAlpha = 0.35;
			c.strokeStyle = 'rgba(0,0,0,0.85)';
			c.lineWidth = 8;
			c.beginPath();
			c.moveTo(contact.x + Math.cos(away) * 12, contact.y + Math.sin(away) * 12);
			c.lineTo(contact.x + Math.cos(away) * 40, contact.y + Math.sin(away) * 40);
			c.stroke();
			c.restore();
		}
		drawSprite(c, contact, look, rs.timeMs);
		if (contact.covered) {
			// IR and radar look straight through the net, but you can still see it is there
			c.strokeStyle = sensor === 'ir' ? 'rgba(255,255,255,0.5)' : 'rgba(125,255,176,0.6)';
			c.lineWidth = 1;
			c.setLineDash([3, 3]);
			c.beginPath();
			c.ellipse(contact.x, contact.y, 28, 21, 0, 0, Math.PI * 2);
			c.stroke();
			c.setLineDash([]);
		}
		if (sensor === 'sar') {
			c.strokeStyle = '#ffffff';
			c.lineWidth = 1;
			c.beginPath();
			for (let i = 0; i < 3; i++) {
				const a = hash(contact.id, 60 + i) * Math.PI;
				const r = 14 + 4 * Math.sin(rs.timeMs / 200 + i * 2);
				c.moveTo(contact.x - Math.cos(a) * r, contact.y - Math.sin(a) * r);
				c.lineTo(contact.x + Math.cos(a) * r, contact.y + Math.sin(a) * r);
			}
			c.stroke();
		}
	}

	if (t.status === 'cleared') {
		c.globalAlpha = 1;
		c.strokeStyle = '#7dff9a';
		c.lineWidth = 3;
		c.beginPath();
		c.moveTo(contact.x - 7, contact.y - 20);
		c.lineTo(contact.x - 2, contact.y - 14);
		c.lineTo(contact.x + 8, contact.y - 27);
		c.stroke();
		c.restore();
		return;
	}

	// A missile is on its way: no cue any more
	if (t.status === 'struck') {
		c.restore();
		return;
	}

	// The tracking cue: every open contact is boxed in, whatever the sensor sees
	const selected = run.selected === contact.id;
	const accent = ACCENT[sensor];
	c.globalAlpha = 1;
	c.strokeStyle = selected ? accent : 'rgba(255,255,255,0.8)';
	c.lineWidth = selected ? 2.5 : 1.6;
	const size = selected ? 27 + (rs.reducedMotion ? 0 : Math.sin(rs.timeMs / 140) * 1.5) : 24;
	// A dark halo under the brackets keeps them readable on every ground
	c.save();
	c.strokeStyle = 'rgba(0,0,0,0.55)';
	c.lineWidth += 2.5;
	drawBrackets(c, contact.x, contact.y, size, 8);
	c.restore();
	drawBrackets(c, contact.x, contact.y, size, 8);

	// The selected contact gets a data link back to the drone and a slow scan ring
	if (selected) {
		c.save();
		c.strokeStyle = accent;
		c.globalAlpha = 0.25;
		c.lineWidth = 1;
		c.setLineDash([2, 6]);
		c.beginPath();
		c.moveTo(run.cam.x, run.cam.y);
		c.lineTo(contact.x, contact.y);
		c.stroke();
		c.restore();
		c.save();
		c.strokeStyle = accent;
		c.globalAlpha = 0.55;
		c.lineWidth = 1.2;
		c.setLineDash([4, 7]);
		c.lineDashOffset = -(rs.reducedMotion ? 0 : rs.timeMs / 45);
		c.beginPath();
		c.arc(contact.x, contact.y, size + 12, 0, Math.PI * 2);
		c.stroke();
		c.restore();
	}

	c.font = 'bold 11px ui-monospace, Consolas, monospace';
	c.textAlign = 'left';
	c.textBaseline = 'alphabetic';
	outlinedText(
		c,
		String(contact.id),
		contact.x + size + 3,
		contact.y - size + 9,
		selected ? accent : '#ffffff'
	);

	// Which sensors have already read this contact
	const sensors: Sensor[] = ['eo', 'ir', 'sar'];
	const pipW = 8;
	const pipX = contact.x - (sensors.length * pipW) / 2 + pipW / 2;
	c.fillStyle = 'rgba(0,0,0,0.45)';
	c.fillRect(pipX - pipW, contact.y + size + 2, sensors.length * pipW + 4, 8);
	sensors.forEach((s, i) => {
		const px = pipX + i * pipW;
		const py = contact.y + size + 6;
		const read = t.dossier[s] !== null;
		c.beginPath();
		c.arc(px, py, 2.6, 0, Math.PI * 2);
		c.fillStyle = read ? PIP_COLOUR[s] : 'rgba(0,0,0,0.6)';
		c.fill();
		c.lineWidth = 1;
		c.strokeStyle = read ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)';
		c.stroke();
	});

	c.restore();
}

function drawAaRing(c: CanvasRenderingContext2D, contact: Contact, rs: RenderState) {
	const pulse = 0.5 + 0.5 * Math.sin(rs.timeMs / 260);
	const spin = rs.reducedMotion ? 0 : rs.timeMs / 700;
	c.save();
	c.beginPath();
	c.arc(contact.x, contact.y, AA_RADIUS, 0, Math.PI * 2);
	if (rs.run.threatened) {
		c.fillStyle = `rgba(229,72,77,${0.12 + pulse * 0.1})`;
		c.fill();
	}

	// The radar sweep wedge, brighter while the site has the drone
	c.beginPath();
	c.moveTo(contact.x, contact.y);
	c.arc(contact.x, contact.y, AA_RADIUS, spin, spin + 0.55);
	c.closePath();
	c.fillStyle = `rgba(255,106,100,${rs.run.threatened ? 0.14 : 0.06})`;
	c.fill();

	c.beginPath();
	c.arc(contact.x, contact.y, AA_RADIUS, 0, Math.PI * 2);
	c.setLineDash([10, 8]);
	c.lineDashOffset = rs.reducedMotion ? 0 : -rs.timeMs / 60;
	c.lineWidth = 3;
	c.strokeStyle = 'rgba(0,0,0,0.5)';
	c.stroke();
	c.lineWidth = 1.8;
	c.strokeStyle = `rgba(255,106,100,${0.75 + pulse * 0.25})`;
	c.stroke();
	c.setLineDash([]);

	// Inner ring and the beam itself
	c.beginPath();
	c.arc(contact.x, contact.y, AA_RADIUS * 0.45, 0, Math.PI * 2);
	c.strokeStyle = `rgba(255,106,100,${0.25 + pulse * 0.2})`;
	c.lineWidth = 1;
	c.stroke();
	c.beginPath();
	c.moveTo(contact.x, contact.y);
	c.lineTo(contact.x + Math.cos(spin) * AA_RADIUS, contact.y + Math.sin(spin) * AA_RADIUS);
	c.strokeStyle = `rgba(255,106,100,${0.35 + pulse * 0.25})`;
	c.lineWidth = 1.4;
	c.stroke();

	if (rs.run.threatened) {
		// A jagged lock line from the site to the drone at the centre of the scope
		c.beginPath();
		c.moveTo(contact.x, contact.y);
		const steps = 7;
		for (let i = 1; i < steps; i++) {
			const k = i / steps;
			const x = contact.x + (rs.run.cam.x - contact.x) * k;
			const y = contact.y + (rs.run.cam.y - contact.y) * k;
			const jitter = rs.reducedMotion ? 0 : Math.sin(i * 7 + rs.timeMs / 90) * 8;
			c.lineTo(x + jitter, y - jitter);
		}
		c.lineTo(rs.run.cam.x, rs.run.cam.y);
		c.setLineDash([6, 5]);
		c.lineDashOffset = rs.reducedMotion ? 0 : -rs.timeMs / 30;
		c.strokeStyle = `rgba(255,106,100,${0.55 + pulse * 0.35})`;
		c.lineWidth = 1.5;
		c.stroke();
	}
	c.restore();
}

function drawWreck(c: CanvasRenderingContext2D, t: Track, rs: RenderState) {
	const { x, y } = t.contact;
	const sensor = rs.run.sensor;
	const age = rs.run.clock - t.struckAt;
	c.save();
	// The scorch mark and its crater rim stay behind once the fireball is gone
	c.fillStyle = 'rgba(12,10,8,0.5)';
	c.beginPath();
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2;
		const r = 16 + hash(t.contact.id, 20 + i) * 10;
		const px = x + Math.cos(a) * r;
		const py = y + Math.sin(a) * r * 0.8;
		if (i === 0) c.moveTo(px, py);
		else c.lineTo(px, py);
	}
	c.closePath();
	c.fill();
	c.strokeStyle = sensor === 'ir' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.35)';
	c.lineWidth = 1.5;
	c.stroke();
	c.fillStyle = sensor === 'ir' ? 'rgba(255,255,255,0.35)' : 'rgba(10,10,10,0.7)';
	c.beginPath();
	c.ellipse(x, y, 17, 13, 0, 0, Math.PI * 2);
	c.fill();
	if (sensor === 'sar') {
		c.fillStyle = '#d6fbe3';
		for (let i = 0; i < 5; i++) {
			c.fillRect(
				x + (hash(t.contact.id, 70 + i) - 0.5) * 24,
				y + (hash(t.contact.id, 80 + i) - 0.5) * 18,
				2,
				2
			);
		}
	}
	if (sensor !== 'sar') {
		const smokeClock = rs.reducedMotion ? 0 : rs.timeMs;
		for (let i = 0; i < 4; i++) {
			const phase = (((smokeClock / 2600 + i / 4 + hash(t.contact.id, 5)) % 1) + 1) % 1;
			const alpha = (1 - phase) * 0.55 * Math.min(1, age / 0.6);
			c.fillStyle =
				sensor === 'ir' ? `rgba(255,255,255,${alpha * 0.6})` : `rgba(40,40,40,${alpha})`;
			c.beginPath();
			c.arc(x + Math.sin(phase * 5 + i) * 5, y - phase * 55, 6 + phase * 12, 0, Math.PI * 2);
			c.fill();
		}
	}
	if (age < 0.8) {
		const k = age / 0.8;
		c.globalAlpha = 1 - k;
		// A layered fireball: white core, hot orange body, red edge
		const fire = c.createRadialGradient(x, y, 2, x, y, 26 + k * 34);
		fire.addColorStop(0, 'rgba(255,255,220,0.95)');
		fire.addColorStop(0.4, 'rgba(255,190,60,0.85)');
		fire.addColorStop(0.75, 'rgba(229,72,77,0.5)');
		fire.addColorStop(1, 'rgba(229,72,77,0)');
		c.fillStyle = fire;
		c.beginPath();
		c.arc(x, y, 26 + k * 34, 0, Math.PI * 2);
		c.fill();
		c.fillStyle = '#ffd84a';
		c.beginPath();
		c.arc(x, y, 8 + k * 46, 0, Math.PI * 2);
		c.fill();
		c.fillStyle = '#e5484d';
		c.beginPath();
		c.arc(x, y, 5 + k * 28, 0, Math.PI * 2);
		c.fill();
		c.strokeStyle = '#ffffff';
		c.lineWidth = 3;
		c.beginPath();
		c.arc(x, y, 12 + k * 70, 0, Math.PI * 2);
		c.stroke();
		c.strokeStyle = '#ffd84a';
		c.lineWidth = 2;
		c.beginPath();
		for (let i = 0; i < 10; i++) {
			const a = hash(t.contact.id, 90 + i) * Math.PI * 2;
			c.moveTo(x + Math.cos(a) * (10 + k * 20), y + Math.sin(a) * (10 + k * 20));
			c.lineTo(x + Math.cos(a) * (18 + k * 52), y + Math.sin(a) * (18 + k * 52));
		}
		c.stroke();
		// Debris sparks thrown out of the blast
		c.fillStyle = '#fff3c4';
		for (let i = 0; i < 8; i++) {
			const a = hash(t.contact.id, 100 + i) * Math.PI * 2;
			const r = 12 + k * (30 + hash(i, 2) * 40);
			c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r + k * k * 14, 2, 2);
		}
	}
	c.restore();
}

function drawMissile(c: CanvasRenderingContext2D, t: Track, rs: RenderState) {
	const remaining = t.struckAt - rs.run.clock;
	if (remaining <= 0 || remaining > MISSILE_FLIGHT_S) return;
	/** 0 at launch, 1 at impact */
	const k = 1 - remaining / MISSILE_FLIGHT_S;
	const from = rs.run.cam;
	const to = t.contact;
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const dist = Math.hypot(dx, dy) || 1;
	// A sideways bow, the way a guided missile banks onto its target
	const bow = Math.min(70, dist * 0.18);
	const cx = (from.x + to.x) / 2 - (dy / dist) * bow;
	const cy = (from.y + to.y) / 2 + (dx / dist) * bow;
	const pointAt = (u: number) => {
		const v = 1 - u;
		return {
			x: v * v * from.x + 2 * v * u * cx + u * u * to.x,
			y: v * v * from.y + 2 * v * u * cy + u * u * to.y
		};
	};
	const head = pointAt(k);
	const tail = pointAt(Math.max(0, k - 0.08));

	c.save();
	c.lineCap = 'round';
	// Smoke trail: fading puffs strung along the path behind the missile
	if (!rs.reducedMotion) {
		for (let i = 1; i <= 7; i++) {
			const u = k - i * 0.035;
			if (u <= 0) break;
			const p = pointAt(u);
			const alpha = (1 - i / 8) * 0.35;
			c.fillStyle = `rgba(230,230,220,${alpha})`;
			c.beginPath();
			c.arc(
				p.x + (hash(i, Math.floor(rs.timeMs / 120)) - 0.5) * 4,
				p.y,
				3 + i * 1.2,
				0,
				Math.PI * 2
			);
			c.fill();
		}
	}
	// The exhaust flame, hottest at the warhead
	const flame = c.createLinearGradient(tail.x, tail.y, head.x, head.y);
	flame.addColorStop(0, 'rgba(255,120,40,0)');
	flame.addColorStop(0.6, 'rgba(255,170,60,0.7)');
	flame.addColorStop(1, 'rgba(255,255,220,0.95)');
	c.strokeStyle = flame;
	c.lineWidth = 5;
	c.beginPath();
	c.moveTo(tail.x, tail.y);
	c.lineTo(head.x, head.y);
	c.stroke();
	c.fillStyle = '#fffbe0';
	c.beginPath();
	c.arc(head.x, head.y, 3.5, 0, Math.PI * 2);
	c.fill();
	// The guidance beam from the drone down to the missile
	c.strokeStyle = `rgba(255,216,74,${0.18 + k * 0.12})`;
	c.lineWidth = 1;
	c.setLineDash([3, 6]);
	c.beginPath();
	c.moveTo(from.x, from.y);
	c.lineTo(head.x, head.y);
	c.stroke();
	c.setLineDash([]);
	c.restore();
}

function drawLock(c: CanvasRenderingContext2D, run: Run, timeMs: number) {
	if (!run.lock) return;
	const t = run.tracks.find((tr) => tr.contact.id === run.lock!.id);
	if (!t) return;
	const { x, y } = t.contact;
	const accent = ACCENT[run.lock.sensor];
	const progress = Math.min(1, run.lock.progress);
	c.save();
	c.lineCap = 'round';
	c.strokeStyle = 'rgba(0,0,0,0.6)';
	c.lineWidth = 7;
	c.beginPath();
	c.arc(x, y, 34, -Math.PI / 2, Math.PI * 1.5);
	c.stroke();
	c.strokeStyle = accent;
	c.lineWidth = 4;
	c.beginPath();
	c.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
	c.stroke();
	// Spinning ticks sell the search
	c.lineWidth = 2;
	c.beginPath();
	for (let i = 0; i < 4; i++) {
		const a = timeMs / 400 + (i * Math.PI) / 2;
		c.moveTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
		c.lineTo(x + Math.cos(a) * 47, y + Math.sin(a) * 47);
	}
	c.stroke();
	c.restore();
}

// ---------- overlay ----------

export const MINIMAP = { x: VIEW_W - 64, y: VIEW_H - 86, w: 54, h: 72 } as const;

/** Maps a point of the scope (in world units) on the minimap to a map position, or null */
export function minimapToMap(vx: number, vy: number): { x: number; y: number } | null {
	const pad = 4;
	if (
		vx < MINIMAP.x - pad ||
		vx > MINIMAP.x + MINIMAP.w + pad ||
		vy < MINIMAP.y - pad ||
		vy > MINIMAP.y + MINIMAP.h + pad
	) {
		return null;
	}
	return {
		x: ((vx - MINIMAP.x) / MINIMAP.w) * MAP_W,
		y: ((vy - MINIMAP.y) / MINIMAP.h) * MAP_H
	};
}

/** A sensor-specific colour grade and optical texture over the whole scope */
function drawSensorGrade(c: CanvasRenderingContext2D, rs: RenderState) {
	const { run } = rs;
	if (run.sensor === 'eo') {
		const warm = cachedGradient(c, `recon:grade:eo:${VIEW_W}x${VIEW_H}`, (ctx) => {
			const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
			g.addColorStop(0, 'rgba(255,214,120,0.06)');
			g.addColorStop(0.55, 'rgba(255,190,90,0.02)');
			g.addColorStop(1, 'rgba(80,60,20,0.09)');
			return g;
		});
		c.fillStyle = warm;
		c.fillRect(0, 0, VIEW_W, VIEW_H);
	} else if (run.sensor === 'ir') {
		const cool = cachedGradient(c, `recon:grade:ir:${VIEW_W}x${VIEW_H}`, (ctx) => {
			const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
			g.addColorStop(0, 'rgba(70,100,120,0.06)');
			g.addColorStop(1, 'rgba(0,10,20,0.12)');
			return g;
		});
		c.fillStyle = cool;
		c.fillRect(0, 0, VIEW_W, VIEW_H);
	} else {
		c.fillStyle = 'rgba(30,90,60,0.12)';
		c.fillRect(0, 0, VIEW_W, VIEW_H);
		// Radar range rings around the drone
		c.strokeStyle = 'rgba(125,255,176,0.10)';
		c.lineWidth = 1;
		for (const r of [48, 96, 144]) {
			c.beginPath();
			c.arc(VIEW_W / 2, VIEW_H / 2, r, 0, Math.PI * 2);
			c.stroke();
		}
	}
}

/** Scrolling coordinate tape along the top edge, like the margin of a chart */
function drawTape(c: CanvasRenderingContext2D, rs: RenderState, accent: string) {
	const { run } = rs;
	const s = viewScale(run.view);
	const left = run.cam.x - VIEW_W / (2 * s);
	c.save();
	// A dark strip under the tape keeps the numbers readable over busy ground
	const strip = cachedGradient(c, `recon:tape:${VIEW_W}x${VIEW_H}`, (ctx) => {
		const g = ctx.createLinearGradient(0, 0, 0, 12);
		g.addColorStop(0, 'rgba(0,0,0,0.35)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		return g;
	});
	c.fillStyle = strip;
	c.fillRect(0, 0, VIEW_W, 12);
	c.globalAlpha = 0.65;
	c.strokeStyle = accent;
	c.fillStyle = accent;
	c.lineWidth = 1;
	c.font = '8px ui-monospace, Consolas, monospace';
	c.textAlign = 'left';
	c.textBaseline = 'alphabetic';
	const step = 20;
	const label = 100;
	c.beginPath();
	for (let px = -mod(left * s, step); px < VIEW_W; px += step) {
		const value = left + px / s;
		const major = Math.round(value / label) * label;
		const near = Math.abs(value - major) < step / 2;
		c.moveTo(px, 0);
		c.lineTo(px, near ? 7 : 3.5);
		if (near) c.fillText(String(Math.round(major)), px + 2, 9);
	}
	c.stroke();
	c.restore();
}

/** An edge arrow pointing at the selected contact while it lies outside the scope */
function drawOffscreenCue(c: CanvasRenderingContext2D, rs: RenderState, accent: string) {
	const { run } = rs;
	if (run.selected === null) return;
	const t = run.tracks.find((tr) => tr.contact.id === run.selected);
	if (!t) return;
	const s = viewScale(run.view);
	const px = (t.contact.x - run.cam.x) * s + VIEW_W / 2;
	const py = (t.contact.y - run.cam.y) * s + VIEW_H / 2;
	const pad = 26;
	if (px > pad && px < VIEW_W - pad && py > pad && py < VIEW_H - pad) return;
	const angle = Math.atan2(py - VIEW_H / 2, px - VIEW_W / 2);
	const x = Math.max(pad, Math.min(VIEW_W - pad, px));
	const y = Math.max(pad, Math.min(VIEW_H - pad, py));
	c.save();
	c.translate(x, y);
	c.rotate(angle);
	c.fillStyle = accent;
	c.strokeStyle = 'rgba(0,0,0,0.6)';
	c.lineWidth = 2;
	c.beginPath();
	c.moveTo(10, 0);
	c.lineTo(-4, -6);
	c.lineTo(-1, 0);
	c.lineTo(-4, 6);
	c.closePath();
	c.stroke();
	c.fill();
	c.restore();
	c.save();
	c.font = 'bold 10px ui-monospace, Consolas, monospace';
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.fillStyle = accent;
	c.fillText(String(t.contact.id), x, y + 14);
	c.restore();
}

/** The drone's crosshair: a turning scan ring, corner marks, the cross and a centre dot */
function drawReticle(c: CanvasRenderingContext2D, rs: RenderState, accent: string) {
	const cx = VIEW_W / 2;
	const cy = VIEW_H / 2;
	const color = rs.run.threatened ? '#ff6a64' : accent;
	const spin = rs.reducedMotion ? 0 : rs.timeMs / 1000;
	c.save();
	c.strokeStyle = color;
	c.globalAlpha = 0.35;
	c.lineWidth = 1;
	c.setLineDash([3, 9]);
	c.lineDashOffset = -spin * 12;
	c.beginPath();
	c.arc(cx, cy, 30, 0, Math.PI * 2);
	c.stroke();
	c.setLineDash([]);
	c.globalAlpha = 0.8;
	c.lineWidth = 2;
	c.beginPath();
	for (const [sx, sy] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		const px = cx + sx * 20;
		const py = cy + sy * 20;
		c.moveTo(px - sx * 6, py);
		c.lineTo(px, py);
		c.lineTo(px, py - sy * 6);
	}
	c.stroke();
	c.strokeStyle = 'rgba(0,0,0,0.5)';
	c.lineWidth = 4;
	reticlePath(c);
	c.stroke();
	c.strokeStyle = color;
	c.lineWidth = 1.5;
	reticlePath(c);
	c.stroke();
	c.fillStyle = color;
	c.beginPath();
	c.arc(cx, cy, 1.6, 0, Math.PI * 2);
	c.fill();
	c.restore();
}

/** The missiles still in the rack, as small warhead pips in the bottom-left corner */
function drawOrdnance(c: CanvasRenderingContext2D, run: Run, accent: string) {
	const y = VIEW_H - 42;
	const count = Math.min(run.ordnance, 7);
	c.save();
	c.translate(16, y);
	for (let i = 0; i < count; i++) {
		const x = i * 10;
		c.fillStyle = accent;
		c.beginPath();
		c.moveTo(x, 0);
		c.lineTo(x + 3, -8);
		c.lineTo(x + 6, 0);
		c.closePath();
		c.fill();
		c.fillStyle = 'rgba(0,0,0,0.5)';
		c.fillRect(x + 1, 0, 4, 3);
	}
	if (run.ordnance === 0) {
		c.strokeStyle = '#ff6a64';
		c.lineWidth = 1.5;
		c.setLineDash([2, 2]);
		c.strokeRect(-2, -10, 12, 14);
		c.setLineDash([]);
	}
	c.restore();
}

function drawMinimap(
	c: CanvasRenderingContext2D,
	run: Run,
	accent: string,
	timeMs = 0,
	reduced = false
) {
	const { x, y, w, h } = MINIMAP;
	const sx = w / MAP_W;
	const sy = h / MAP_H;
	c.save();
	c.fillStyle = 'rgba(3,8,6,0.85)';
	c.fillRect(x - 2, y - 2, w + 4, h + 4);

	// A tiny terrain chart under the blips: fields, woods, roads and the river
	c.save();
	c.beginPath();
	c.rect(x, y, w, h);
	c.clip();
	for (const f of run.terrain.fields) {
		c.fillStyle = 'rgba(125,255,176,0.05)';
		c.fillRect(x + f.x * sx, y + f.y * sy, Math.max(1, f.w * sx), Math.max(1, f.h * sy));
	}
	for (const wood of run.terrain.woods) {
		c.fillStyle = 'rgba(125,255,176,0.16)';
		c.beginPath();
		c.arc(x + wood.x * sx, y + wood.y * sy, 2, 0, Math.PI * 2);
		c.fill();
	}
	c.strokeStyle = 'rgba(255,255,255,0.20)';
	c.lineWidth = 0.6;
	for (const road of run.terrain.roads) {
		c.beginPath();
		road.points.forEach((pt, i) =>
			i === 0 ? c.moveTo(x + pt.x * sx, y + pt.y * sy) : c.lineTo(x + pt.x * sx, y + pt.y * sy)
		);
		c.stroke();
	}
	if (run.terrain.river.length > 1) {
		c.strokeStyle = 'rgba(120,180,200,0.4)';
		c.beginPath();
		run.terrain.river.forEach((pt, i) =>
			i === 0 ? c.moveTo(x + pt.x * sx, y + pt.y * sy) : c.lineTo(x + pt.x * sx, y + pt.y * sy)
		);
		c.stroke();
	}
	// A slow scan line sweeping down the chart
	if (!reduced) {
		const scan = (timeMs / 2600) % 1;
		const gy = y + scan * h;
		const g = c.createLinearGradient(0, gy - 10, 0, gy);
		g.addColorStop(0, 'rgba(125,255,176,0)');
		g.addColorStop(1, 'rgba(125,255,176,0.14)');
		c.fillStyle = g;
		c.fillRect(x, gy - 10, w, 10);
		c.fillStyle = 'rgba(125,255,176,0.25)';
		c.fillRect(x, gy, w, 0.8);
	}
	c.restore();

	for (const t of run.tracks) {
		const px = x + t.contact.x * sx;
		const py = y + t.contact.y * sy;
		if (t.status === 'struck') c.fillStyle = '#ff6a64';
		else if (t.status === 'cleared') c.fillStyle = '#7dff9a';
		else c.fillStyle = '#ffffff';
		if (t.contact.kind === 'aa' && t.status === 'open') {
			c.fillStyle = '#ff6a64';
			c.fillRect(px - 2.5, py - 2.5, 5, 5);
		} else {
			c.beginPath();
			c.arc(px, py, t.status === 'open' ? 2.2 : 1.5, 0, Math.PI * 2);
			c.fill();
		}
	}
	c.strokeStyle = accent;
	c.lineWidth = 1.5;
	// The scope rectangle is the ground the active view covers, not the screen size
	const s = viewScale(run.view);
	const sw = (VIEW_W / s) * sx;
	const sh = (VIEW_H / s) * sy;
	c.strokeRect(
		x + (run.cam.x - VIEW_W / (2 * s)) * sx,
		y + (run.cam.y - VIEW_H / (2 * s)) * sy,
		sw,
		sh
	);
	c.strokeStyle = accent;
	c.lineWidth = 1;
	c.strokeRect(x - 2, y - 2, w + 4, h + 4);
	// North arrow in the corner of the chart
	c.fillStyle = accent;
	c.font = 'bold 7px ui-monospace, Consolas, monospace';
	c.textAlign = 'left';
	c.fillText('N', x + 4, y + 9);
	c.beginPath();
	c.moveTo(x + 5.5, y + 11);
	c.lineTo(x + 3.5, y + 16);
	c.lineTo(x + 7.5, y + 16);
	c.closePath();
	c.fill();
	c.restore();
}

/** The part of the HUD that tells the three platform views apart at a glance */
function drawViewOverlay(c: CanvasRenderingContext2D, rs: RenderState, accent: string) {
	const { run } = rs;
	c.save();
	if (run.view === 'satellite') {
		// A faint map grid locked to the ground: the wide swath still reads as a chart
		const s = viewScale(run.view);
		const step = 45;
		const left = run.cam.x - VIEW_W / (2 * s);
		const top = run.cam.y - VIEW_H / (2 * s);
		c.globalAlpha = 0.15;
		c.strokeStyle = accent;
		c.lineWidth = 1;
		c.beginPath();
		for (let px = -mod(left * s, step); px < VIEW_W; px += step) {
			c.moveTo(px, 0);
			c.lineTo(px, VIEW_H);
		}
		for (let py = -mod(top * s, step); py < VIEW_H; py += step) {
			c.moveTo(0, py);
			c.lineTo(VIEW_W, py);
		}
		c.stroke();
		c.globalAlpha = 0.45;
		c.setLineDash([7, 7]);
		c.beginPath();
		c.moveTo(0, 58);
		c.lineTo(VIEW_W, 58);
		c.stroke();
		c.setLineDash([]);
	} else if (run.view === 'fpv') {
		// Rolling shutter band and a small attitude ladder: a fast, low drone feed
		const band = mod((rs.reducedMotion ? 0 : rs.timeMs) / 14, VIEW_H + 160) - 80;
		const g = c.createLinearGradient(0, band - 50, 0, band + 50);
		g.addColorStop(0, 'rgba(255,255,255,0)');
		g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		c.fillStyle = g;
		c.fillRect(0, band - 50, VIEW_W, 100);
		c.globalAlpha = 0.7;
		c.strokeStyle = accent;
		c.lineWidth = 1.5;
		c.beginPath();
		for (const dy of [-46, -34, 34, 46]) {
			const len = Math.abs(dy) > 40 ? 14 : 22;
			c.moveTo(VIEW_W / 2 - len, VIEW_H / 2 + dy);
			c.lineTo(VIEW_W / 2 + len, VIEW_H / 2 + dy);
		}
		c.stroke();
	} else {
		// UAV: a slow sensor sweep around the reticle
		c.globalAlpha = 0.35;
		c.strokeStyle = accent;
		c.lineWidth = 1;
		c.beginPath();
		c.arc(VIEW_W / 2, VIEW_H / 2, 52, 0, Math.PI * 2);
		c.stroke();
		const a = rs.reducedMotion ? 0 : rs.timeMs / 900;
		c.beginPath();
		c.moveTo(VIEW_W / 2, VIEW_H / 2);
		c.lineTo(VIEW_W / 2 + Math.cos(a) * 52, VIEW_H / 2 + Math.sin(a) * 52);
		c.stroke();
	}
	c.restore();
}

function drawOverlay(c: CanvasRenderingContext2D, rs: RenderState) {
	const { run } = rs;
	const sensor = run.sensor;
	const accent = ACCENT[sensor];
	c.save();

	drawSensorGrade(c, rs);

	if (sensor !== 'eo' || run.view === 'fpv') {
		c.fillStyle = 'rgba(0,0,0,0.13)';
		for (let y = 0; y < VIEW_H; y += 3) c.fillRect(0, y, VIEW_W, 1);
		c.save();
		c.globalAlpha = sensor === 'sar' ? 0.22 : 0.09;
		c.globalCompositeOperation = 'overlay';
		const offX = rs.reducedMotion ? 0 : Math.floor(Math.random() * 96);
		const offY = rs.reducedMotion ? 0 : Math.floor(Math.random() * 96);
		c.fillStyle = c.createPattern(noise(), 'repeat') ?? '#000';
		c.translate(-offX, -offY);
		c.fillRect(0, 0, VIEW_W + 96, VIEW_H + 96);
		c.restore();
	}

	// Scope vignette: a soft optical falloff that gets heavier in IR and SAR
	const vignette = cachedGradient(
		c,
		`recon:vignette:${sensor}:${run.view}:${VIEW_W}x${VIEW_H}`,
		(ctx) => {
			const g = ctx.createRadialGradient(
				VIEW_W / 2,
				VIEW_H / 2,
				VIEW_H * 0.3,
				VIEW_W / 2,
				VIEW_H / 2,
				VIEW_H * 0.78
			);
			g.addColorStop(0, 'rgba(0,0,0,0)');
			g.addColorStop(0.65, sensor === 'eo' ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.16)');
			g.addColorStop(
				1,
				run.view === 'fpv'
					? 'rgba(0,0,0,0.62)'
					: run.view === 'satellite'
						? 'rgba(0,0,0,0.16)'
						: sensor === 'eo'
							? 'rgba(0,0,0,0.30)'
							: 'rgba(0,0,0,0.52)'
			);
			return g;
		}
	);
	c.fillStyle = vignette;
	c.fillRect(0, 0, VIEW_W, VIEW_H);

	// A faint glass sheen across the scope, and a dark inner bezel at its edge
	const sheen = cachedGradient(c, `recon:sheen:${VIEW_W}x${VIEW_H}`, (ctx) => {
		const g = ctx.createLinearGradient(0, 0, VIEW_W * 0.9, VIEW_H * 0.55);
		g.addColorStop(0, 'rgba(255,255,255,0.05)');
		g.addColorStop(0.35, 'rgba(255,255,255,0)');
		g.addColorStop(1, 'rgba(255,255,255,0.025)');
		return g;
	});
	c.fillStyle = sheen;
	c.fillRect(0, 0, VIEW_W, VIEW_H);
	c.strokeStyle = 'rgba(0,0,0,0.45)';
	c.lineWidth = 8;
	rrect(c, 0, 0, VIEW_W, VIEW_H, 16);
	c.stroke();

	if (run.threatened) {
		const pulse = 0.5 + 0.5 * Math.sin(rs.timeMs / 120);
		c.strokeStyle = `rgba(229,72,77,${0.45 + pulse * 0.4})`;
		c.lineWidth = 10;
		c.strokeRect(0, 0, VIEW_W, VIEW_H);
	}

	// Edge ticks that scroll with the map; their spacing follows the view's zoom
	const s = viewScale(run.view);
	const step = 20;
	const left = run.cam.x - VIEW_W / (2 * s);
	const top = run.cam.y - VIEW_H / (2 * s);
	c.strokeStyle = accent;
	c.globalAlpha = 0.7;
	c.lineWidth = 1;
	c.beginPath();
	for (let px = -mod(left * s, step); px < VIEW_W; px += step) {
		const len = Math.round((left + px / s) / 20) % 5 === 0 ? 7 : 3.5;
		c.moveTo(px, 0);
		c.lineTo(px, len);
	}
	for (let py = -mod(top * s, step); py < VIEW_H; py += step) {
		const len = Math.round((top + py / s) / 20) % 5 === 0 ? 7 : 3.5;
		c.moveTo(0, py);
		c.lineTo(len, py);
	}
	c.stroke();
	c.globalAlpha = 1;
	drawTape(c, rs, accent);
	drawOffscreenCue(c, rs, accent);

	// Corner brackets
	c.strokeStyle = accent;
	c.lineWidth = 2.5;
	c.beginPath();
	for (const [sx, sy] of [
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 1]
	]) {
		const px = sx ? VIEW_W - 8 : 8;
		const py = sy ? VIEW_H - 8 : 8;
		const dx = sx ? -18 : 18;
		const dy = sy ? -18 : 18;
		c.moveTo(px, py + dy);
		c.lineTo(px, py);
		c.lineTo(px + dx, py);
	}
	c.stroke();

	// Reticle: this is where the drone hovers
	drawViewOverlay(c, rs, accent);
	drawReticle(c, rs, accent);

	c.font = 'bold 10px ui-monospace, Consolas, monospace';
	c.textBaseline = 'alphabetic';
	c.textAlign = 'left';
	outlinedText(c, LABEL[sensor], 16, 28, accent);
	c.font = 'bold 9px ui-monospace, Consolas, monospace';
	c.globalAlpha = 0.85;
	outlinedText(c, VIEW_LABEL[run.view], 16, 42, accent);
	c.globalAlpha = 1;
	c.font = 'bold 10px ui-monospace, Consolas, monospace';
	c.textAlign = 'right';
	if (Math.floor(rs.timeMs / 600) % 2 === 0 || rs.reducedMotion) {
		c.beginPath();
		c.arc(VIEW_W - 50, 25, 3.5, 0, Math.PI * 2);
		c.fillStyle = '#ff4d4d';
		c.fill();
	}
	outlinedText(c, 'REC', VIEW_W - 16, 28, accent);
	const elapsed = Math.floor(run.clock);
	c.font = 'bold 9px ui-monospace, Consolas, monospace';
	c.globalAlpha = 0.85;
	outlinedText(
		c,
		`T+${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`,
		VIEW_W - 16,
		42,
		accent
	);
	c.globalAlpha = 1;
	c.font = 'bold 10px ui-monospace, Consolas, monospace';
	c.textAlign = 'left';
	outlinedText(
		c,
		`${String(Math.round(run.cam.x)).padStart(3, '0')}E ${String(Math.round(run.cam.y)).padStart(3, '0')}N`,
		16,
		VIEW_H - 16,
		accent
	);
	drawOrdnance(c, run, accent);
	if (run.threatened) {
		c.textAlign = 'center';
		c.font = 'bold 12px ui-monospace, Consolas, monospace';
		outlinedText(c, 'AIR DEFENCE LOCK', VIEW_W / 2, 52, '#ff6a64');
	}

	drawMinimap(c, run, accent, rs.timeMs, rs.reducedMotion ?? false);

	if (rs.switchMs > 0) {
		const k = rs.switchMs / 180;
		if (rs.reducedMotion) {
			c.fillStyle = `rgba(0,0,0,${0.1 * k})`;
			c.fillRect(0, 0, VIEW_W, VIEW_H);
		} else {
			c.fillStyle = `rgba(255,255,255,${0.35 * k})`;
			for (let i = 0; i < 10; i++) {
				c.fillRect(0, Math.random() * VIEW_H, VIEW_W, 1 + Math.random() * 5);
			}
			// Torn bands that jump sideways, as if the feed is re-syncing
			for (let i = 0; i < 4; i++) {
				const y = Math.random() * VIEW_H;
				const h = 4 + Math.random() * 10;
				c.fillStyle = `rgba(0,0,0,${0.18 * k})`;
				c.fillRect((Math.random() - 0.5) * 30, y, VIEW_W, h);
			}
		}
	}
	if (rs.flashMs > 0) {
		c.fillStyle = rs.flashBad ? 'rgba(229,72,77,0.4)' : 'rgba(255,255,255,0.35)';
		c.globalAlpha = Math.min(1, rs.flashMs / 300);
		c.fillRect(0, 0, VIEW_W, VIEW_H);
	}
	c.restore();
}

function reticlePath(c: CanvasRenderingContext2D) {
	const cx = VIEW_W / 2;
	const cy = VIEW_H / 2;
	c.beginPath();
	for (const [dx, dy] of [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1]
	]) {
		c.moveTo(cx + dx * 7, cy + dy * 7);
		c.lineTo(cx + dx * 15, cy + dy * 15);
	}
}

export function drawScene(
	c: CanvasRenderingContext2D,
	rs: RenderState,
	shake: { x: number; y: number }
) {
	const { run } = rs;
	c.save();
	c.beginPath();
	c.rect(0, 0, VIEW_W, VIEW_H);
	c.clip();
	c.translate(shake.x, shake.y);
	c.save();
	const s = viewScale(run.view);
	c.translate(VIEW_W / 2, VIEW_H / 2);
	c.scale(s, s);
	c.translate(-run.cam.x, -run.cam.y);
	drawTerrain(c, run.terrain, run.sensor, run);

	// Air defence rings sit under everything else
	for (const t of run.tracks) {
		if (t.contact.kind === 'aa' && t.status === 'open') drawAaRing(c, t.contact, rs);
	}
	const ordered = run.tracks.toSorted((a, b) => a.contact.y - b.contact.y);
	const halfW = VIEW_W / (2 * s) + 70;
	const halfH = VIEW_H / (2 * s) + 80;
	for (const t of ordered) {
		const { x, y } = t.contact;
		if (Math.abs(x - run.cam.x) > halfW || Math.abs(y - run.cam.y) > halfH) continue;
		drawContact(c, t, rs);
	}
	for (const t of run.tracks) {
		if (t.status === 'struck') drawMissile(c, t, rs);
	}
	drawLock(c, run, rs.reducedMotion ? 0 : rs.timeMs);
	c.restore();

	drawOverlay(c, rs);
	c.restore();
}
