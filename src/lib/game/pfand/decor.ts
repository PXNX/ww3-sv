/*
 * Purely decorative dressing for the Pfand machine: the supermarket aisle seen behind the
 * glass and the coin stack in the payout tray. Everything is deterministic, so the scene looks
 * the same on every visit, and nothing here can touch the bottles, the cart or the score.
 */

export interface AisleItem {
	/** Left edge, in field units */
	x: number;
	width: number;
	height: number;
	kind: 'bottle' | 'box' | 'can';
	/** Index into AISLE_TONES */
	tone: number;
}

export interface AisleShelf {
	y: number;
	items: AisleItem[];
	/** The price tag hanging under the shelf board */
	tag: { x: number; tone: number };
}

export interface AisleLamp {
	x: number;
	width: number;
	/** Seconds of animation offset, so the tubes do not flicker in sync */
	phase: number;
}

export interface AisleDecor {
	shelves: AisleShelf[];
	lamps: AisleLamp[];
}

/** Muted packaging colors of the aisle, kept in the family of the design tokens */
export const AISLE_TONES = [
	'#d9a7a7',
	'#a9c4a1',
	'#c9b9d9',
	'#e8d59a',
	'#a7c7d9',
	'#e0b7a0'
] as const;

/** The coins lying in the machine's payout tray, relative to the tray's top-left corner */
export const TRAY_COINS = [
	{ x: 4.4, y: 1.5, r: 1.15 },
	{ x: 6.3, y: 0.7, r: 1.15 },
	{ x: 8.1, y: 1.6, r: 1.15 },
	{ x: 6.6, y: 1.9, r: 1.15 }
] as const;

/** One stable value in [0, 1) per seed and salt */
function hash(seed: number, salt: number): number {
	let h = (seed >>> 0) ^ Math.imul(salt + 1, 0x9e3779b1);
	h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
	h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

/**
 * The stocked shelves of the supermarket aisle behind the glass: five rows filled left to right
 * with packages of varying width and height, plus a price tag under each row.
 */
export function aisleDecor(width = 100, seed = 11): AisleDecor {
	const shelves: AisleShelf[] = [];
	const rows = 5;
	for (let row = 0; row < rows; row++) {
		const y = 20 + row * 17;
		const items: AisleItem[] = [];
		let x = 2;
		let index = 0;
		while (x < width - 5) {
			const roll = hash(seed, row * 31 + index * 7);
			const itemWidth = 3.4 + roll * 4.6;
			const kind = roll < 0.45 ? 'bottle' : roll < 0.78 ? 'box' : 'can';
			items.push({
				x,
				width: itemWidth,
				height:
					kind === 'bottle'
						? 6 + hash(seed, row * 13 + index) * 3
						: 4.4 + hash(seed, row * 17 + index) * 2.4,
				kind,
				tone: Math.floor(hash(seed, row * 19 + index * 3) * AISLE_TONES.length)
			});
			x += itemWidth + 0.7 + hash(seed, row * 23 + index) * 1.4;
			index++;
		}
		shelves.push({
			y,
			items,
			tag: {
				x: 8 + hash(seed, row * 41) * (width - 20),
				tone: row % AISLE_TONES.length
			}
		});
	}
	const lamps: AisleLamp[] = Array.from({ length: 4 }, (_, index) => ({
		x: 6 + index * 24,
		width: 14,
		phase: -hash(seed, index + 101) * 5
	}));
	return { shelves, lamps };
}
