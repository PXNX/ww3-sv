/*
 * Silicon Grove rules as plain data and pure functions: a trip into a region deals a field of
 * plots, harvesting one is a cutting minigame (the marker sweeps a bar, each cut has to land in
 * the bright zone, a rarer card needs more cuts and a faster marker), and the collection, coins
 * and upgrades live in a small save.
 */
import type { Random } from '../random.js';
import {
	CARDS,
	RARITY_SPECS,
	REGIONS,
	VRAM_MAX_MULTIPLIER,
	cardById,
	cardsOf,
	mutationById,
	type CardId,
	type MutationId,
	type RegionId
} from './cards.js';
import { isHiddenId, type HiddenId } from './hidden.js';
import { parseQuestBook, upgradeLock, type QuestBook } from './quests.js';
import { parseBoosters, type ActiveBoosters } from './boosters.js';
import { HOME_SERVER_SLOTS } from './homeServer.js';

/** Highest level of any upgrade */
export const UPGRADE_MAX = 5;
/** What each level of the gear does */
export const LENS_SLOW = 0.08;
export const SCREWDRIVER_WIDE = 0.12;
/** Rarity luck per screwdriver level: rarer cards get this much more weight */
export const SCREWDRIVER_LUCK = 0.06;
/** Cards carried before having to sell, and one more per backpack level */
export const CARRY_BASE = 5;
export const BACKPACK_SLOTS = 3;
/** How far each lamp reaches into the night, by light level */
export const LIGHT_RADII = [120, 190, 270, 360, 460, 580] as const;

export interface Upgrades {
	/** Slows the marker */
	lens: number;
	/** Widens the sweet spot and tilts finds to rarer cards */
	screwdriver: number;
	/** Room for more carried cards: the rack in the UI, kept as backpack in the save */
	backpack: number;
	/** Cards growing at once, and how fast they come back */
	scanner: number;
	/** How far the lamp reaches in the dark */
	light: number;
}

export const ZERO_UPGRADES: Upgrades = {
	lens: 0,
	screwdriver: 0,
	backpack: 0,
	scanner: 0,
	light: 0
};

export type UpgradeKind = keyof Upgrades;

/** How many finds can be carried before selling */
export function carryCap(upgrades: Upgrades): number {
	return CARRY_BASE + upgrades.backpack * BACKPACK_SLOTS;
}

/** How far the lamp reaches: at night and in caves the world outside it fades away */
export function lightRadius(upgrades: Upgrades): number {
	return LIGHT_RADII[Math.min(LIGHT_RADII.length - 1, Math.max(0, upgrades.light))]!;
}

/** What the next level of an upgrade costs, or null at the top */
export function upgradeCost(kind: UpgradeKind, level: number): number | null {
	if (level >= UPGRADE_MAX) return null;
	const base = kind === 'backpack' ? 100 : kind === 'scanner' ? 120 : kind === 'light' ? 60 : 80;
	return base * 2 ** level;
}

export type Grade = 'rough' | 'good' | 'perfect';

export const GRADES: readonly Grade[] = ['rough', 'good', 'perfect'];

export function gradeIndex(grade: Grade): number {
	return GRADES.indexOf(grade);
}

export interface HarvestRecord {
	card: CardId;
	mutation: MutationId | null;
	grade: Grade;
	coins: number;
	/** The card's VRAM when it was cut, for the value it was worth */
	vramGb?: number;
}

export interface Find {
	card: CardId;
	mutation: MutationId | null;
	/** The VRAM it has grown by harvest time */
	vramGb?: number;
}

// ---------------------------------------------------------------------------------------------
// The cutting minigame

export interface Harvest {
	card: CardId;
	mutation: MutationId | null;
	/** Cuts already taken */
	round: number;
	/** Clean cuts this card needs */
	cuts: number;
	/** Marker position, 0 to 1 across the bar */
	needle: number;
	dir: 1 | -1;
	/** Bar shares per second */
	speed: number;
	/** The bright zone on this round */
	zone: { start: number; end: number };
	/** How centred each taken cut was, 0 to 1 */
	accuracy: number[];
	/** The card's VRAM when it was cut: more memory means a more valuable find */
	vramGb: number;
}

