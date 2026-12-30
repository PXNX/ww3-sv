import { describe, expect, it } from 'vitest';
import { createPlayStats } from './playStats.js';

function memoryStorage() {
	const values = new Map<string, string>();
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value),
		removeItem: (key: string) => void values.delete(key)
	};
}

describe('playStats', () => {
	it('records sessions and totals per mode', () => {
		let t = 1000;
		const stats = createPlayStats({ now: () => t, storage: memoryStorage() });
		const stop = stats.start('blocks');
		t += 5000;
		stop();
		const stop2 = stats.start('blocks');
		t += 3000;
		stop2();

		const modes = stats.modes();
		expect(modes).toHaveLength(1);
		expect(modes[0]).toMatchObject({ mode: 'blocks', sessions: 2, totalMs: 8000 });
		expect(stats.totalMs()).toBe(8000);
	});

	it('ignores blips under 1s and invalid modes', () => {
		const t = 1000;
		const stats = createPlayStats({ now: () => t, storage: memoryStorage() });
		stats.record('ok', 999);
		stats.record('bad name!', 5000);
		expect(stats.modes()).toHaveLength(0);
		stats.record('ok', 1000);
		expect(stats.modes()[0].sessions).toBe(1);
	});

	it('clears stats', () => {
		const stats = createPlayStats({ now: () => 1000, storage: memoryStorage() });
		stats.record('chess', 5000);
		expect(stats.modes()).toHaveLength(1);
		stats.clear();
		expect(stats.modes()).toHaveLength(0);
	});
});
