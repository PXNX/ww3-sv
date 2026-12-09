/*
 * Silicon Grove rules as plain data and pure functions: a trip into a region deals a field of
 * plots, harvesting one is a cutting minigame (the marker sweeps a bar, each cut has to land in
 * the bright zone, a rarer card needs more cuts and a faster marker), and the collection, coins
 * and upgrades live in a small save.
 */
import { randomInt, type Random } from '../random.js';
import {
	RARITIES,
	RARITY_SPECS,
	WEATHERS,
	cardById,
	cardsOf,
	mutationById,
	rarityIndex,
	regionById,
	rollMutation,
	type CardId,
	type MutationId,
	type Rarity,
	type RegionId,
	type Weather
} from './cards.js';

/** Plots in a trip before the scanner adds more */
export const PLOT_BASE = 6;
/** Highest level of any upgrade */
export const UPGRADE_MAX = 5;
/** What the lens and the tweezers do per level */
export const LENS_SLOW = 0.08;
export const TWEEZERS_WIDE = 0.1;

export interface Upgrades {
	/** Slows the marker */
	lens: number;
	/** Widens the sweet spot */
	tweezers: number;
	/** More plots per trip */
	scanner: number;
}

export const ZERO_UPGRADES: Upgrades = { lens: 0, tweezers: 0, scanner: 0 };

export type UpgradeKind = keyof Upgrades;

/** What the next level of an upgrade costs, or null at the top */
export function upgradeCost(kind: UpgradeKind, level: number): number | null {
	if (level >= UPGRADE_MAX) return null;
	const base = kind === 'scanner' ? 120 : 80;
	return base * 2 ** level;
}

// ---------------------------------------------------------------------------------------------
// A trip

export interface Spawn {
	card: CardId;
	mutation: MutationId | null;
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
}

export interface Trip {
	region: RegionId;
	weather: Weather;
	plots: (Spawn | null)[];
	records: HarvestRecord[];
}

/** Plots one trip gets: the base field plus what the scanner opens */
export function plotsFor(upgrades: Upgrades): number {
	return PLOT_BASE + upgrades.scanner;
}

/** Weather raises the odds of the rarities it is known for */
const WEATHER_BOOST: Record<Weather, Partial<Record<Rarity, number>>> = {
	clear: {},
	rain: { rare: 1.4, epic: 1.3, legendary: 1.2 },
	fog: { epic: 1.6, legendary: 1.5, mythic: 1.3 },
	night: { legendary: 1.4, mythic: 1.8 }
};

/** Picks a card of the region, weighted by rarity and shifted by the weather */
function rollCard(region: RegionId, weather: Weather, random: Random): CardId {
	const boost = WEATHER_BOOST[weather];
	const pool = cardsOf(region).map((card) => ({
		card,
		weight: RARITY_SPECS[card.rarity].weight * (boost[card.rarity] ?? 1)
	}));
	const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
	let roll = random() * total;
	for (const entry of pool) {
		roll -= entry.weight;
		if (roll <= 0) return entry.card.id;
	}
	return pool[pool.length - 1]!.card.id;
}

/** One plot's content: a card with its mutation, or nothing growing there */
export function rollSpawn(region: RegionId, weather: Weather, random: Random): Spawn | null {
	if (random() > regionById(region).fill) return null;
	return { card: rollCard(region, weather, random), mutation: rollMutation(random, weather) };
}

/** The weather of a trip: one of the region's own, drawn at random */
export function rollWeather(region: RegionId, random: Random): Weather {
	const options = regionById(region).weathers;
	return options[randomInt(random, 0, options.length)] ?? 'clear';
}

export function createTrip(
	region: RegionId,
	random: Random,
	upgrades: Upgrades,
	weather: Weather = rollWeather(region, random)
): Trip {
	const plots = Array.from({ length: plotsFor(upgrades) }, () =>
		rollSpawn(region, weather, random)
	);
	return { region, weather, plots, records: [] };
}

/** Coins the trip brought in so far */
export function tripHaul(trip: Trip): number {
	return trip.records.reduce((sum, record) => sum + record.coins, 0);
}

export function tripDone(trip: Trip): boolean {
	return trip.plots.every((plot) => plot === null);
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
}

/** The bright zone of a round: random on the bar, always fully visible */
function rollZone(width: number, random: Random): { start: number; end: number } {
	const margin = 0.06;
	const start = margin + random() * Math.max(0, 1 - width - margin * 2);
	return { start, end: start + width };
}

