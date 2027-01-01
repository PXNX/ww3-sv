import { describe, expect, it } from 'vitest';
import { tutorialPlacement, tutorialTapHits } from './tutorial.js';

const rect = (left: number, top: number, width: number, height: number) => ({
	left,
	top,
	width,
	height
});

describe('tutorialPlacement', () => {
	it('centers the card near the bottom when there is no spotlight', () => {
		expect(tutorialPlacement({ width: 800, height: 600 }, null, 210)).toEqual({
			width: 360,
			left: 220,
			top: 370
		});
	});

	it('rounds the centered left edge when the remaining space is odd', () => {
		expect(tutorialPlacement({ width: 801, height: 600 }, null, 210).left).toBe(221);
	});

	it('shrinks the card with the frame and stays inside narrow frames', () => {
		expect(tutorialPlacement({ width: 320, height: 568 }, null, 210)).toEqual({
			width: 296,
			left: 12,
			top: 338
		});
		expect(tutorialPlacement({ width: 280, height: 500 }, null, 210)).toEqual({
			width: 256,
			left: 12,
			top: 270
		});
	});

	it('keeps the minimum card width when the frame is very narrow', () => {
		expect(tutorialPlacement({ width: 264, height: 500 }, null, 210)).toEqual({
			width: 240,
			left: 12,
			top: 270
		});
		expect(tutorialPlacement({ width: 240, height: 400 }, null, 210)).toEqual({
			width: 240,
			left: 0,
			top: 170
		});
	});

	it('places the card below a spotlight with room underneath', () => {
		expect(tutorialPlacement({ width: 800, height: 600 }, rect(370, 100, 60, 40), 200)).toEqual({
			width: 360,
			left: 220,
			top: 158
		});
	});

	it('places the card above a spotlight when there is no room below', () => {
		expect(tutorialPlacement({ width: 800, height: 600 }, rect(370, 450, 60, 40), 200)).toEqual({
			width: 360,
			left: 220,
			top: 232
		});
	});

	it('allows the card to sit exactly on the top margin above a spot', () => {
		expect(tutorialPlacement({ width: 800, height: 600 }, rect(370, 280, 60, 40), 250).top).toBe(
			12
		);
	});

	it('falls back to the bottom edge when neither below nor above fits', () => {
		expect(tutorialPlacement({ width: 800, height: 300 }, rect(370, 100, 60, 40), 250)).toEqual({
			width: 360,
			left: 220,
			top: 38
		});
	});

	it('clamps the card to the left and right frame edges', () => {
		expect(tutorialPlacement({ width: 800, height: 600 }, rect(0, 100, 20, 40), 200).left).toBe(12);
		expect(tutorialPlacement({ width: 800, height: 600 }, rect(740, 100, 60, 40), 200).left).toBe(
			428
		);
		expect(tutorialPlacement({ width: 400, height: 600 }, rect(340, 100, 60, 40), 200).left).toBe(
			28
		);
	});

	it('clamps the card inside a narrow frame', () => {
		const frame = { width: 320, height: 568 };
		for (const spot of [rect(0, 100, 20, 40), rect(290, 100, 30, 40)]) {
			const placement = tutorialPlacement(frame, spot, 200);
			expect(placement.width).toBe(296);
			expect(placement.left).toBe(12);
			expect(placement.left + placement.width).toBeLessThanOrEqual(frame.width - 12);
		}
	});

	it('measures the spotlight relative to an offset frame origin', () => {
		const local = tutorialPlacement({ width: 800, height: 600 }, rect(370, 350, 60, 40), 200);
		const offset = tutorialPlacement(
			{ width: 800, height: 600, x: 120, y: 50 },
			rect(490, 400, 60, 40),
			200
		);
		expect(offset).toEqual(local);
		expect(offset).toEqual({ width: 360, left: 220, top: 132 });
	});

	it('ignores the frame origin when there is no spotlight', () => {
		expect(tutorialPlacement({ width: 800, height: 600, x: 120, y: 50 }, null, 210)).toEqual(
			tutorialPlacement({ width: 800, height: 600 }, null, 210)
		);
	});

	it('pins the card to the top margin on a short frame', () => {
		expect(tutorialPlacement({ width: 375, height: 180 }, null, 400)).toEqual({
			width: 351,
			left: 12,
			top: 12
		});
	});

	it('pins the card to the top margin when the card is taller than the frame', () => {
		const placement = tutorialPlacement({ width: 375, height: 180 }, rect(0, 140, 50, 30), 400);
		expect(placement).toEqual({ width: 351, left: 12, top: 12 });
	});

	it('never chooses a negative top for a huge card in a tall frame', () => {
		const placement = tutorialPlacement({ width: 800, height: 600 }, rect(370, 300, 60, 40), 800);
		expect(placement.top).toBe(12);
	});
});

const spot = { left: 100, top: 100, right: 200, bottom: 160 };

describe('tutorialTapHits', () => {
	it('counts a tap on the highlighted control', () => {
		expect(tutorialTapHits({ x: 0, y: 0 }, true, spot)).toBe(true);
	});

	it('counts a tap inside the spotlight even when a Start overlay took the event', () => {
		expect(tutorialTapHits({ x: 150, y: 130 }, false, spot)).toBe(true);
	});

	it('ignores taps outside the spotlight', () => {
		expect(tutorialTapHits({ x: 20, y: 20 }, false, spot)).toBe(false);
	});

	it('counts a tap on the visible 6px spotlight border', () => {
		expect(tutorialTapHits({ x: 96, y: 130 }, false, spot)).toBe(true);
	});

	it('ignores taps just outside the visible spotlight border', () => {
		expect(tutorialTapHits({ x: 93, y: 130 }, false, spot)).toBe(false);
		expect(tutorialTapHits({ x: 207, y: 130 }, false, spot)).toBe(false);
		expect(tutorialTapHits({ x: 150, y: 93 }, false, spot)).toBe(false);
		expect(tutorialTapHits({ x: 150, y: 167 }, false, spot)).toBe(false);
	});

	it('ignores taps on the edges when there is no spotlight to measure', () => {
		expect(tutorialTapHits({ x: 150, y: 130 }, false, null)).toBe(false);
	});
});
