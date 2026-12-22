/*
 * The things lying on Pop the Bubble's board besides chips: power-up capsules, spiky firewalls,
 * the printed landmarks that make the board readable while moving, and the crown of the biggest.
 */
import { FIREWALL_RADIUS, LANDMARKS, POWER_RADIUS, type PowerKind } from './config';

const INK = '#111111';
const TAU = Math.PI * 2;

export const POWER_COLORS: Record<PowerKind, string> = {
	magnet: '#ff7a86',
	shield: '#6cc6f0',
	turbo: '#ffb13d'
};

/** A power-up's sign, drawn around the origin about `size` high */
export function drawPowerIcon(ctx: CanvasRenderingContext2D, kind: PowerKind, size: number): void {
	const s = size / 2;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.beginPath();
	if (kind === 'magnet') {
		ctx.lineCap = 'butt';
		ctx.strokeStyle = INK;
		ctx.lineWidth = s * 0.62;
		ctx.moveTo(-s * 0.55, -s * 0.85);
		ctx.lineTo(-s * 0.55, s * 0.1);
		ctx.arc(0, s * 0.1, s * 0.55, Math.PI, 0, true);
		ctx.lineTo(s * 0.55, -s * 0.85);
		ctx.stroke();
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(-s * 0.8, -s * 0.9, s * 0.5, s * 0.4);
		ctx.fillRect(s * 0.3, -s * 0.9, s * 0.5, s * 0.4);
		return;
	}
	if (kind === 'shield') {
		ctx.moveTo(0, -s);
		ctx.quadraticCurveTo(s * 0.45, -s * 0.65, s * 0.85, -s * 0.62);
		ctx.quadraticCurveTo(s * 0.95, s * 0.5, 0, s);
		ctx.quadraticCurveTo(-s * 0.95, s * 0.5, -s * 0.85, -s * 0.62);
		ctx.quadraticCurveTo(-s * 0.45, -s * 0.65, 0, -s);
	} else {
		ctx.moveTo(s * 0.25, -s);
		ctx.lineTo(-s * 0.65, s * 0.15);
		ctx.lineTo(-s * 0.05, s * 0.15);
		ctx.lineTo(-s * 0.25, s);
		ctx.lineTo(s * 0.65, -s * 0.2);
		ctx.lineTo(s * 0.05, -s * 0.2);
	}
	ctx.closePath();
	ctx.fillStyle = '#ffffff';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(1.5, s * 0.22);
	ctx.stroke();
}

export function drawPower(
	ctx: CanvasRenderingContext2D,
	power: { x: number; y: number; kind: PowerKind; id: number },
	timeMs: number,
	still: boolean
): void {
	const phase = still ? 0 : timeMs / 420 + power.id;
	const color = POWER_COLORS[power.kind];
	ctx.save();
	ctx.translate(power.x, power.y);
	// A ring that keeps going out, to be seen from afar
	const beat = still ? 0.4 : (timeMs / 1300 + power.id * 0.37) % 1;
	ctx.strokeStyle = color;
	ctx.globalAlpha = 1 - beat;
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.arc(0, 0, POWER_RADIUS * (1 + beat * 1.3), 0, TAU);
	ctx.stroke();
	ctx.globalAlpha = 1;
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.beginPath();
	ctx.ellipse(4, POWER_RADIUS + 3, POWER_RADIUS * 0.8, POWER_RADIUS * 0.3, 0, 0, TAU);
	ctx.fill();
	ctx.translate(0, Math.sin(phase) * 3);
	ctx.fillStyle = color;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(0, 0, POWER_RADIUS, 0, TAU);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = 'rgba(255,255,255,0.45)';
	ctx.beginPath();
	ctx.ellipse(-POWER_RADIUS * 0.4, -POWER_RADIUS * 0.52, 5, 3, -0.6, 0, TAU);
	ctx.fill();
	drawPowerIcon(ctx, power.kind, POWER_RADIUS * 1.15);
	ctx.restore();
}

const SPIKES = 14;

