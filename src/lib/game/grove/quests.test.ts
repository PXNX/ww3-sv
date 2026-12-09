import { describe, expect, it } from 'vitest';
import { CARDS, rarityIndex } from './cards.js';
import {
	NPCS,
	QUESTS,
	UPGRADE_GATES,
	acceptQuest,
	npcMark,
	noteHarvest,
	noteSale,
	noteTalk,
	parseQuestBook,
	questById,
	questOf,
	questProgress,
	turnInQuest,
	upgradeLock
} from './quests.js';
import { buyUpgrade, newSave, parseSave, visitTown, type HarvestRecord } from './state.js';

const find = (rarity: string, extra: Partial<HarvestRecord> = {}): HarvestRecord => ({
	card: CARDS.find((card) => card.rarity === rarity)!.id,
	mutation: null,
	grade: 'good',
	coins: 10,
	...extra
});
const VALLEY_DAY = { region: 'valley' as const, night: false };

describe('the quest list', () => {
	it('gives every techbro something to do, and every quest a real giver', () => {
		for (const npc of NPCS) expect(QUESTS.some((quest) => quest.giver === npc.id)).toBe(true);
		for (const quest of QUESTS) {
			expect(NPCS.some((npc) => npc.id === quest.giver)).toBe(true);
			for (const after of quest.after ?? []) expect(questById(after)).toBeDefined();
		}
	});

	it('gates gear behind quests that exist, a career level, or both', () => {
		for (const gate of UPGRADE_GATES) {
			expect(gate.quest !== undefined || gate.playerLevel !== undefined).toBe(true);
			if (gate.quest) expect(questById(gate.quest)).toBeDefined();
		}
	});
});

describe('taking and handing in a quest', () => {
	it('offers the first quest, counts the right harvests and pays on hand-in', () => {
		const save = newSave();
		expect(npcMark(save, 'altman')).toBe('offer');
		expect(questOf(save, 'altman')?.id).toBe('altman-first');
		expect(acceptQuest(save, 'altman-first')).toBe(true);
		expect(npcMark(save, 'altman')).toBeNull();
		for (let i = 0; i < 3; i++) noteHarvest(save, find('common'), VALLEY_DAY);
		expect(npcMark(save, 'altman')).toBe('ready');
		const coins = save.coins;
		expect(turnInQuest(save, 'altman-first')).toBe(true);
		expect(save.coins).toBe(coins + questById('altman-first').coins);
		// The next one in the chain is up
		expect(questOf(save, 'altman')?.id).toBe('altman-drawing');
		expect(turnInQuest(save, 'altman-first')).toBe(false);
	});

	it('does not count finds before the quest is taken', () => {
		const save = newSave();
		noteHarvest(save, find('common'), VALLEY_DAY);
		acceptQuest(save, 'altman-first');
		expect(questProgress(save, questById('altman-first'))).toBe(0);
	});

	it('holds back a quest until the ones before it are done', () => {
		const save = newSave();
		expect(acceptQuest(save, 'altman-scale')).toBe(false);
		expect(acceptQuest(save, 'altman-agi')).toBe(false);
	});

	it('applies the filters: rarity, mutation, grade, region and night', () => {
		const save = newSave();
		save.quests['altman-scale'] = { progress: 0, done: false };
		save.quests['alice-mutant'] = { progress: 0, done: false };
		save.quests['huang-night'] = { progress: 0, done: false };
		save.quests['huang-perfect'] = { progress: 0, done: false };
		save.quests['musk-rare'] = { progress: 0, done: false };
		noteHarvest(save, find('common'), VALLEY_DAY);
		expect(save.quests['altman-scale']!.progress).toBe(0);
		const rare = CARDS.find((card) => rarityIndex(card.rarity) >= rarityIndex('rare'))!;
		noteHarvest(save, { ...find('common'), card: rare.id }, VALLEY_DAY);
		expect(save.quests['altman-scale']!.progress).toBe(1);
		noteHarvest(save, find('common', { mutation: 'golden' }), VALLEY_DAY);
		expect(save.quests['alice-mutant']!.progress).toBe(1);
		expect(save.quests['huang-night']!.progress).toBe(0);
		noteHarvest(save, find('common', { grade: 'perfect' }), { region: 'valley', night: true });
		expect(save.quests['huang-night']!.progress).toBe(1);
		expect(save.quests['huang-perfect']!.progress).toBe(1);
		const epic = CARDS.find((card) => card.rarity === 'epic')!;
		noteHarvest(save, { ...find('common'), card: epic.id }, VALLEY_DAY);
		expect(save.quests['musk-rare']!.progress).toBe(0);
		noteHarvest(save, { ...find('common'), card: epic.id }, { region: 'groom', night: false });
		expect(save.quests['musk-rare']!.progress).toBe(1);
	});

	it('settles an errand by talking to the right techbro', () => {
		const save = newSave();
		acceptQuest(save, 'alice-errand');
		expect(noteTalk(save, 'huang')).toEqual([]);
		expect(noteTalk(save, 'musk')).toEqual(['alice-errand']);
		expect(npcMark(save, 'alice')).toBe('ready');
		expect(noteTalk(save, 'musk')).toEqual([]);
	});

	it('counts coins from sales, and towns and cards from the save itself', () => {
		const save = newSave();
		acceptQuest(save, 'amodei-safety');
		noteSale(save, 120);
		noteSale(save, 500);
		expect(questProgress(save, questById('amodei-safety'))).toBe(300);
		acceptQuest(save, 'zuck-tour');
		expect(questProgress(save, questById('zuck-tour'))).toBe(1);
		visitTown(save, 'dresden');
		visitTown(save, 'dresden');
		expect(questProgress(save, questById('zuck-tour'))).toBe(2);
	});
});

