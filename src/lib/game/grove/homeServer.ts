/*
 * The home server rack in the server farm: four slots of hardware the player installs out of
 * the rack. Installed cards leave the inventory, stay in the save, and can be pulled out again.
 *
 * `homeServerPower(save)` is the hook other modes read: the sum of the installed cards' rarity
 * power (common 1, uncommon 2, rare 3, epic 4, legendary 5, mythic 6).
 */
import { cardById, rarityIndex } from './cards.js';
import { carryCap, type GroveSave, type HarvestRecord } from './state.js';

/** Slots on the home server rack */
export const HOME_SERVER_SLOTS = 4;

/** What one installed card adds: its rarity, from 1 for a common to 6 for a mythic */
export function hardwarePower(record: HarvestRecord): number {
	return rarityIndex(cardById(record.card).rarity) + 1;
}

/**
 * The home server's power: the sum of the installed hardware's rarity power. Another mode can
 * read this straight off a GroveSave to decide what the server is worth.
 */
export function homeServerPower(save: GroveSave): number {
	return save.homeServer.reduce((sum, record) => sum + (record ? hardwarePower(record) : 0), 0);
}

/** The card in a slot, or null */
export function hardwareAt(save: GroveSave, slot: number): HarvestRecord | null {
	return save.homeServer[slot] ?? null;
}

/** The first free slot, or -1 when all are full */
export function freeSlot(save: GroveSave): number {
	return save.homeServer.findIndex((record) => !record);
}

/**
 * Moves a carried card into a slot (the first free one by default). False when the slot is
 * taken or the rack has no such card.
 */
export function installHardware(
	save: GroveSave,
	carryIndex: number,
	slot = freeSlot(save)
): boolean {
	const record = save.carry[carryIndex];
	if (!record || slot < 0 || slot >= HOME_SERVER_SLOTS || save.homeServer[slot]) return false;
	save.homeServer[slot] = record;
	save.carry.splice(carryIndex, 1);
	return true;
}

/**
 * Pulls a card back out of a slot into the rack. False when the slot is empty or the rack has
 * no room for it (sell or install something else first).
 */
export function removeHardware(save: GroveSave, slot: number): boolean {
	const record = save.homeServer[slot];
	if (!record || save.carry.length >= carryCap(save.upgrades)) return false;
	save.homeServer[slot] = null;
	save.carry.push(record);
	return true;
}
