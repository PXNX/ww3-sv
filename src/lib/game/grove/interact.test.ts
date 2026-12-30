import { describe, expect, it } from 'vitest';
import { HIDDEN_THINGS } from './hidden.js';
import { pickInteractTarget, type GroveInteractInput } from './interact.js';
import { NPC_SPOTS, PORTALS, SITES } from './world.js';

const empty: GroveInteractInput = {
	near: false,
	backpackFull: false,
	site: null,
	npc: null,
	portal: null,
	hidden: null
};

describe('Grove interact target', () => {
	it('prefers a card in reach over a shop, techbro, portal or lost thing', () => {
		const input = {
			...empty,
			near: true,
			site: SITES[0]!,
			npc: NPC_SPOTS[0]!,
			portal: PORTALS[0]!,
			hidden: HIDDEN_THINGS[0]!
		};
		expect(pickInteractTarget(input)).toEqual({ kind: 'harvest' });
	});

	it('falls through to the other targets when the backpack is full', () => {
		const base = { ...empty, near: true, backpackFull: true };
		expect(pickInteractTarget({ ...base, site: SITES[0]! })).toEqual({
			kind: 'site',
			site: SITES[0]!
		});
		expect(pickInteractTarget({ ...base, npc: NPC_SPOTS[0]! })).toEqual({
			kind: 'npc',
			npc: NPC_SPOTS[0]!
		});
		expect(pickInteractTarget({ ...base, portal: PORTALS[0]! })).toEqual({
			kind: 'portal',
			portal: PORTALS[0]!
		});
		expect(pickInteractTarget({ ...base, hidden: HIDDEN_THINGS[0]! })).toEqual({
			kind: 'hidden',
			hidden: HIDDEN_THINGS[0]!
		});
		expect(pickInteractTarget(base)).toBeNull();
	});

	it('keeps the site, techbro, portal, hidden order and reports nothing in reach', () => {
		expect(
			pickInteractTarget({
				...empty,
				site: SITES[0]!,
				npc: NPC_SPOTS[0]!,
				portal: PORTALS[0]!,
				hidden: HIDDEN_THINGS[0]!
			})
		).toEqual({ kind: 'site', site: SITES[0]! });
		expect(
			pickInteractTarget({ ...empty, portal: PORTALS[0]!, hidden: HIDDEN_THINGS[0]! })
		).toEqual({ kind: 'portal', portal: PORTALS[0]! });
		expect(pickInteractTarget({ ...empty, hidden: HIDDEN_THINGS[0]! })).toEqual({
			kind: 'hidden',
			hidden: HIDDEN_THINGS[0]!
		});
		expect(pickInteractTarget(empty)).toBeNull();
	});
});