/** The bright zone of a round: random on the bar, always fully visible */
function rollZone(width: number, random: Random): { start: number; end: number } {
	const margin = 0.06;
	const start = margin + random() * Math.max(0, 1 - width - margin * 2);
	return { start, end: start + width };
}

export function beginHarvest(
	spawn: Find,
	random: Random,
	upgrades: Upgrades,
	buffed = false,
	steady = 1
): Harvest {
	const spec = RARITY_SPECS[cardById(spawn.card).rarity];
	// The jacket's touch steadies the hand: a wider zone and a slower marker; a steady-hands
	// booster does the same, a little less
	const ease = (buffed ? 1.5 : 1) * steady;
	const width = Math.min(0.7, spec.zone * (1 + upgrades.screwdriver * SCREWDRIVER_WIDE) * ease);
	return {
		card: spawn.card,
		mutation: spawn.mutation,
		round: 0,
		cuts: spec.cuts,
		needle: random() < 0.5 ? 0 : 1,
		dir: 1,
		speed: (spec.speed * (1 - upgrades.lens * LENS_SLOW) * (buffed ? 0.8 : 1)) / steady,
		zone: rollZone(width, random),
		accuracy: [],
		vramGb: Math.max(spec.vram, spawn.vramGb ?? spec.vram)
	};
}

/** Moves the marker one frame, bouncing off the ends of the bar */
export function stepHarvest(harvest: Harvest, dtMs: number): Harvest {
	if (dtMs <= 0) return harvest;
	let needle = harvest.needle + harvest.dir * harvest.speed * (Math.min(dtMs, 50) / 1000);
	let dir = harvest.dir;
	while (needle > 1 || needle < 0) {
		if (needle > 1) {
			needle = 2 - needle;
			dir = -1;
		} else {
			needle = -needle;
			dir = 1;
		}
	}
	return { ...harvest, needle, dir };
}

/** How centred a cut is: 1 in the middle of the zone, 0 at its edge or outside */
export function cutAccuracy(harvest: Harvest): number {
	const centre = (harvest.zone.start + harvest.zone.end) / 2;
	const half = (harvest.zone.end - harvest.zone.start) / 2;
	if (half <= 0) return 0;
	return Math.max(0, Math.min(1, 1 - Math.abs(harvest.needle - centre) / half));
}

/** Takes one cut; after the last one round is cuts and the card is done */
export function cut(harvest: Harvest, random: Random, _upgrades: Upgrades): Harvest {
	const accuracy = [...harvest.accuracy, cutAccuracy(harvest)];
	const round = harvest.round + 1;
	if (round >= harvest.cuts) return { ...harvest, round, accuracy };
	// The next cut is harder: the zone moves and narrows, the marker speeds up
	const width = (harvest.zone.end - harvest.zone.start) * 0.85;
	return {
		...harvest,
		round,
		accuracy,
		zone: rollZone(width, random),
		speed: harvest.speed * 1.08,
		dir: harvest.needle > 0.5 ? -1 : 1
	};
}

export function harvestDone(harvest: Harvest): boolean {
	return harvest.round >= harvest.cuts;
}

/** How clean the whole cut was */
export function gradeOf(harvest: Harvest): Grade {
	const average =
		harvest.accuracy.reduce((sum, value) => sum + value, 0) / Math.max(1, harvest.accuracy.length);
	if (average >= 0.8) return 'perfect';
	if (average >= 0.45) return 'good';
	return 'rough';
}

/** Price multiplier of a grade: a bruised card is worth much less */
export const GRADE_MULTIPLIER: Record<Grade, number> = { rough: 0.55, good: 1.2, perfect: 2.2 };

