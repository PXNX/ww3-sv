import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HERO_SPRITE_FRAMES, heroSprite, isHeroKind } from './beachheadHeroArt.js';

describe('Blender-rendered Beachhead commanders', () => {
	it('names only the two heroes', () => {
		expect(isHeroKind('azov')).toBe(true);
		expect(isHeroKind('hero')).toBe(true);
		expect(isHeroKind('tank')).toBe(false);
	});

	it('ships a twelve-frame sheet for each hero', () => {
		for (const kind of ['azov', 'hero'] as const) {
			expect(heroSprite(kind)).toBe(`/assets/beachhead/heroes/${kind}.webp`);
			const file = `static${heroSprite(kind)}`;
			expect(existsSync(file), file).toBe(true);
			const bytes = readFileSync(file);
			expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
			expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
			const chunk = bytes.toString('ascii', 12, 16);
			let width: number;
			let height: number;
			if (chunk === 'VP8X') {
				width = 1 + bytes.readUIntLE(24, 3);
				height = 1 + bytes.readUIntLE(27, 3);
			} else if (chunk === 'VP8L') {
				expect(bytes[20]).toBe(0x2f);
				const b1 = bytes[21]!;
				const b2 = bytes[22]!;
				const b3 = bytes[23]!;
				const b4 = bytes[24]!;
				width = 1 + (((b2 & 0x3f) << 8) | b1);
				height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
			} else {
				expect(chunk).toBe('VP8 ');
				width = bytes.readUInt16LE(26) & 0x3fff;
				height = bytes.readUInt16LE(28) & 0x3fff;
			}
			expect(width).toBe(192 * HERO_SPRITE_FRAMES);
			expect(height).toBe(192);
		}
	});
});
