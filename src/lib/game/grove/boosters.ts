/*
 * The server farm's boosters: short-lived buffs crafted from the hardware in the rack. A recipe
 * asks for cards by kind and rarity, crafting eats them, and the buff runs for five minutes of
 * play time. The effect helpers here are what the world, the cutting minigame and the harvest
 * value actually read, so a booster is never only a label in the UI.
 */
import { cardById, rarityIndex, type CardKind, type Rarity } from './cards.js';
import type { GroveSave, HarvestRecord } from './state.js';

export type BoosterId = 'overclock' | 'magnetize' | 'steady-hands' | 'quick-grow';

export interface Booster {
	id: BoosterId;
	/** Chip colour in the HUD */
	color: string;
}

export const BOOSTERS: readonly Booster[] = [
	{ id: 'overclock', color: '#e5484d' },
	{ id: 'magnetize', color: '#7c5cd8' },
	{ id: 'steady-hands', color: '#4fa8d8' },
	{ id: 'quick-grow', color: '#5fbf5f' }
];

/** How long a crafted booster lasts */
export const BOOSTER_MS = 5 * 60_000;

/** Boosters running, by how many milliseconds each has left */
export type ActiveBoosters = Partial<Record<BoosterId, number>>;

/** One line of a recipe: cards of a kind and/or at least a rarity */
export interface BoosterCost {
	kind?: CardKind;
	rarity?: Rarity;
	count: number;
}

export interface BoosterRecipe {
	id: BoosterId;
	cost: readonly BoosterCost[];
}

/** What each booster takes; a card can only pay one line */
export const BOOSTER_RECIPES: readonly BoosterRecipe[] = [
	{
		id: 'overclock',
		cost: [
			{ kind: 'gpu', count: 2 },
			{ rarity: 'rare', count: 1 }
		]
	},
	{
		id: 'magnetize',
		cost: [
			{ kind: 'ram', count: 1 },
			{ kind: 'ssd', count: 1 }
		]
	},
	{
		id: 'steady-hands',
		cost: [
			{ kind: 'cpu', count: 1 },
			{ kind: 'board', count: 1 }
		]
	},
	{
		id: 'quick-grow',
		cost: [
			{ kind: 'psu', count: 1 },
			{ rarity: 'uncommon', count: 2 }
		]
	}
];

export function recipeById(id: BoosterId): BoosterRecipe {
	return BOOSTER_RECIPES.find((recipe) => recipe.id === id)!;
}

export function boosterById(id: BoosterId): Booster {
	return BOOSTERS.find((booster) => booster.id === id)!;
}

/** Whether a card pays a recipe line: its kind matches and it is at least the rarity asked */
export function pays(record: HarvestRecord, cost: BoosterCost): boolean {
	const card = cardById(record.card);
	if (cost.kind && card.kind !== cost.kind) return false;
	if (cost.rarity && rarityIndex(card.rarity) < rarityIndex(cost.rarity)) return false;
	return true;
}

/** Whether a booster is running */
export function active(boosters: ActiveBoosters, id: BoosterId): boolean {
	return (boosters[id] ?? 0) > 0;
}

/** XP and coins from a harvest: overclock doubles it */
export function harvestMultiplier(boosters: ActiveBoosters): number {
	return active(boosters, 'overclock') ? 2 : 1;
}

/** Extra rarity luck handed to rollCard: magnetize pulls the rare finds in */
export const MAGNETIZE_LUCK = 0.3;
export function luckBonus(boosters: ActiveBoosters): number {
	return active(boosters, 'magnetize') ? MAGNETIZE_LUCK : 0;
}

/** How much steadier the cut is: steady hands widens the zone and slows the marker */
export const STEADY_HANDS = 1.4;
export function steadyHands(boosters: ActiveBoosters): number {
	return active(boosters, 'steady-hands') ? STEADY_HANDS : 1;
}

/** How much faster cards regrow: quick-grow shortens the spawn interval */
export const QUICK_GROW = 0.6;
export function spawnMultiplier(boosters: ActiveBoosters): number {
	return active(boosters, 'quick-grow') ? QUICK_GROW : 1;
}

/**
 * Fills a recipe's lines from the cheapest cards up, in order, each card paying at most one
 * line. Returns the rack indices to spend, or null when a line cannot be filled.
 */
function allocate(carry: readonly HarvestRecord[], recipe: BoosterRecipe): number[] | null {
	const pool = carry
		.map((record, index) => ({ record, index }))
		.sort((a, b) => a.record.coins - b.record.coins || a.index - b.index);
	const used: number[] = [];
	for (const cost of recipe.cost) {
		let have = 0;
		for (const entry of pool) {
			if (have >= cost.count) break;
			if (used.includes(entry.index) || !pays(entry.record, cost)) continue;
			used.push(entry.index);
			have++;
		}
		if (have < cost.count) return null;
	}
	return used;
}

/**
 * The recipe lines with how many cards of the rack already pay them, in the same order crafting
 * spends them.
 */
export function recipeProgress(
	save: GroveSave,
	recipe: BoosterRecipe
): { cost: BoosterCost; have: number }[] {
	const pool = save.carry
		.map((record, index) => ({ record, index }))
		.sort((a, b) => a.record.coins - b.record.coins || a.index - b.index);
	const used: number[] = [];
	return recipe.cost.map((cost) => {
		let have = 0;
		for (const entry of pool) {
			if (have >= cost.count) break;
			if (used.includes(entry.index) || !pays(entry.record, cost)) continue;
			used.push(entry.index);
			have++;
		}
		return { cost, have };
	});
}

export function canCraft(save: GroveSave, id: BoosterId): boolean {
	return allocate(save.carry, recipeById(id)) !== null;
}

/**
 * Eats the cards of a recipe out of the rack and starts its booster. The cheapest cards that
 * fit are taken first, so a perfect cut is never spent on a buff. False when the rack is short.
 */
export function craftBooster(save: GroveSave, id: BoosterId): boolean {
	const eaten = allocate(save.carry, recipeById(id));
	if (!eaten) return false;
	// Highest index first, so the remaining indices stay valid while splicing
	for (const index of [...eaten].sort((a, b) => b - a)) save.carry.splice(index, 1);
	save.boosters[id] = Math.max(save.boosters[id] ?? 0, BOOSTER_MS);
	return true;
}

/**
 * Counts every running booster down by a frame of play time; true when one ran out, so the
 * caller knows to persist the save.
 */
export function tickBoosters(boosters: ActiveBoosters, dtMs: number): boolean {
	let expired = false;
	for (const booster of BOOSTERS) {
		const left = boosters[booster.id];
		if (left === undefined) continue;
		const next = Math.max(0, left - Math.max(0, dtMs));
		if (next <= 0) {
			delete boosters[booster.id];
			expired = true;
		} else boosters[booster.id] = next;
	}
	return expired;
}

/** Reads stored boosters, dropping unknown ids and clamping the time to a fresh booster */
export function parseBoosters(value: unknown): ActiveBoosters {
	const boosters: ActiveBoosters = {};
	if (!value || typeof value !== 'object') return boosters;
	for (const booster of BOOSTERS) {
		const left = (value as Record<string, unknown>)[booster.id];
		if (!Number.isFinite(left)) continue;
		const ms = Math.min(BOOSTER_MS, Math.max(0, Math.floor(left as number)));
		if (ms > 0) boosters[booster.id] = ms;
	}
	return boosters;
}
