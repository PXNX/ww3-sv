/*
 * Answering the room: the window can be shut before a draft and the door before it creaks, the
 * laser dot can be caught, and wisps, the little spirits that come for the candles from the second
 * night on, can be banished with a tap. Pure rules; the step functions apply them.
 */
import { candlePosition, distance, type Point } from './geometry';
import type { Candle } from './candles';
import { WARD_TAP_RADIUS, WISP_GAP_MIN_MS, WISP_GAP_MS, WISP_TRAVEL_MS } from './config';
import type { RoomEvent } from './reactions';

/** Where to tap to keep an event out; events without a place have to be sat through */
export const WARD_PLACE: Partial<Record<RoomEvent, Point>> = {
	draft: { x: 99, y: 109 },
	creak: { x: 914, y: 888 }
};

export function wardPlace(event: RoomEvent): Point | null {
	return WARD_PLACE[event] ?? null;
}

export function wardsAt(event: RoomEvent, at: Point): boolean {
	const place = wardPlace(event);
	return place !== null && distance(place, at) <= WARD_TAP_RADIUS;
}

export interface Wisp {
	id: number;
	/** The candle it is after */
	candle: number;
	/** Where it came in */
	from: Point;
	ageMs: number;
}

/** Where a wisp is: it weaves from the rim of the room to its candle */
export function wispPosition(wisp: Wisp): Point {
	const t = Math.min(1, wisp.ageMs / WISP_TRAVEL_MS);
	const to = candlePosition(wisp.candle);
	const dx = to.x - wisp.from.x;
	const dy = to.y - wisp.from.y;
	const length = Math.hypot(dx, dy) || 1;
	const weave = Math.sin(t * Math.PI * 4 + wisp.id) * 46 * (1 - t);
	return {
		x: wisp.from.x + dx * t - (dy / length) * weave,
		y: wisp.from.y - 20 * Math.sin(t * Math.PI) + dy * t + (dx / length) * weave
	};
}

/** A new wisp on its way to a burning candle nobody else is after; null when the room is dark */
export function spawnWisp(
	id: number,
	candles: readonly Candle[],
	wisps: readonly Wisp[],
	random: () => number
): Wisp | null {
	const open = candles.flatMap((candle, index) =>
		candle.lit && !wisps.some((wisp) => wisp.candle === index) ? [index] : []
	);
	if (open.length === 0) return null;
	const candle = open[Math.floor(random() * open.length)];
	// It comes from the far side of the room, so there is time to see it
	const target = candlePosition(candle);
	const from = { x: 1000 - target.x, y: 1020 - target.y };
	return { id, candle, from, ageMs: 0 };
}

export function wispGapMs(night: number): number {
	return Math.max(WISP_GAP_MIN_MS, WISP_GAP_MS - (night - 2) * 900);
}