export function beginHarvest(spawn: Spawn, random: Random, upgrades: Upgrades): Harvest {
	const spec = RARITY_SPECS[cardById(spawn.card).rarity];
	const width = Math.min(0.6, spec.zone * (1 + upgrades.tweezers * TWEEZERS_WIDE));
	return {
		card: spawn.card,
		mutation: spawn.mutation,
		round: 0,
		cuts: spec.cuts,
		needle: random() < 0.5 ? 0 : 1,
		dir: 1,
		speed: spec.speed * (1 - upgrades.lens * LENS_SLOW),
		zone: rollZone(width, random),
		accuracy: []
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
export function cut(harvest: Harvest, random: Random, upgrades: Upgrades): Harvest {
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
	const mutation = harvest.mutation ? mutationById(harvest.mutation).multiplier : 1;
	const grade = GRADE_MULTIPLIER[gradeOf(harvest)];
	return Math.max(1, Math.round(RARITY_SPECS[card.rarity].value * mutation * grade));
}

export function harvestRecord(harvest: Harvest): HarvestRecord {
	return {
		card: harvest.card,
		mutation: harvest.mutation,
		grade: gradeOf(harvest),
		coins: harvestCoins(harvest)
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
	trips: number;
	harvested: number;
	/** The best single trip, in coins */
	bestHaul: number;
}

export function newSave(): GroveSave {
	return {
		v: 1,
		coins: 0,
		collection: {},
		mutations: [],
		upgrades: { ...ZERO_UPGRADES },
		trips: 0,
		harvested: 0,
		bestHaul: 0
	};
}

/** Distinct cards in the collection, the measure that unlocks regions */
export function distinctCards(save: GroveSave): number {
	return Object.keys(save.collection).length;
}

/** Regions open at this point of the collection */
export function unlockedRegions(save: GroveSave): RegionId[] {
	const found = distinctCards(save);
	return (['valley', 'strait', 'market', 'dresden', 'orinoco', 'groom'] as const).filter(
		(id) => regionById(id).unlock <= found
	);
}

export function regionUnlocked(save: GroveSave, region: RegionId): boolean {
	return regionById(region).unlock <= distinctCards(save);
}

/**
 * Banks a finished harvest into the save: the coins, the collection entry with its best grade,
 * and the mutation index. Returns whether the card is new.
 */
export function collect(save: GroveSave, record: HarvestRecord): boolean {
	const isNew = !(record.card in save.collection);
	const entry = save.collection[record.card];
	save.collection[record.card] = {
		count: (entry?.count ?? 0) + 1,
		best: entry && gradeIndex(entry.best) > gradeIndex(record.grade) ? entry.best : record.grade
	};
	if (record.mutation && !save.mutations.includes(record.mutation)) {
		save.mutations.push(record.mutation);
	}
	save.coins += record.coins;
	save.harvested += 1;
	return isNew;
}

/** Buys the next level of an upgrade; false when it is already at the top or too dear */
export function buyUpgrade(save: GroveSave, kind: UpgradeKind): boolean {
	const level = save.upgrades[kind];
	const cost = upgradeCost(kind, level);
	if (cost === null || save.coins < cost) return false;
	save.coins -= cost;
	save.upgrades[kind] = level + 1;
	return true;
}

const isGrade = (value: unknown): value is Grade =>
	typeof value === 'string' && GRADES.includes(value as Grade);

/** Reads a stored save, keeping only what is well-formed and the current version */
export function parseSave(value: unknown): GroveSave | null {
	if (!value || typeof value !== 'object') return null;
	const raw = value as Partial<GroveSave>;
	if (raw.v !== 1) return null;
	const save = newSave();
	save.coins = Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins as number)) : 0;
	save.trips = Number.isFinite(raw.trips) ? Math.max(0, Math.floor(raw.trips as number)) : 0;
	save.harvested = Number.isFinite(raw.harvested)
		? Math.max(0, Math.floor(raw.harvested as number))
		: 0;
	save.bestHaul = Number.isFinite(raw.bestHaul)
		? Math.max(0, Math.floor(raw.bestHaul as number))
		: 0;
	if (raw.upgrades && typeof raw.upgrades === 'object') {
		for (const kind of ['lens', 'tweezers', 'scanner'] as const) {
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
	return save;
}

/** Rarity order of a card, for sorting the index */
export function sortCards(cards: readonly CardId[]): CardId[] {
	return [...cards].sort(
		(a, b) => rarityIndex(cardById(a).rarity) - rarityIndex(cardById(b).rarity)
	);
}

/** The rarity tiers from common up, for the index legends */
export const RARITY_ORDER = RARITIES;
