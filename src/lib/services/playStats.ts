/*
 * Local play-time statistics.
 *
 * Records how long the player spends in each game/learning mode. Data stays in this browser
 * (same privacy model as telemetry): no network, no free-form text, only mode ids and durations.
 * The telemetry page shows these stats to the player; admin-wide aggregates are reported
 * separately via the bot API when available.
 */

import type { KeyValueStorage } from './storage.js';
import { telemetry } from './telemetry.js';

export const PLAY_STATS_KEY = 'telemetry:play:v1';

export interface ModePlayStat {
	mode: string;
	sessions: number;
	totalMs: number;
	lastAt: number;
}

interface PlayLog {
	modes: Record<string, ModePlayStat>;
}

function memoryStorage(): KeyValueStorage {
	const values = new Map<string, string>();
	return {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => void values.set(key, value),
		removeItem: (key) => void values.delete(key)
	};
}

function browserStorage(): KeyValueStorage {
	try {
		if (typeof localStorage === 'undefined') return memoryStorage();
		const probe = 'telemetry:play:probe';
		localStorage.setItem(probe, '1');
		localStorage.removeItem(probe);
		return localStorage;
	} catch {
		return memoryStorage();
	}
}

function validLog(value: unknown): PlayLog {
	if (!value || typeof value !== 'object') return { modes: {} };
	const log = value as { modes?: unknown };
	if (!log.modes || typeof log.modes !== 'object') return { modes: {} };
	const modes: Record<string, ModePlayStat> = {};
	for (const [mode, raw] of Object.entries(log.modes as Record<string, unknown>)) {
		if (!/^[a-z0-9_-]{1,40}$/.test(mode) || !raw || typeof raw !== 'object') continue;
		const r = raw as Partial<ModePlayStat>;
		const sessions = Number.isFinite(r.sessions)
			? Math.max(0, Math.floor(r.sessions as number))
			: 0;
		const totalMs = Number.isFinite(r.totalMs) ? Math.max(0, Math.floor(r.totalMs as number)) : 0;
		const lastAt = Number.isFinite(r.lastAt) ? Math.max(0, Math.floor(r.lastAt as number)) : 0;
		if (sessions === 0 && totalMs === 0) continue;
		modes[mode] = { mode, sessions, totalMs, lastAt };
	}
	return { modes };
}

export interface PlayStats {
	/** Record a completed play session. */
	record(mode: string, durationMs: number, at?: number): void;
	/** Start tracking a mode; returns a stop function that records the elapsed time. */
	start(mode: string): () => void;
	/** All mode stats, most played first. */
	modes(): ModePlayStat[];
	/** Total tracked play time in ms. */
	totalMs(): number;
	/** Clear all local play stats. */
	clear(): void;
	exportJson(): string;
}

export interface PlayStatsOptions {
	now?: () => number;
	storage?: KeyValueStorage;
}

export function createPlayStats({
	now = Date.now,
	storage = browserStorage()
}: PlayStatsOptions = {}): PlayStats {
	let cached: PlayLog | null = null;

	function read(): PlayLog {
		if (cached) return cached;
		try {
			const raw = storage.getItem(PLAY_STATS_KEY);
			cached = raw ? validLog(JSON.parse(raw)) : { modes: {} };
		} catch {
			cached = { modes: {} };
		}
		return cached;
	}

	function write(log: PlayLog) {
		cached = log;
		try {
			storage.setItem(PLAY_STATS_KEY, JSON.stringify(log));
		} catch {
			// ignore
		}
	}

	function record(mode: string, durationMs: number, at = now()) {
		if (!/^[a-z0-9_-]{1,40}$/.test(mode)) return;
		const ms = Math.max(0, Math.min(Math.floor(durationMs), 24 * 60 * 60 * 1000));
		if (ms < 1000) return; // ignore accidental blips
		const log = read();
		const prev = log.modes[mode] ?? { mode, sessions: 0, totalMs: 0, lastAt: 0 };
		log.modes[mode] = {
			mode,
			sessions: prev.sessions + 1,
			totalMs: prev.totalMs + ms,
			lastAt: Math.max(prev.lastAt, Math.floor(at))
		};
		write(log);
		telemetry.track('mode_session', { mode, sec: Math.round(ms / 1000) });
	}

	return {
		record,
		start(mode: string) {
			const started = now();
			telemetry.track('mode_enter', { mode });
			let done = false;
			return () => {
				if (done) return;
				done = true;
				const ms = now() - started;
				telemetry.track('mode_leave', { mode, sec: Math.round(Math.max(0, ms) / 1000) });
				record(mode, ms, now());
			};
		},
		modes() {
			return Object.values(read().modes).sort(
				(a, b) => b.totalMs - a.totalMs || b.lastAt - a.lastAt
			);
		},
		totalMs() {
			return Object.values(read().modes).reduce((sum, m) => sum + m.totalMs, 0);
		},
		clear() {
			write({ modes: {} });
		},
		exportJson() {
			return JSON.stringify(read(), null, 2);
		}
	};
}

export const playStats = createPlayStats();
