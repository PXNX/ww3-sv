import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	CLOUD_META,
	STORAGE_PREFIX,
	createStore,
	isFiniteNumber,
	onStoreWrite,
	type KeyValueStorage
} from './storage.js';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
	data: Map<string, string>;
} {
	const data = new Map(Object.entries(initial));
	return {
		data,
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value);
		},
		removeItem: (key) => {
			data.delete(key);
		}
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('createStore', () => {
	it('reads the fallback without storage', () => {
		const store = createStore(null);
		expect(store.read('coins', 5)).toBe(5);
		expect(store.write('coins', 10)).toBe(false);
		expect(() => store.remove('coins')).not.toThrow();
	});

	it('reads and writes through JSON with the app prefix', () => {
		const storage = memoryStorage();
		const store = createStore(storage);
		expect(store.write('profile', { coins: 12 })).toBe(true);
		expect(storage.data.get(`${STORAGE_PREFIX}profile`)).toBe('{"coins":12}');
		expect(store.read('profile', { coins: 0 })).toEqual({ coins: 12 });
	});

	it('returns the fallback for corrupt or invalid data', () => {
		const storage = memoryStorage({
			[`${STORAGE_PREFIX}corrupt`]: '{not json',
			[`${STORAGE_PREFIX}shape`]: '"nope"'
		});
		const store = createStore(storage);
		expect(store.read('corrupt', { coins: 0 })).toEqual({ coins: 0 });
		expect(store.read('shape', 7, isFiniteNumber)).toBe(7);
	});

	it('validates typed values when a guard is given', () => {
		const storage = memoryStorage({ [`${STORAGE_PREFIX}score`]: '42' });
		const store = createStore(storage);
		expect(store.read('score', 0, isFiniteNumber)).toBe(42);
		expect(store.read('score', 'none', (value): value is string => typeof value === 'string')).toBe(
			'none'
		);
	});

	it('returns false and does not throw when a write fails', () => {
		const storage = memoryStorage();
		vi.spyOn(storage, 'setItem').mockImplementation(() => {
			throw new Error('quota');
		});
		const store = createStore(storage);
		expect(store.write('coins', 1)).toBe(false);
	});

	it('removes an entry and tolerates a remove failure', () => {
		const storage = memoryStorage({ [`${STORAGE_PREFIX}coins`]: '3' });
		const store = createStore(storage);
		store.remove('coins');
		expect(storage.data.has(`${STORAGE_PREFIX}coins`)).toBe(false);
		vi.spyOn(storage, 'removeItem').mockImplementation(() => {
			throw new Error('denied');
		});
		expect(() => store.remove('coins')).not.toThrow();
	});

	it('notifies listeners on successful writes and removes', () => {
		const storage = memoryStorage();
		const store = createStore(storage);
		const heard: string[] = [];
		const stop = onStoreWrite((key) => heard.push(key));
		store.write('a', 1);
		store.write('b', 2);
		store.remove('a');
		stop();
		store.write('c', 3);
		expect(heard).toEqual(['a', 'b', 'a']);
	});

	it('does not notify listeners for failed operations or without storage', () => {
		const listener = vi.fn();
		const stop = onStoreWrite(listener);
		const noStorage = createStore(null);
		noStorage.write('a', 1);
		noStorage.remove('a');

		const storage = memoryStorage();
		vi.spyOn(storage, 'setItem').mockImplementation(() => {
			throw new Error('quota');
		});
		const failing = createStore(storage);
		failing.write('b', 2);
		expect(listener).not.toHaveBeenCalled();
		stop();
	});

	it('keeps cloud-save metadata writes out of the progress listeners', () => {
		const storage = memoryStorage();
		const store = createStore(storage);
		const listener = vi.fn();
		const stop = onStoreWrite(listener);
		store.write(`${CLOUD_META}stamp`, 123);
		store.write('coins', 4);
		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener).toHaveBeenCalledWith('coins');
		stop();
	});
});

describe('isFiniteNumber', () => {
	it('accepts finite numbers only', () => {
		expect(isFiniteNumber(0)).toBe(true);
		expect(isFiniteNumber(-2.5)).toBe(true);
		expect(isFiniteNumber(Number.NaN)).toBe(false);
		expect(isFiniteNumber(Number.POSITIVE_INFINITY)).toBe(false);
		expect(isFiniteNumber('3')).toBe(false);
		expect(isFiniteNumber(null)).toBe(false);
	});
});