/** What the finished harvest pays: the card's value, its mutation and the cut */
export function harvestCoins(harvest: Harvest): number {
	const card = cardById(harvest.card);
	const spec = RARITY_SPECS[card.rarity];
	const mutation = harvest.mutation ? mutationById(harvest.mutation).multiplier : 1;
	const grade = GRADE_MULTIPLIER[gradeOf(harvest)];
	// A card left growing has more VRAM, and pays for it
	const memory = Math.max(1, harvest.vramGb / spec.vram);
	return Math.max(1, Math.round(spec.value * mutation * grade * memory));
}

export function harvestRecord(harvest: Harvest): HarvestRecord {
	return {
		card: harvest.card,
		mutation: harvest.mutation,
		grade: gradeOf(harvest),
		coins: harvestCoins(harvest),
		vramGb: harvest.vramGb
	};
}

// ---------------------------------------------------------------------------------------------
// The save

export interface CollectionEntry {
	count: number;
	best: Grade;
}

export interface GroveSave {
	v: 1;
	coins: number;
	collection: Record<CardId, CollectionEntry>;
	/** Mutations ever found, for the index */
	mutations: MutationId[];
	upgrades: Upgrades;
	/** Finds carried but not sold yet */
	carry: HarvestRecord[];
	harvested: number;
	/** Coins from the biggest single sale */
	bestSale: number;
	/** The most VRAM ever collected on one card, in GB */
	bestVram: number;
	/** Finds in a row cut good or better; a rough one starts it over */
	streak: number;
	bestStreak: number;
	/** Regions whose index was completed and paid, once each */
	rewardedRegions: RegionId[];
	/** Towns walked into at least once: each one opens its portal */
	visited: RegionId[];
	/** Quests accepted and turned in */
	quests: QuestBook;
	/** Lost things picked up while solving the techbros' riddles */
	finds: HiddenId[];
	/** Milliseconds of play, the clock the boosters run on */
	playMs: number;
	/** Boosters running, by how many milliseconds each has left */
	boosters: ActiveBoosters;
	/** The home server rack: installed hardware, one entry per slot */
	homeServer: (HarvestRecord | null)[];
}

/** Each find in the streak pays this much more, up to the cap */
export const STREAK_BONUS = 0.1;
export const STREAK_MAX = 5;

/** What a streak multiplies a find's coins by */
export function streakMultiplier(streak: number): number {
	return 1 + Math.min(STREAK_MAX, Math.max(0, streak)) * STREAK_BONUS;
}

/** Grows the streak on a good cut and breaks it on a rough one; returns the new streak */
export function noteStreak(save: GroveSave, grade: Grade): number {
	save.streak = grade === 'rough' ? 0 : save.streak + 1;
	save.bestStreak = Math.max(save.bestStreak, save.streak);
	return save.streak;
}

export function newSave(): GroveSave {
	return {
		v: 1,
		coins: 0,
		collection: {},
		mutations: [],
		upgrades: { ...ZERO_UPGRADES },
		carry: [],
		harvested: 0,
		bestSale: 0,
		bestVram: 0,
		streak: 0,
		bestStreak: 0,
		rewardedRegions: [],
		visited: ['valley'],
		quests: {},
		finds: [],
		playMs: 0,
		boosters: {},
		homeServer: Array.from({ length: HOME_SERVER_SLOTS }, () => null)
	};
}

/** Notes a town walked into; true the first time, when its portal opens */
export function visitTown(save: GroveSave, region: RegionId): boolean {
	if (save.visited.includes(region)) return false;
	save.visited.push(region);
	return true;
}

/** Distinct cards in the collection, the measure that unlocks regions */
export function distinctCards(save: GroveSave): number {
	return Object.keys(save.collection).length;
}

/** Share of a region's card value paid once its index is complete */
export const REGION_REWARD_SHARE = 0.8;

/** What completing a region's index pays: a one-time share of its cards' value */
export function regionReward(region: RegionId): number {
	const value = cardsOf(region).reduce((sum, card) => sum + RARITY_SPECS[card.rarity].value, 0);
	return Math.round(value * REGION_REWARD_SHARE);
}

