import { describe, expect, it } from 'vitest';
import {
	HOME_SERVER_SLOTS,
	freeSlot,
	hardwareAt,
	hardwarePower,
	homeServerPower,
	installHardware,
	removeHardware
} from './homeServer.js';
import { newSave, type HarvestRecord } from './state.js';

const find = (card: string): HarvestRecord => ({
	card,
	mutation: null,
	grade: 'good',
	coins: 10
});

describe('the home server', () => {
	it('starts empty, with every slot free', () => {
		const save = newSave();
		expect(save.homeServer).toHaveLength(HOME_SERVER_SLOTS);
		expect(homeServerPower(save)).toBe(0);
		expect(freeSlot(save)).toBe(0);
	});

	it('installs a racked card into a slot and takes it out of the inventory', () => {
		const save = newSave();
		save.carry.push(find('h100-export'));
		// A legendary is worth 5
		expect(hardwarePower(find('h100-export'))).toBe(5);
		expect(installHardware(save, 0)).toBe(true);
		expect(save.carry).toHaveLength(0);
		expect(hardwareAt(save, 0)?.card).toBe('h100-export');
		expect(homeServerPower(save)).toBe(5);
		expect(freeSlot(save)).toBe(1);
	});

	it('sums the installed hardware and fills up slot by slot', () => {
		const save = newSave();
		for (let i = 0; i < HOME_SERVER_SLOTS; i++) {
			save.carry.push(find('voodoo'));
			expect(installHardware(save, 0)).toBe(true);
		}
		expect(freeSlot(save)).toBe(-1);
		// Four uncommon sticks
		expect(homeServerPower(save)).toBe(4 * 2);
		expect(installHardware(save, 0)).toBe(false);
	});

	it('pulls a card back out into the rack, and refuses when the rack is full', () => {
		const save = newSave();
		save.carry.push(find('x-infinity'));
		installHardware(save, 0);
		expect(removeHardware(save, 0)).toBe(true);
		expect(hardwareAt(save, 0)).toBeNull();
		expect(save.carry.map((record) => record.card)).toEqual(['x-infinity']);
		expect(removeHardware(save, 0)).toBe(false);

		installHardware(save, 0);
		save.upgrades.backpack = 0;
		while (save.carry.length < 5) save.carry.push(find('gtx-480'));
		expect(removeHardware(save, 0)).toBe(false);
		expect(hardwareAt(save, 0)?.card).toBe('x-infinity');
	});
});
