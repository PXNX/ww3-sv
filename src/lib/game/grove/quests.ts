/*
 * The grove's people and errands: a techbro waits in every town and hands out quests (harvest
 * this, sell that, go and talk to someone), and some of the shop's gear only goes on sale once
 * the right quest is done. Everything here is plain data and pure functions over the save; the
 * store feeds it what happens in the world.
 */
import { cardById, rarityIndex, type Rarity, type RegionId } from './cards.js';
import type { HiddenId } from './hidden.js';
import type { GroveSave, Grade, HarvestRecord, UpgradeKind } from './state.js';

/** The techbros of the grove; each lives in one town */
export type NpcId = 'altman' | 'huang' | 'alice' | 'musk' | 'amodei' | 'zuckerberg';

export interface Npc {
	id: NpcId;
	region: RegionId;
	/** Portrait file in static/assets/cameos/ */
	portrait: string;
}

export const NPCS: readonly Npc[] = [
	{ id: 'altman', region: 'valley', portrait: 'altman.svg' },
	{ id: 'huang', region: 'strait', portrait: 'huang.svg' },
	{ id: 'alice', region: 'market', portrait: 'alice-huang.svg' },
	{ id: 'amodei', region: 'dresden', portrait: 'amodei.svg' },
	{ id: 'zuckerberg', region: 'orinoco', portrait: 'zuckerberg.svg' },
	{ id: 'musk', region: 'groom', portrait: 'musk.svg' }
];

export function npcById(id: NpcId): Npc {
	return NPCS.find((npc) => npc.id === id)!;
}

/** What a quest asks for */
export type QuestGoal =
	/** Harvest cards; the filters narrow which finds count */
	| {
			kind: 'harvest';
			count: number;
			minRarity?: Rarity;
			mutated?: boolean;
			grade?: Grade;
			region?: RegionId;
			night?: boolean;
	  }
	/** Earn this many coins selling finds */
	| { kind: 'sell'; coins: number }
	/** Have a word with another techbro */
	| { kind: 'talk'; npc: NpcId }
	/** Have this many towns opened on the portal network */
	| { kind: 'visit'; towns: number }
	/** Have this many different cards in the index */
	| { kind: 'index'; cards: number }
	/** Pick up one of the lost things hidden in the world, pointed at by a riddle */
	| { kind: 'find'; item: HiddenId };

export type QuestId =
	| 'altman-first'
	| 'altman-scale'
	| 'huang-night'
	| 'huang-perfect'
	| 'alice-errand'
	| 'alice-mutant'
	| 'amodei-safety'
	| 'zuck-tour'
	| 'musk-rare'
	| 'altman-agi'
	| 'altman-drawing'
	| 'huang-card'
	| 'alice-letter'
	| 'musk-poem';

export interface Quest {
	id: QuestId;
	giver: NpcId;
	goal: QuestGoal;
	coins: number;
	/** Quests that have to be turned in before this one is offered */
	after?: readonly QuestId[];
}

/** In the order a giver offers them */
export const QUESTS: readonly Quest[] = [
	{ id: 'altman-first', giver: 'altman', goal: { kind: 'harvest', count: 3 }, coins: 60 },
	{
		id: 'altman-drawing',
		giver: 'altman',
		goal: { kind: 'find', item: 'drawing' },
		coins: 120,
		after: ['altman-first']
	},
	{
		id: 'altman-scale',
		giver: 'altman',
		goal: { kind: 'harvest', count: 2, minRarity: 'rare' },
		coins: 150,
		after: ['altman-first']
	},
	{
		id: 'huang-night',
		giver: 'huang',
		goal: { kind: 'harvest', count: 2, night: true },
		coins: 120
	},
	{
		id: 'huang-card',
		giver: 'huang',
		goal: { kind: 'find', item: 'card' },
		coins: 180,
		after: ['huang-night']
	},
	{
		id: 'huang-perfect',
		giver: 'huang',
		goal: { kind: 'harvest', count: 3, grade: 'perfect' },
		coins: 250,
		after: ['huang-night']
	},
	{ id: 'alice-errand', giver: 'alice', goal: { kind: 'talk', npc: 'musk' }, coins: 90 },
	{
		id: 'alice-letter',
		giver: 'alice',
		goal: { kind: 'find', item: 'letter' },
		coins: 220,
		after: ['alice-errand']
	},
	{
		id: 'alice-mutant',
		giver: 'alice',
		goal: { kind: 'harvest', count: 1, mutated: true },
		coins: 200,
		after: ['alice-errand']
	},
	{ id: 'amodei-safety', giver: 'amodei', goal: { kind: 'sell', coins: 300 }, coins: 150 },
	{ id: 'zuck-tour', giver: 'zuckerberg', goal: { kind: 'visit', towns: 6 }, coins: 300 },
	{
		id: 'musk-rare',
		giver: 'musk',
		goal: { kind: 'harvest', count: 2, minRarity: 'epic', region: 'groom' },
		coins: 400
	},
	{
		id: 'musk-poem',
		giver: 'musk',
		goal: { kind: 'find', item: 'poem' },
		coins: 260,
		after: ['musk-rare']
	},
	{
		id: 'altman-agi',
		giver: 'altman',
		goal: { kind: 'index', cards: 15 },
		coins: 600,
		after: ['altman-scale', 'huang-perfect', 'musk-rare']
	}
];

