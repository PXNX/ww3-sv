/*
 * Smooth motion for things another device moves. Frames come every COOP_FRAME_MS, but the network
 * delivers them unevenly: two at once, then a gap. Guessing a speed from when frames arrive turns
 * that unevenness into visible jumps. Instead every frame carries the time its sender built it; a
 * PeerClock maps that onto this device's clock, and a Track draws the thing a little in the past
 * (COOP_RENDER_DELAY_MS), always between two real positions it was told about.
 */

/** How far in the past other players' things are drawn: one frame interval plus room for jitter */
export const COOP_RENDER_DELAY_MS = 130;
/** How long a track glides on past its newest position when a frame is late, before it waits */
const MAX_EXTRAPOLATE_MS = 160;
/** A jump this long between two positions (a respawn) is taken at once instead of slid across */
const TELEPORT = 300;
/** Positions a track keeps; a handful of frames is enough to bridge late ones */
const KEPT = 8;
/** Offset samples a clock keeps: about three seconds of frames */
const CLOCK_SAMPLES = 40;

/**
 * Maps the send times of one peer onto this device's clock. The fastest frame of the last few
 * seconds sets the offset, so a frame that took longer is simply older, never from the future.
 */
export class PeerClock {
	#offsets: number[] = [];
	#min = Number.POSITIVE_INFINITY;

	/** Takes in a frame sent at `sentAt` (sender's clock) that arrived at `arrivedAt` (this one) */
	observe(sentAt: number, arrivedAt: number): number {
		const offset = arrivedAt - sentAt;
		this.#offsets.push(offset);
		if (this.#offsets.length > CLOCK_SAMPLES) {
			const dropped = this.#offsets.shift()!;
			if (dropped === this.#min) this.#min = Math.min(...this.#offsets);
		}
		this.#min = Math.min(this.#min, offset);
		return sentAt + this.#min;
	}
}

interface Sample {
	at: number;
	x: number;
	y: number;
	angles: number[];
}

/** The motion of one thing, as positions with the (local) time they were true */
export class Track {
	#samples: Sample[] = [];

	/** Adds where the thing was at `at`; `angles` are interpolated the short way round */
	push(at: number, x: number, y: number, angles: number[] = []): void {
		const last = this.#samples.at(-1);
		if (last && at <= last.at) {
			// Same moment or older: a late duplicate, the newer one stands
			if (at === last.at) this.#samples[this.#samples.length - 1] = { at, x, y, angles };
			return;
		}
		if (last && Math.hypot(x - last.x, y - last.y) > TELEPORT) this.#samples = [];
		this.#samples.push({ at, x, y, angles });
		if (this.#samples.length > KEPT) this.#samples.shift();
	}

	/** Where the thing was at `at`, or null before the first position */
	sample(at: number): { x: number; y: number; angles: number[] } | null {
		const samples = this.#samples;
		if (samples.length === 0) return null;
		const first = samples[0];
		if (samples.length === 1 || at <= first.at) return first;
		const last = samples[samples.length - 1];
		if (at >= last.at) {
			// Late news: glide on a little in the last direction, then hold
			const before = samples[samples.length - 2];
			const span = last.at - before.at;
			const ahead = Math.min(at - last.at, MAX_EXTRAPOLATE_MS);
			if (span <= 0) return last;
			return mix(before, last, 1 + ahead / span);
		}
		for (let i = samples.length - 2; i >= 0; i--) {
			const a = samples[i];
			if (a.at <= at) {
				const b = samples[i + 1];
				return mix(a, b, (at - a.at) / (b.at - a.at));
			}
		}
		return first;
	}
}

function mix(a: Sample, b: Sample, t: number): { x: number; y: number; angles: number[] } {
	return {
		x: a.x + (b.x - a.x) * t,
		y: a.y + (b.y - a.y) * t,
		// Angles do not run on past the newest one
		angles: b.angles.map((angle, i) => mixAngle(a.angles[i] ?? angle, angle, Math.min(1, t)))
	};
}

function mixAngle(a: number, b: number, t: number): number {
	let delta = (b - a) % (Math.PI * 2);
	if (delta > Math.PI) delta -= Math.PI * 2;
	if (delta < -Math.PI) delta += Math.PI * 2;
	return a + delta * t;
}
