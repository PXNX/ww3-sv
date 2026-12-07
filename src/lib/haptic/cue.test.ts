import { describe, expect, it } from 'vitest';
import { hapticCue } from './cue';

describe('hapticCue', () => {
	it('has no cue for no intensity', () => {
		expect(hapticCue(0)).toBeNull();
		expect(hapticCue(-3)).toBeNull();
	});

	it('gets heavier with the intensity', () => {
		expect(hapticCue(0.2)).toEqual({ kind: 'impact', style: 'light' });
		expect(hapticCue(0.5)).toEqual({ kind: 'impact', style: 'medium' });
		expect(hapticCue(0.95)).toEqual({ kind: 'impact', style: 'heavy' });
	});

	it('switches exactly at the thresholds', () => {
		expect(hapticCue(0.39)).toEqual({ kind: 'impact', style: 'light' });
		expect(hapticCue(0.4)).toEqual({ kind: 'impact', style: 'medium' });
		expect(hapticCue(0.79)).toEqual({ kind: 'impact', style: 'medium' });
		expect(hapticCue(0.8)).toEqual({ kind: 'impact', style: 'heavy' });
	});

	it('clamps intensities above one', () => {
		expect(hapticCue(4)).toEqual({ kind: 'impact', style: 'heavy' });
	});
});
