import { describe, expect, it } from 'vitest';
import { parseWorldPlayers } from './groveWorld.js';

describe('the shared grove', () => {
	it('reads the players of a reply', () => {
		const players = parseWorldPlayers({
			players: [
				{
					id: 7,
					first_name: 'Ada',
					x: 120,
					y: 340,
					look: { shirt: '#ff0000', skin: '#00ff00', hair: '#0000ff' }
				},
				{ id: '9', username: 'bob', x: 1, y: 2 }
			]
		});
		expect(players).toEqual([
			{ id: '7', name: 'Ada', x: 120, y: 340, shirt: '#ff0000', skin: '#00ff00', hair: '#0000ff' },
			{ id: '9', name: '@bob', x: 1, y: 2, shirt: '#7c8c5c', skin: '#f6c9a0', hair: '#111111' }
		]);
	});

	it('drops broken players and bad colours', () => {
		const players = parseWorldPlayers({
			players: [
				null,
				'x',
				{ id: 1 },
				{ id: 2, x: -1, y: 0 },
				{ id: 3, x: 5, y: 6, look: { shirt: 'red' } }
			]
		});
		expect(players).toEqual([
			{ id: '3', name: '???', x: 5, y: 6, shirt: '#7c8c5c', skin: '#f6c9a0', hair: '#111111' }
		]);
	});

	it('ignores a reply that is not a list', () => {
		expect(parseWorldPlayers(null)).toEqual([]);
		expect(parseWorldPlayers({ players: 'nope' })).toEqual([]);
	});
});