/** A firewall: red and spiky when it would burst you, calm green cover while you are smaller */
export function drawFirewall(
	ctx: CanvasRenderingContext2D,
	firewall: { x: number; y: number; id: number },
	timeMs: number,
	dangerous: boolean,
	still: boolean
): void {
	const turn = still ? 0 : timeMs / 2600 + firewall.id;
	const breathe = still ? 0 : Math.sin(timeMs / 380 + firewall.id) * 0.03;
	const r = FIREWALL_RADIUS * (1 + breathe);
	ctx.save();
	ctx.translate(firewall.x, firewall.y);
	ctx.fillStyle = 'rgba(17,17,17,0.14)';
	ctx.beginPath();
	ctx.arc(5, 7, r, 0, TAU);
	ctx.fill();
	ctx.save();
	ctx.rotate(turn);
	ctx.beginPath();
	for (let i = 0; i < SPIKES * 2; i++) {
		const angle = (i / (SPIKES * 2)) * TAU;
		const reach = i % 2 === 0 ? r * 1.14 : r * 0.86;
		ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
	}
	ctx.closePath();
	ctx.fillStyle = dangerous ? '#e5484d' : '#6fae72';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.lineJoin = 'round';
	ctx.fill();
	ctx.stroke();
	ctx.restore();
	ctx.fillStyle = dangerous ? '#ffb13d' : '#b9dca8';
	ctx.beginPath();
	ctx.arc(0, 0, r * 0.66, 0, TAU);
	ctx.fill();
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	// Bricks inside, clipped to the core
	ctx.save();
	ctx.clip();
	ctx.strokeStyle = 'rgba(17,17,17,0.55)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	const row = r * 0.33;
	for (let i = -2; i <= 2; i++) {
		ctx.moveTo(-r, i * row);
		ctx.lineTo(r, i * row);
		for (let j = -2; j <= 2; j++) {
			const x = j * row * 1.5 + (i % 2 === 0 ? 0 : row * 0.75);
			ctx.moveTo(x, i * row);
			ctx.lineTo(x, (i + 1) * row);
		}
	}
	ctx.stroke();
	ctx.restore();
	ctx.restore();
}

/** The crown of the biggest bubble, resting on its top edge */
export function drawCrown(
	ctx: CanvasRenderingContext2D,
	x: number,
	top: number,
	size: number
): void {
	ctx.save();
	ctx.translate(x, top);
	ctx.rotate(-0.08);
	ctx.beginPath();
	ctx.moveTo(-size, 0);
	ctx.lineTo(-size * 1.1, -size * 0.95);
	ctx.lineTo(-size * 0.5, -size * 0.45);
	ctx.lineTo(0, -size * 1.2);
	ctx.lineTo(size * 0.5, -size * 0.45);
	ctx.lineTo(size * 1.1, -size * 0.95);
	ctx.lineTo(size, 0);
	ctx.closePath();
	ctx.fillStyle = '#f5c83a';
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(2, size * 0.16);
	ctx.lineJoin = 'round';
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#e5484d';
	ctx.beginPath();
	ctx.arc(0, -size * 0.32, size * 0.17, 0, TAU);
	ctx.fill();
	ctx.restore();
}

export function drawLandmarks(
	ctx: CanvasRenderingContext2D,
	inView: (x: number, y: number, radius: number) => boolean
): void {
	for (const { x, y, w, h, label } of LANDMARKS) {
		if (!inView(x, y, Math.max(w, h) / 2 + 30)) continue;
		ctx.save();
		ctx.translate(x, y);
		ctx.fillStyle = 'rgba(185,154,46,0.34)';
		for (let px = -w / 2 + 14; px < w / 2 - 8; px += 24) {
			ctx.fillRect(px, -h / 2 - 16, 11, 16);
			ctx.fillRect(px, h / 2, 11, 16);
		}
		for (let py = -h / 2 + 14; py < h / 2 - 8; py += 24) {
			ctx.fillRect(-w / 2 - 16, py, 16, 11);
			ctx.fillRect(w / 2, py, 16, 11);
		}
		ctx.fillStyle = 'rgba(63,110,84,0.2)';
		ctx.strokeStyle = 'rgba(17,17,17,0.2)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.roundRect(-w / 2, -h / 2, w, h, 12);
		ctx.fill();
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(-w / 2 + 22, -h / 2 + 22, 7, 0, TAU);
		ctx.stroke();
		ctx.fillStyle = 'rgba(17,17,17,0.17)';
		ctx.font = '800 44px system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, 0, 0);
		ctx.restore();
	}
}
