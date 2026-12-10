/*
 * Draws a finished Bureaucracy Maze onto the share score card (see ScoreCard.drawBoard): the
 * whole floor plan with the offices walked through, their desks and plants, the closed offices
 * hatched in red, locked doors in the color of their document and the goal counter in gold.
 */
import { roomDecor, type Corner } from './decor';
import { ITEM_COLORS } from './items';
import { DIRECTIONS, colOf, neighbour, rowOf, type Maze } from './maze';

const INK = '#111111';
const SAND = '#e8e1bc';
const PAPER = '#ffffff';
const TIE_RED = '#e5484d';
const SLATE = '#6a7c9b';
const KHAKI = '#7c8c5c';
const MUSTARD = '#ddb93c';
const WOOD = '#c19a6b';
const TERRACOTTA = '#c46a4a';
const SKIN = '#f6c9a0';

function roundedRect(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number
) {
	const r = Math.min(radius, width / 2, height / 2);
	context.beginPath();
	context.moveTo(x + r, y);
	context.arcTo(x + width, y, x + width, y + height, r);
	context.arcTo(x + width, y + height, x, y + height, r);
	context.arcTo(x, y + height, x, y, r);
	context.arcTo(x, y, x + width, y, r);
	context.closePath();
}

function line(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
	context.beginPath();
	context.moveTo(x1, y1);
	context.lineTo(x2, y2);
	context.stroke();
}

