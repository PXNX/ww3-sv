import { describe, expect, it } from 'vitest';
import { COOP_RENDER_DELAY_MS, PeerClock, Track } from './smooth';

describe("a peer's clock", () => {
	it('maps send times so the fastest frame sets the offset', () => {
		const clock = new PeerClock();
		// The peer's clock runs 5000 ms ahead; frames take 40 to 120 ms
		expect(clock.observe(10_000, 5_040)).toBe(5_040);
		expect(clock.observe(10_080, 5_200)).toBe(5_120);
		expect(clock.observe(10_160, 5_200)).toBe(5_200);
		// A faster frame pulls the offset down; later ones keep it
		expect(clock.observe(10_240, 5_250)).toBe(5_250);
		expect(clock.observe(10_320, 5_400)).toBe(5_330);
	});

	it('forgets an old fast frame after a while', () => {
		const clock = new PeerClock();
		clock.observe(0, 10);
		for (let i = 1; i <= 60; i++) clock.observe(i * 80, i * 80 + 50);
		expect(clock.observe(61 * 80, 61 * 80 + 50)).toBe(61 * 80 + 50);
	});
});

describe('a smoothed track', () => {
	it('moves evenly although the frames arrive in bursts', () => {
		const clock = new PeerClock();
		const track = new Track();
		// A tank driving at 100 px/s, sending every 80 ms; the network delivers in pairs
		const arrivals = [40, 40, 220, 220, 380, 380, 540, 540, 700, 700];
		arrivals.forEach((arrived, i) => {
			const sent = i * 80;
			track.push(clock.observe(sent, arrived), sent / 10, 0);
		});
		const xs: number[] = [];
		for (let now = 400; now <= 700; now += 16) {
			xs.push(track.sample(now - COOP_RENDER_DELAY_MS)!.x);
		}
		const steps = xs.slice(1).map((x, i) => x - xs[i]);
		for (const step of steps) expect(step).toBeCloseTo(1.6, 5);
	});

	it('glides on briefly when a frame is late, then holds', () => {
		const track = new Track();
		track.push(0, 0, 0);
		track.push(80, 8, 0);
		expect(track.sample(120)!.x).toBeCloseTo(12);
		expect(track.sample(10_000)!.x).toBeCloseTo(8 + 16);
	});

	it('takes a respawn at once instead of sliding across the map', () => {
		const track = new Track();
		track.push(0, 100, 100);
		track.push(80, 108, 100);
		track.push(160, 1500, 1500);
		expect(track.sample(120)).toMatchObject({ x: 1500, y: 1500 });
	});

	it('turns the short way round', () => {
		const track = new Track();
		track.push(0, 0, 0, [Math.PI - 0.1]);
		track.push(80, 0, 0, [-Math.PI + 0.1]);
		const angle = track.sample(40)!.angles[0];
		expect(Math.abs(Math.abs(angle) - Math.PI)).toBeLessThan(0.01);
	});

	it('ignores a late duplicate', () => {
		const track = new Track();
		track.push(0, 0, 0);
		track.push(80, 8, 0);
		track.push(40, 999, 0);
		expect(track.sample(40)!.x).toBeCloseTo(4);
	});
});
