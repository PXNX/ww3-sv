import { describe, expect, it } from 'vitest';
import { MAX_RADIUS, START_RADIUS } from './config';
import { zoomFor } from './render';

describe('the camera', () => {
	it('keeps widening as the bubble grows past the old cap', () => {
		// A fresh bubble is seen at full size
		expect(zoomFor(START_RADIUS)).toBe(1.15);
		// The view keeps opening up instead of stopping early, and never goes below the floor
		expect(zoomFor(150)).toBeLessThan(0.55);
		expect(zoomFor(MAX_RADIUS)).toBe(0.32);
		expect(zoomFor(MAX_RADIUS * 10)).toBe(0.32);
	});
});