/** Every card of the region is in the collection */
export function regionComplete(save: GroveSave, region: RegionId): boolean {
	return cardsOf(region).every((card) => card.id in save.collection);
}

/**
 * Pays a region's completion reward, once, when the card finishes its region's index. Returns
 * the coins, or 0 when the region is not complete or was already paid.
 */
export function claimRegionReward(save: GroveSave, card: CardId): number {
	const region = cardById(card).region;
	if (save.rewardedRegions.includes(region) || !regionComplete(save, region)) return 0;
	save.rewardedRegions.push(region);
	const reward = regionReward(region);
	save.coins += reward;
	return reward;
}

/**
 * Banks a finished harvest into the save: the coins, the collection entry with its best grade,
 * and the mutation index. Returns whether the card is new.
 */
/**
 * Records a finished harvest in the collection and the mutation index (the coins come when it is
 * sold). Returns whether the card is new.
 */
export function recordFind(save: GroveSave, record: HarvestRecord): boolean {
	const isNew = !(record.card in save.collection);
	const entry = save.collection[record.card];
	save.collection[record.card] = {
		count: (entry?.count ?? 0) + 1,
		best: entry && gradeIndex(entry.best) > gradeIndex(record.grade) ? entry.best : record.grade
	};
	if (record.mutation && !save.mutations.includes(record.mutation)) {
		save.mutations.push(record.mutation);
	}
	noteStreak(save, record.grade);
	save.harvested += 1;
	save.bestVram = Math.max(save.bestVram, record.vramGb ?? 0);
	return isNew;
}

/** Puts a find in the backpack; false when it is full */
export function carryFind(save: GroveSave, record: HarvestRecord): boolean {
	if (save.carry.length >= carryCap(save.upgrades)) return false;
	save.carry.push(record);
	return true;
}

/**
 * Sells one carried find at a multiplier of its value (the datacenter pays more for good cards).
 * Returns the sold record with what it paid, or null when there is nothing at that slot.
 */
export function sellFind(save: GroveSave, index: number, multiplier = 1): HarvestRecord | null {
	const record = save.carry[index];
	if (!record) return null;
	const paid = Math.max(1, Math.round(record.coins * multiplier));
	save.carry.splice(index, 1);
	save.coins += paid;
	save.bestSale = Math.max(save.bestSale, paid);
	return { ...record, coins: paid };
}

/** Sells every carried card the buyer takes; returns what it all paid */
export function sellAll(
	save: GroveSave,
	multiplier = 1,
	takes: (record: HarvestRecord) => boolean = () => true
): number {
	let paid = 0;
	for (let index = save.carry.length - 1; index >= 0; index--) {
		const record = save.carry[index]!;
		if (!takes(record)) continue;
		const sold = sellFind(save, index, multiplier)!;
		paid += sold.coins;
	}
	return paid;
}

/**
 * Buys the next level of an upgrade; false when it is already at the top, too dear, or waiting
 * on a quest
 */
export function buyUpgrade(save: GroveSave, kind: UpgradeKind, playerLevel = 1): boolean {
	const level = save.upgrades[kind];
	const cost = upgradeCost(kind, level);
	if (cost === null || save.coins < cost || upgradeLock(save, kind, playerLevel) !== null)
		return false;
	save.coins -= cost;
	save.upgrades[kind] = level + 1;
	return true;
}

const isGrade = (value: unknown): value is Grade =>
	typeof value === 'string' && GRADES.includes(value as Grade);

/** Reads one stored find, keeping only a known card and well-formed numbers */
function parseHarvestRecord(value: unknown): HarvestRecord | null {
	if (!value || typeof value !== 'object') return null;
	const item = value as Partial<HarvestRecord>;
	if (typeof item.card !== 'string' || !CARDS.some((card) => card.id === item.card)) return null;
	const card = cardById(item.card);
	const mutation =
		typeof item.mutation === 'string' && mutationById(item.mutation as MutationId)
			? (item.mutation as MutationId)
			: null;
	const base = RARITY_SPECS[card.rarity].vram;
	const vramGb = Number.isFinite(item.vramGb)
		? Math.min(base * VRAM_MAX_MULTIPLIER, Math.max(base, Math.floor(item.vramGb as number)))
		: base;
	return {
		card: item.card,
		mutation,
		grade: isGrade(item.grade) ? item.grade : 'rough',
		coins: Number.isFinite(item.coins) ? Math.max(1, Math.floor(item.coins as number)) : 1,
		vramGb
	};
}

