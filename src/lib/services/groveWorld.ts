/*
 * The shared grove, client side: players in the same room walk the same map and see each other.
 * The bot's server keeps one presence row per player (see grove_join, grove_move and grove_world
 * in the bot); the game joins a room, publishes where it is and polls who else is there. Every
 * reply is validated here before a store sees it. Outside Telegram every call fails with
 * UNAVAILABLE and the grove plays alone, exactly as before.
 */
import { call } from '#lib/services/telegram.js';

/** The look colours a friend in the world is drawn with */
export interface GroveLook {
	shirt: string;
	skin: string;
	hair: string;
}

export interface GroveFriend extends GroveLook {
	id: string;
	name: string;
	x: number;
	y: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

function toCoord(value: unknown): number | null {
	if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
	return Math.min(100_000, value);
}

function toColour(value: unknown, fallback: string): string {
	return typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value) ? value : fallback;
}

function toName(entry: Record<string, unknown>): string {
	const first = typeof entry.first_name === 'string' ? entry.first_name.trim() : '';
	if (first) return first.slice(0, 32);
	const username = typeof entry.username === 'string' ? entry.username.trim() : '';
	if (username) return `@${username.slice(0, 24)}`;
	return '???';
}

/** Reads the players of a grove_world reply, dropping anything it cannot trust */
export function parseWorldPlayers(value: unknown): GroveFriend[] {
	if (!isRecord(value) || !Array.isArray(value.players)) return [];
	const friends: GroveFriend[] = [];
	for (const entry of value.players.slice(0, 12)) {
		if (!isRecord(entry)) continue;
		const x = toCoord(entry.x);
		const y = toCoord(entry.y);
		const id = typeof entry.id === 'number' || typeof entry.id === 'string' ? String(entry.id) : '';
		if (x === null || y === null || id === '') continue;
		const look = isRecord(entry.look) ? entry.look : {};
		friends.push({
			id,
			name: toName(entry),
			x,
			y,
			shirt: toColour(look.shirt, '#7c8c5c'),
			skin: toColour(look.skin, '#f6c9a0'),
			hair: toColour(look.hair, '#111111')
		});
	}
	return friends;
}

/** Joins a room; false when the server is not there or the code is refused */
export async function joinGroveWorld(room: string): Promise<boolean> {
	try {
		await call('grove_join', { room });
		return true;
	} catch {
		return false;
	}
}

/** Publishes where the player is; a lost call just means a blink on a friend's map */
export async function publishGrovePosition(
	room: string,
	x: number,
	y: number,
	look: GroveLook
): Promise<void> {
	try {
		await call('grove_move', {
			room,
			x: Math.round(x),
			y: Math.round(y),
			look
		});
	} catch {
		// Alone or offline: nothing to do
	}
}

/** Who else is in the room right now */
export async function groveWorldPlayers(room: string): Promise<GroveFriend[]> {
	try {
		return parseWorldPlayers(await call<unknown>('grove_world', { room }));
	} catch {
		return [];
	}
}