/** One piece of furniture in the local 4 by 3 box of MazeOfficeProp */
function drawProp(
	context: CanvasRenderingContext2D,
	kind: string,
	x: number,
	y: number,
	scale: number,
	alpha: number
) {
	context.save();
	context.globalAlpha = alpha;
	context.translate(x, y);
	context.scale(scale, scale);
	context.lineWidth = 0.22;
	context.strokeStyle = INK;
	context.fillStyle = PAPER;

	switch (kind) {
		case 'desk':
			context.fillStyle = SLATE;
			roundedRect(context, 1.15, 2, 2, 0.95, 0.4);
			context.fill();
			context.fillStyle = WOOD;
			context.fillRect(0.1, 0.3, 3.8, 1.65);
			context.strokeRect(0.1, 0.3, 3.8, 1.65);
			context.fillStyle = PAPER;
			context.fillRect(0.45, 0.5, 1.15, 0.8);
			context.strokeRect(0.45, 0.5, 1.15, 0.8);
			context.fillStyle = SLATE;
			context.fillRect(0.58, 0.63, 0.9, 0.5);
			context.fillStyle = PAPER;
			context.fillRect(1.75, 0.95, 0.75, 0.28);
			context.fillRect(2.75, 0.5, 0.85, 1.05);
			context.fillStyle = TIE_RED;
			context.beginPath();
			context.arc(3.35, 1.65, 0.17, 0, Math.PI * 2);
			context.fill();
			break;
		case 'cabinet':
			context.fillStyle = SLATE;
			context.fillRect(0.6, 0.35, 2.5, 2.45);
			context.strokeRect(0.6, 0.35, 2.5, 2.45);
			context.fillStyle = PAPER;
			context.fillRect(1.9, 0.05, 0.95, 0.55);
			context.strokeRect(1.9, 0.05, 0.95, 0.55);
			line(context, 0.6, 1.15, 3.1, 1.15);
			line(context, 0.6, 1.95, 3.1, 1.95);
			for (const drawerY of [0.72, 1.52, 2.32]) {
				context.fillStyle = PAPER;
				context.fillRect(1.45, drawerY, 0.8, 0.14);
			}
			break;
		case 'plant':
			context.fillStyle = KHAKI;
			for (const [cx, cy, rx, ry, angle] of [
				[2.05, 1.1, 0.34, 1.05, -0.14],
				[1.45, 1.3, 0.32, 0.9, -0.66],
				[2.65, 1.3, 0.32, 0.9, 0.66],
				[1.12, 1.75, 0.28, 0.7, -1.08],
				[2.98, 1.75, 0.28, 0.7, 1.08]
			] as const) {
				context.save();
				context.translate(cx, cy);
				context.rotate(angle);
				context.beginPath();
				context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
				context.fill();
				context.stroke();
				context.restore();
			}
			context.fillStyle = TERRACOTTA;
			context.beginPath();
			context.moveTo(1.1, 2.25);
			context.lineTo(3, 2.25);
			context.lineTo(2.7, 3);
			context.lineTo(1.4, 3);
			context.closePath();
			context.fill();
			context.stroke();
			break;
		case 'cooler':
			context.fillStyle = PAPER;
			context.fillRect(1, 1.9, 1.4, 0.85);
			context.strokeRect(1, 1.9, 1.4, 0.85);
			context.fillStyle = 'rgba(79,168,216,0.6)';
			roundedRect(context, 1.15, 0.5, 1.1, 1.35, 0.35);
			context.fill();
			context.stroke();
			context.fillStyle = SLATE;
			context.fillRect(1.35, 0.28, 0.7, 0.26);
			break;
		case 'copier':
			context.fillStyle = PAPER;
			context.fillRect(0.6, 0.7, 2.6, 1.7);
			context.strokeRect(0.6, 0.7, 2.6, 1.7);
			context.fillStyle = SLATE;
			context.fillRect(0.8, 0.35, 2.2, 0.5);
			context.fillStyle = MUSTARD;
			context.beginPath();
			context.arc(1.1, 0.6, 0.12, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = TIE_RED;
			context.beginPath();
			context.arc(1.45, 0.6, 0.12, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = PAPER;
			context.fillRect(1.9, 2.3, 1.3, 0.45);
			context.strokeRect(1.9, 2.3, 1.3, 0.45);
			break;
		case 'chair':
			context.fillStyle = SLATE;
			context.beginPath();
			context.ellipse(2, 1.6, 0.9, 0.75, 0, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			context.fillStyle = TIE_RED;
			context.beginPath();
			context.ellipse(2, 0.85, 0.5, 0.32, 0, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			for (const wx of [1.35, 2, 2.65]) {
				context.fillStyle = INK;
				context.beginPath();
				context.arc(wx, 2.55, 0.12, 0, Math.PI * 2);
				context.fill();
			}
			break;
		case 'clock':
			context.fillStyle = PAPER;
			context.beginPath();
			context.arc(2, 1.5, 1, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			line(context, 2, 1.5, 2, 0.95);
			line(context, 2, 1.5, 2.42, 1.8);
			break;
		case 'papers':
			context.fillStyle = PAPER;
			context.save();
			context.rotate(-0.08);
			context.fillRect(0.9, 0.9, 1.7, 1.5);
			context.strokeRect(0.9, 0.9, 1.7, 1.5);
			context.restore();
			context.fillRect(1.05, 0.85, 1.6, 1.4);
			context.strokeRect(1.05, 0.85, 1.6, 1.4);
			line(context, 1.25, 1.15, 2.45, 1.15);
			line(context, 1.25, 1.35, 2.45, 1.35);
			line(context, 1.25, 1.55, 2.05, 1.55);
			break;
		default:
			context.fillStyle = TIE_RED;
			context.fillRect(1.35, 1.25, 1.1, 1);
			context.strokeRect(1.35, 1.25, 1.1, 1);
			context.beginPath();
			context.arc(2.55, 1.7, 0.28, -Math.PI / 2, Math.PI / 2);
			context.stroke();
	}

	context.restore();
}

const SPOTS: Record<Corner, { x: number; y: number; scale: number }> = {
	'bottom-left': { x: 0.5, y: 7, scale: 0.72 },
	'bottom-right': { x: 6.1, y: 7, scale: 0.72 },
	'top-right': { x: 6.3, y: 0.8, scale: 0.68 }
};

/** The furniture of one office, in room units scaled to the card */
function drawFurniture(
	context: CanvasRenderingContext2D,
	maze: Maze,
	room: number,
	rx: number,
	ry: number,
	unit: number
) {
	const decor = roomDecor(maze.seed, room);
	const spot = SPOTS[decor.corner];
	drawProp(context, decor.prop, rx + spot.x * unit, ry + spot.y * unit, unit * spot.scale, 0.55);
	if (decor.extra) {
		const extra = SPOTS[decor.extraCorner];
		drawProp(
			context,
			decor.extra,
			rx + extra.x * unit,
			ry + (extra.y - 0.4) * unit,
			unit * 0.46,
			0.45
		);
	}
}

/** The counter with Passierschein B-38 */
function drawGoal(context: CanvasRenderingContext2D, rx: number, ry: number, cell: number) {
	const cx = rx + cell / 2;
	const cy = ry + cell / 2;
	const glow = context.createRadialGradient(cx, cy, 0, cx, cy, cell * 0.62);
	glow.addColorStop(0, 'rgba(245,200,58,0.55)');
	glow.addColorStop(0.55, 'rgba(245,200,58,0.2)');
	glow.addColorStop(1, 'rgba(245,200,58,0)');
	context.fillStyle = glow;
	context.fillRect(rx, ry, cell, cell);

	context.save();
	context.lineWidth = Math.max(1, cell * 0.03);
	context.strokeStyle = INK;

	// Hanging B-38 sign
	context.fillStyle = PAPER;
	roundedRect(context, rx + cell * 0.24, ry + cell * 0.11, cell * 0.52, cell * 0.25, cell * 0.03);
	context.fill();
	context.stroke();
	context.fillStyle = INK;
	context.font = `700 ${cell * 0.14}px 'Baloo 2', sans-serif`;
	context.textAlign = 'center';
	context.textBaseline = 'middle';
	context.fillText('B-38', rx + cell * 0.5, ry + cell * 0.24);

	// The counter and its clerk
	context.fillStyle = MUSTARD;
	roundedRect(context, rx + cell * 0.11, ry + cell * 0.72, cell * 0.78, cell * 0.19, cell * 0.03);
	context.fill();
	context.stroke();
	context.fillStyle = SKIN;
	context.beginPath();
	context.arc(rx + cell * 0.5, ry + cell * 0.6, cell * 0.06, 0, Math.PI * 2);
	context.fill();
	context.stroke();

	// Queue rope
	context.strokeStyle = TIE_RED;
	context.setLineDash([cell * 0.04, cell * 0.03]);
	context.beginPath();
	context.moveTo(rx + cell * 0.14, ry + cell * 0.6);
	context.quadraticCurveTo(rx + cell * 0.5, ry + cell * 0.7, rx + cell * 0.86, ry + cell * 0.6);
	context.stroke();
	context.setLineDash([]);
	context.restore();
}

export function drawMazeBoard(
	maze: Maze,
	visited: readonly boolean[],
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	size: number
) {
	const cell = size / Math.max(maze.width, maze.height);
	const left = x + (size - cell * maze.width) / 2;
	const top = y + (size - cell * maze.height) / 2;
	const width = cell * maze.width;
	const height = cell * maze.height;
	const unit = cell / 10;

	context.save();
	context.lineCap = 'round';
	context.lineJoin = 'round';

	// The plan on its desk, with a hard offset shadow
	context.fillStyle = 'rgba(17,17,17,0.18)';
	context.fillRect(left + 6, top + 7, width, height);
	context.fillStyle = SAND;
	context.fillRect(left, top, width, height);

	// Office floors: paper where walked, a dark veil where not
	for (let room = 0; room < maze.width * maze.height; room++) {
		const rx = left + colOf(maze, room) * cell;
		const ry = top + rowOf(maze, room) * cell;
		if (visited[room]) {
			context.fillStyle = PAPER;
			context.fillRect(rx, ry, cell, cell);
			if ((rowOf(maze, room) + colOf(maze, room)) % 2 === 0) {
				context.fillStyle = 'rgba(232,225,188,0.35)';
				context.fillRect(rx, ry, cell, cell);
			}
		} else {
			context.fillStyle = 'rgba(17,17,17,0.07)';
			context.fillRect(rx, ry, cell, cell);
		}
	}

	// Blueprint grid over the plan
	context.strokeStyle = 'rgba(106,124,155,0.22)';
	context.lineWidth = 1;
	for (let gx = left; gx <= left + width + 0.5; gx += cell / 2) {
		line(context, gx, top, gx, top + height);
	}
	for (let gy = top; gy <= top + height + 0.5; gy += cell / 2) {
		line(context, left, gy, left + width, gy);
	}
	context.strokeStyle = 'rgba(106,124,155,0.3)';
	for (let gx = left; gx <= left + width + 0.5; gx += cell) {
		line(context, gx, top, gx, top + height);
	}
	for (let gy = top; gy <= top + height + 0.5; gy += cell) {
		line(context, left, gy, left + width, gy);
	}

	// What stands in the offices that were walked through
	for (let room = 0; room < maze.width * maze.height; room++) {
		if (!visited[room]) continue;
		const rx = left + colOf(maze, room) * cell;
		const ry = top + rowOf(maze, room) * cell;
		if (room !== maze.goal) drawFurniture(context, maze, room, rx, ry, unit);

		// The document that was picked up here
		const item = maze.items[room];
		if (item) {
			context.fillStyle = ITEM_COLORS[item];
			context.globalAlpha = 0.85;
			roundedRect(
				context,
				rx + cell * 0.08,
				ry + cell * 0.08,
				cell * 0.22,
				cell * 0.26,
				cell * 0.03
			);
			context.fill();
			context.globalAlpha = 1;
			context.strokeStyle = INK;
			context.lineWidth = Math.max(1, cell * 0.02);
			context.stroke();
		}
	}

	// Offices closed until Tuesday: red hatch and a cross
	for (const room of maze.closed) {
		const rx = left + colOf(maze, room) * cell;
		const ry = top + rowOf(maze, room) * cell;
		context.save();
		context.beginPath();
		context.rect(rx, ry, cell, cell);
		context.clip();
		context.fillStyle = 'rgba(229,72,77,0.16)';
		context.fillRect(rx, ry, cell, cell);
		context.strokeStyle = 'rgba(229,72,77,0.5)';
		context.lineWidth = Math.max(1, cell * 0.03);
		for (let offset = -cell; offset < cell * 2; offset += cell * 0.16) {
			line(context, rx + offset, ry, rx + offset + cell, ry + cell);
		}
		context.restore();
		context.strokeStyle = TIE_RED;
		context.lineWidth = Math.max(1.5, cell * 0.05);
		line(context, rx + cell * 0.38, ry + cell * 0.38, rx + cell * 0.62, ry + cell * 0.62);
		line(context, rx + cell * 0.62, ry + cell * 0.38, rx + cell * 0.38, ry + cell * 0.62);
	}

	// The goal counter is always marked
	drawGoal(
		context,
		left + colOf(maze, maze.goal) * cell,
		top + rowOf(maze, maze.goal) * cell,
		cell
	);

	// Walls and doors, each edge once
	for (let room = 0; room < maze.width * maze.height; room++) {
		const rx = left + colOf(maze, room) * cell;
		const ry = top + rowOf(maze, room) * cell;
		DIRECTIONS.forEach((direction, index) => {
			const door = maze.doors[room][index];
			const other = neighbour(maze, room, direction);
			if (other !== null && other < room) return;
			const [x1, y1, x2, y2] =
				direction === 'up'
					? [rx, ry, rx + cell, ry]
					: direction === 'right'
						? [rx + cell, ry, rx + cell, ry + cell]
						: direction === 'down'
							? [rx, ry + cell, rx + cell, ry + cell]
							: [rx, ry, rx, ry + cell];
			if (!door) {
				context.strokeStyle = 'rgba(17,17,17,0.16)';
				context.lineWidth = Math.max(2, cell * 0.13);
				line(context, x1 + 2, y1 + 2, x2 + 2, y2 + 2);
				context.strokeStyle = INK;
				context.lineWidth = Math.max(2.5, cell * 0.12);
				line(context, x1, y1, x2, y2);
				context.strokeStyle = 'rgba(255,255,255,0.45)';
				context.lineWidth = Math.max(1, cell * 0.025);
				line(context, x1 - 1, y1 - 1, x2 - 1, y2 - 1);
			} else if (door.lock) {
				context.strokeStyle = ITEM_COLORS[door.lock];
				context.lineWidth = Math.max(3, cell * 0.18);
				line(context, x1, y1, x2, y2);
				const mx = (x1 + x2) / 2;
				const my = (y1 + y2) / 2;
				context.fillStyle = PAPER;
				context.beginPath();
				context.arc(mx, my, cell * 0.2, 0, Math.PI * 2);
				context.fill();
				context.strokeStyle = INK;
				context.lineWidth = Math.max(1.5, cell * 0.035);
				context.stroke();
				context.fillStyle = ITEM_COLORS[door.lock];
				context.beginPath();
				context.arc(mx, my, cell * 0.1, 0, Math.PI * 2);
				context.fill();
			} else {
				context.strokeStyle = 'rgba(17,17,17,0.32)';
				context.lineWidth = Math.max(1, cell * 0.03);
				context.setLineDash([cell * 0.05, cell * 0.07]);
				line(context, x1, y1, x2, y2);
				context.setLineDash([]);
			}
		});
	}

	// A coffee ring, because this plan has been on the desk for years
	context.strokeStyle = 'rgba(221,185,60,0.28)';
	context.lineWidth = Math.max(1.5, cell * 0.05);
	context.beginPath();
	context.ellipse(
		left + width * 0.82,
		top + height * 0.16,
		cell * 0.34,
		cell * 0.26,
		-0.3,
		0,
		Math.PI * 2
	);
	context.stroke();

	// Ink frame and the aged edge
	context.strokeStyle = INK;
	context.lineWidth = 4;
	context.strokeRect(left, top, width, height);

	const vignette = context.createRadialGradient(
		left + width / 2,
		top + height / 2,
		Math.min(width, height) * 0.35,
		left + width / 2,
		top + height / 2,
		Math.max(width, height) * 0.75
	);
	vignette.addColorStop(0, 'rgba(16,24,39,0)');
	vignette.addColorStop(1, 'rgba(16,24,39,0.28)');
	context.fillStyle = vignette;
	context.fillRect(left, top, width, height);

	context.restore();
}