export function questById(id: QuestId): Quest {
	return QUESTS.find((quest) => quest.id === id)!;
}

/**
 * Gear the shop only sells after a quest: from `level` on, buying the next level needs the
 * quest turned in. Levels bought before the rule stay.
 */
export interface UpgradeGate {
	kind: UpgradeKind;
	/** Gear level from which the gate applies */
	level: number;
	/** Opens by turning in this quest ... */
	quest?: QuestId;
	/** ... or by reaching this career level, whichever comes first */
	playerLevel?: number;
}

export const UPGRADE_GATES: readonly UpgradeGate[] = [
	{ kind: 'scanner', level: 0, quest: 'altman-scale', playerLevel: 6 },
	{ kind: 'screwdriver', level: 2, quest: 'amodei-safety', playerLevel: 8 },
	{ kind: 'backpack', level: 2, quest: 'alice-mutant', playerLevel: 8 },
	{ kind: 'light', level: 2, quest: 'huang-night', playerLevel: 10 },
	{ kind: 'lens', level: 3, quest: 'huang-perfect', playerLevel: 12 },
	{ kind: 'light', level: 4, playerLevel: 16 },
	{ kind: 'scanner', level: 3, playerLevel: 18 }
];

/**
 * The gate standing between the player and the next level of a piece of gear, or null. A gate
 * opens with its quest or with the career level, whichever the player reaches first.
 */
export function upgradeLock(
	save: GroveSave,
	kind: UpgradeKind,
	playerLevel = 1
): UpgradeGate | null {
	const level = save.upgrades[kind];
	for (const gate of UPGRADE_GATES) {
		if (gate.kind !== kind || level < gate.level) continue;
		if (gate.quest && isDone(save, gate.quest)) continue;
		if (gate.playerLevel !== undefined && playerLevel >= gate.playerLevel) continue;
		return gate;
	}
	return null;
}

// ---------------------------------------------------------------------------------------------
// Progress

/** Where a quest stands in the save: accepted with its progress, or turned in */
export interface QuestEntry {
	progress: number;
	done: boolean;
}

export type QuestBook = Partial<Record<QuestId, QuestEntry>>;

export function isDone(save: GroveSave, id: QuestId): boolean {
	return save.quests[id]?.done === true;
}

export function isActive(save: GroveSave, id: QuestId): boolean {
	const entry = save.quests[id];
	return entry !== undefined && !entry.done;
}

/** How far a quest has to go */
export function questTarget(quest: Quest): number {
	const goal = quest.goal;
	switch (goal.kind) {
		case 'harvest':
			return goal.count;
		case 'sell':
			return goal.coins;
		case 'talk':
			return 1;
		case 'visit':
			return goal.towns;
		case 'index':
			return goal.cards;
		case 'find':
			return 1;
	}
}

/** How far the player is: counted progress, or what the save already shows for towns and cards */
export function questProgress(save: GroveSave, quest: Quest): number {
	const goal = quest.goal;
	if (goal.kind === 'visit') return Math.min(goal.towns, save.visited.length);
	if (goal.kind === 'index') return Math.min(goal.cards, Object.keys(save.collection).length);
	if (goal.kind === 'find') return save.finds.includes(goal.item) ? 1 : 0;
	return Math.min(questTarget(quest), save.quests[quest.id]?.progress ?? 0);
}

