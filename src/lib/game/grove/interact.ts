import type { HiddenThing } from './hidden.js';
import type { NpcSpot, Portal, Site } from './world.js';

export interface GroveInteractInput {
	near: boolean;
	backpackFull: boolean;
	site: Site | null;
	npc: NpcSpot | null;
	portal: Portal | null;
	hidden: HiddenThing | null;
}

export type GroveInteractTarget =
	| { kind: 'harvest' }
	| { kind: 'site'; site: Site }
	| { kind: 'npc'; npc: NpcSpot }
	| { kind: 'portal'; portal: Portal }
	| { kind: 'hidden'; hidden: HiddenThing };

/**
 * Picks what the Interact button acts on. A card in reach wins over a nearby shop, techbro or
 * portal while the backpack has room; once the card is taken (or the backpack is full) the other
 * targets in reach are offered in their usual order.
 */
export function pickInteractTarget(input: GroveInteractInput): GroveInteractTarget | null {
	if (input.near && !input.backpackFull) return { kind: 'harvest' };
	if (input.site) return { kind: 'site', site: input.site };
	if (input.npc) return { kind: 'npc', npc: input.npc };
	if (input.portal) return { kind: 'portal', portal: input.portal };
	if (input.hidden) return { kind: 'hidden', hidden: input.hidden };
	return null;
}