/** Reads a stored save, keeping only what is well-formed and the current version */
export function parseSave(value: unknown): GroveSave | null {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Partial<GroveSave>;
	if (raw.v !== 1) return null;
	const save = newSave();
	save.coins = Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins as number)) : 0;
	save.harvested = Number.isFinite(raw.harvested)
		? Math.max(0, Math.floor(raw.harvested as number))
		: 0;
	save.bestSale = Number.isFinite(raw.bestSale)
		? Math.max(0, Math.floor(raw.bestSale as number))
		: 0;
	save.bestVram = Number.isFinite(raw.bestVram)
		? Math.max(0, Math.floor(raw.bestVram as number))
		: 0;
	save.streak = Number.isFinite(raw.streak) ? Math.max(0, Math.floor(raw.streak as number)) : 0;
	save.bestStreak = Number.isFinite(raw.bestStreak)
		? Math.max(0, Math.floor(raw.bestStreak as number))
		: 0;
	if (Array.isArray(raw.rewardedRegions)) {
		const regions = new Set(REGIONS.map((region) => region.id));
		for (const id of raw.rewardedRegions) {
			if (regions.has(id) && !save.rewardedRegions.includes(id)) save.rewardedRegions.push(id);
		}
	}
	if (raw.upgrades && typeof raw.upgrades === 'object') {
		for (const kind of ['lens', 'screwdriver', 'backpack', 'scanner', 'light'] as const) {
			const level = (raw.upgrades as Partial<Upgrades>)[kind];
			save.upgrades[kind] = Number.isFinite(level)
				? Math.min(UPGRADE_MAX, Math.max(0, Math.floor(level as number)))
				: 0;
		}
	}
	if (raw.collection && typeof raw.collection === 'object') {
		for (const [id, entry] of Object.entries(raw.collection)) {
			if (!cardById(id) || !entry || typeof entry !== 'object') continue;
			const e = entry as Partial<CollectionEntry>;
			const best = isGrade(e.best) ? e.best : 'rough';
			save.collection[id] = {
				count: Number.isFinite(e.count) ? Math.max(1, Math.floor(e.count as number)) : 1,
				best
			};
		}
	}
	if (Array.isArray(raw.mutations)) {
		save.mutations = raw.mutations.filter(
			(id): id is MutationId => typeof id === 'string' && !!mutationById(id as MutationId)
		);
	}
	if (Array.isArray(raw.visited)) {
		const towns = new Set(REGIONS.map((region) => region.id));
		for (const id of raw.visited) {
			if (towns.has(id) && !save.visited.includes(id)) save.visited.push(id);
		}
	}
	save.quests = parseQuestBook(raw.quests);
	if (Array.isArray(raw.finds)) {
		for (const id of raw.finds) if (isHiddenId(id) && !save.finds.includes(id)) save.finds.push(id);
	}
	if (Array.isArray(raw.carry)) {
		for (const entry of raw.carry.slice(0, carryCap(save.upgrades))) {
			const record = parseHarvestRecord(entry);
			if (record) save.carry.push(record);
		}
	}
	save.playMs = Number.isFinite(raw.playMs) ? Math.max(0, Math.floor(raw.playMs as number)) : 0;
	save.boosters = parseBoosters(raw.boosters);
	if (Array.isArray(raw.homeServer)) {
		for (let slot = 0; slot < HOME_SERVER_SLOTS; slot++) {
			save.homeServer[slot] = parseHarvestRecord(raw.homeServer[slot]);
		}
	}
	return save;
}