/** An accepted quest whose goal is met, waiting to be turned in */
export function isReady(save: GroveSave, quest: Quest): boolean {
	return isActive(save, quest.id) && questProgress(save, quest) >= questTarget(quest);
}

/** The quest a techbro has for the player now: one to turn in, one running, or a new offer */
export function questOf(save: GroveSave, npc: NpcId): Quest | null {
	for (const quest of QUESTS) {
		if (quest.giver !== npc || isDone(save, quest.id)) continue;
		if (isActive(save, quest.id)) return quest;
		if ((quest.after ?? []).every((id) => isDone(save, id))) return quest;
		return null;
	}
	return null;
}

/** What hangs over a techbro's head: a quest to give, one to turn in, or nothing */
export function npcMark(save: GroveSave, npc: NpcId): 'offer' | 'ready' | null {
	const quest = questOf(save, npc);
	if (!quest) return null;
	if (!isActive(save, quest.id)) return 'offer';
	return isReady(save, quest) ? 'ready' : null;
}

export function acceptQuest(save: GroveSave, id: QuestId): boolean {
	if (save.quests[id]) return false;
	const quest = questById(id);
	if (!(quest.after ?? []).every((after) => isDone(save, after))) return false;
	save.quests[id] = { progress: 0, done: false };
	return true;
}

/** Turns in a finished quest for its coins; false when it is not ready */
export function turnInQuest(save: GroveSave, id: QuestId): boolean {
	const quest = questById(id);
	if (!isReady(save, quest)) return false;
	save.quests[id] = { progress: questTarget(quest), done: true };
	save.coins += quest.coins;
	return true;
}

function bump(save: GroveSave, quest: Quest, amount: number) {
	const entry = save.quests[quest.id];
	if (!entry || entry.done) return;
	entry.progress = Math.min(questTarget(quest), entry.progress + amount);
}

/** Counts a finished harvest towards every running quest it fits */
export function noteHarvest(
	save: GroveSave,
	record: HarvestRecord,
	where: { region: RegionId; night: boolean }
): void {
	const card = cardById(record.card);
	for (const quest of QUESTS) {
		const goal = quest.goal;
		if (goal.kind !== 'harvest' || !isActive(save, quest.id)) continue;
		if (goal.minRarity && rarityIndex(card.rarity) < rarityIndex(goal.minRarity)) continue;
		if (goal.mutated && !record.mutation) continue;
		if (goal.grade && record.grade !== goal.grade) continue;
		if (goal.region && where.region !== goal.region) continue;
		if (goal.night && !where.night) continue;
		bump(save, quest, 1);
	}
}

/** Counts a lost thing picked up towards the riddles that asked for it */
export function noteFind(save: GroveSave, item: HiddenId): void {
	for (const quest of QUESTS) {
		if (quest.goal.kind !== 'find' || quest.goal.item !== item) continue;
		bump(save, quest, 1);
	}
}

/** Counts coins from a sale towards the running selling quests */
export function noteSale(save: GroveSave, coins: number): void {
	if (coins <= 0) return;
	for (const quest of QUESTS) {
		if (quest.goal.kind === 'sell') bump(save, quest, coins);
	}
}

/** A word with a techbro: settles every running quest that asked for it */
export function noteTalk(save: GroveSave, npc: NpcId): QuestId[] {
	const settled: QuestId[] = [];
	for (const quest of QUESTS) {
		if (quest.goal.kind !== 'talk' || quest.goal.npc !== npc || !isActive(save, quest.id)) continue;
		if ((save.quests[quest.id]?.progress ?? 0) >= 1) continue;
		bump(save, quest, 1);
		settled.push(quest.id);
	}
	return settled;
}

/** Reads the quest book of a stored save, dropping unknown quests and broken entries */
export function parseQuestBook(value: unknown): QuestBook {
	const book: QuestBook = {};
	if (!value || typeof value !== 'object' || Array.isArray(value)) return book;
	for (const quest of QUESTS) {
		const entry = (value as Record<string, unknown>)[quest.id];
		if (!entry || typeof entry !== 'object') continue;
		const raw = entry as Partial<QuestEntry>;
		const progress = Number.isFinite(raw.progress)
			? Math.min(questTarget(quest), Math.max(0, Math.floor(raw.progress as number)))
			: 0;
		book[quest.id] = { progress, done: raw.done === true };
	}
	return book;
}
