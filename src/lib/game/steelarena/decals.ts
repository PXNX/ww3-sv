/*
 * What a battle leaves on the ground of Steel Arena: tread marks behind every hull and scorch
 * marks where something blew up. Purely visual, kept by the canvas and fed with positions, so the
 * rules never know about it.
 */

interface Tread {
	x: number;
	y: number;
	angle: number;
	width: number;
	bornMs: number;
}

interface Scar {
	x: number;
	y: number;
	radius: number;
	bornMs: number;
}

/** A vehicle as far as its treads are concerned */
export interface Treader {
	key: string;
	x: number;
	y: number;
	angle: number;
	radius: number;
}

const TREAD_GAP = 9;
const TREAD_LIFE_MS = 5200;
const MAX_TREADS = 420;
const SCAR_LIFE_MS = 22_000;
const MAX_SCARS = 36;

export class ArenaDecals {
	#treads: Tread[] = [];
	#scars: Scar[] = [];
	#last = new Map<string, { x: number; y: number }>();

	reset(): void {
		this.#treads = [];
		this.#scars = [];
		this.#last.clear();
	}

	scorch(x: number, y: number, radius: number, nowMs: number): void {
		this.#scars.push({ x, y, radius, bornMs: nowMs });
		if (this.#scars.length > MAX_SCARS) this.#scars.shift();
	}

	track(vehicles: Iterable<Treader>, nowMs: number): void {
		const seen = new Set<string>();
		for (const { key, x, y, angle, radius } of vehicles) {
			seen.add(key);
			const last = this.#last.get(key);
			const moved = last ? Math.hypot(x - last.x, y - last.y) : 0;
			if (last && moved < TREAD_GAP) continue;
			this.#last.set(key, { x, y });
			// The first sight of a hull, or a respawn across the map, leaves no line
			if (!last || moved > 80) continue;
			this.#treads.push({ x, y, angle, width: radius * 0.72, bornMs: nowMs });
		}
		for (const key of this.#last.keys()) if (!seen.has(key)) this.#last.delete(key);
		if (this.#treads.length > MAX_TREADS) {
			this.#treads.splice(0, this.#treads.length - MAX_TREADS);
		}
		this.#treads = this.#treads.filter((tread) => nowMs - tread.bornMs < TREAD_LIFE_MS);
		this.#scars = this.#scars.filter((scar) => nowMs - scar.bornMs < SCAR_LIFE_MS);
	}

	draw(
		ctx: CanvasRenderingContext2D,
		nowMs: number,
		visible: (x: number, y: number, radius: number) => boolean
	): void {
		for (const scar of this.#scars) {
			if (!visible(scar.x, scar.y, scar.radius)) continue;
			const fade = Math.min(1, (SCAR_LIFE_MS - (nowMs - scar.bornMs)) / 5000);
			ctx.fillStyle = `rgba(44,36,24,${0.3 * fade})`;
			ctx.beginPath();
			for (let i = 0; i <= 24; i++) {
				const angle = (i / 24) * Math.PI * 2;
				const reach = scar.radius * (0.86 + 0.1 * Math.sin(i * 1.3 + scar.x));
				ctx.lineTo(scar.x + Math.cos(angle) * reach, scar.y + Math.sin(angle) * reach);
			}
			ctx.fill();
			ctx.fillStyle = `rgba(28,22,15,${0.32 * fade})`;
			ctx.beginPath();
			ctx.arc(scar.x, scar.y, scar.radius * 0.42, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.lineWidth = 5;
		ctx.lineCap = 'butt';
		// Treads fade in a few steps, so each step is one stroke instead of one per mark
		const steps = 4;
		for (let step = 0; step < steps; step++) {
			ctx.beginPath();
			for (const tread of this.#treads) {
				const age = (nowMs - tread.bornMs) / TREAD_LIFE_MS;
				if (Math.min(steps - 1, Math.floor(age * steps)) !== step) continue;
				if (!visible(tread.x, tread.y, 30)) continue;
				const nx = -Math.sin(tread.angle);
				const ny = Math.cos(tread.angle);
				const dx = Math.cos(tread.angle) * 2.5;
				const dy = Math.sin(tread.angle) * 2.5;
				for (const side of [-1, 1]) {
					const x = tread.x + nx * tread.width * side;
					const y = tread.y + ny * tread.width * side;
					ctx.moveTo(x - dx, y - dy);
					ctx.lineTo(x + dx, y + dy);
				}
			}
			ctx.strokeStyle = `rgba(62,52,32,${0.34 * (1 - step / steps)})`;
			ctx.stroke();
		}
	}
}