describe('gear behind quests', () => {
	it('keeps the scanner off the shelf until the quest is done', () => {
		const save = newSave();
		save.coins = 10_000;
		expect(upgradeLock(save, 'scanner')?.quest).toBe('altman-scale');
		expect(buyUpgrade(save, 'scanner')).toBe(false);
		save.quests['altman-scale'] = { progress: 2, done: true };
		expect(upgradeLock(save, 'scanner')).toBeNull();
		expect(buyUpgrade(save, 'scanner')).toBe(true);
	});

	it('sells the first levels of other gear freely and locks the higher ones', () => {
		const save = newSave();
		save.coins = 10_000;
		expect(buyUpgrade(save, 'light')).toBe(true);
		expect(buyUpgrade(save, 'light')).toBe(true);
		expect(buyUpgrade(save, 'light')).toBe(false);
		expect(upgradeLock(save, 'light')?.quest).toBe('huang-night');
	});

	it('opens a gated level with the career level instead of the quest', () => {
		const save = newSave();
		save.coins = 10_000;
		const gate = upgradeLock(save, 'scanner', 1)!;
		expect(gate.quest).toBe('altman-scale');
		expect(upgradeLock(save, 'scanner', gate.playerLevel!)).toBeNull();
		expect(buyUpgrade(save, 'scanner', gate.playerLevel!)).toBe(true);
		// Another gate waits for its own level, and opens with the career level too
		expect(buyUpgrade(save, 'light')).toBe(true);
		expect(buyUpgrade(save, 'light')).toBe(true);
		expect(upgradeLock(save, 'light', gate.playerLevel!)?.quest).toBe('huang-night');
		expect(upgradeLock(save, 'light', 10)).toBeNull();
	});
});

describe('the stored quest book', () => {
	it('survives a round trip and drops junk', () => {
		const save = newSave();
		acceptQuest(save, 'altman-first');
		save.quests['altman-first']!.progress = 2;
		visitTown(save, 'groom');
		const back = parseSave(JSON.parse(JSON.stringify(save)))!;
		expect(back.quests).toEqual(save.quests);
		expect(back.visited).toEqual(['valley', 'groom']);
		expect(parseQuestBook({ nope: { progress: 1 }, 'altman-first': { progress: 99 } })).toEqual({
			'altman-first': { progress: 3, done: false }
		});
	});

	it('opens the valley for an old save without towns', () => {
		const back = parseSave({ ...newSave(), visited: undefined, quests: 'x' })!;
		expect(back.visited).toEqual(['valley']);
		expect(back.quests).toEqual({});
	});
});
