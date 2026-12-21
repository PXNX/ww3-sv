import { describe, expect, it } from 'vitest';
import { MAX_RADIUS, START_RADIUS } from './config';
import { growthShare, shownSize, zoomFor } from './render';

describe('the camera', () => {
	it('keeps widening as the bubble grows past the old cap', () => {
		// A fresh bubble is seen at full size
		expect(zoomFor(START_RADIUS)).toBe(1.15);
		// The view keeps opening up instead of stopping early, and never goes below the floor
		expect(zoomFor(150)).toBeLessThan(0.55);
		expect(zoomFor(MAX_RADIUS)).toBe(0.09);
		expect(zoomFor(MAX_RADIUS * 10)).toBe(0.09);
	});
});

describe('the size readout', () => {
	it('shows the size, capped', () => {
		expect(shownSize(150.7)).toBe(150.7);
		expect(shownSize(MAX_RADIUS + 5)).toBe(MAX_RADIUS);
	});

	it('fills the ring with each growth step, not with the share of the whole cap', () => {
		expect(growthShare(START_RADIUS)).toBe(0);
		expect(growthShare(START_RADIUS + 0.4)).toBeCloseTo(0.4, 5);
		expect(growthShare(150.25)).toBeCloseTo(0.25, 5);
		// Full at the cap, and it stays full
		expect(growthShare(MAX_RADIUS)).toBe(1);
		expect(growthShare(MAX_RADIUS * 10)).toBe(1);
	});
});
