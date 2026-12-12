/*
 * Silicon Grove's catalogue: the hardware cards that grow in the world's chip regions, their
 * kinds and rarities, the mutations a card can carry and the regions themselves. Names are
 * in-universe product names (proper nouns, so they stay as they are in every language);
 * everything the UI says around them is a message key.
 */
import type { Random } from '../random.js';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

/** From the one on every shelf to the one nobody has ever held */
export const RARITIES: readonly Rarity[] = [
	'common',
	'uncommon',
	'rare',
	'epic',
	'legendary',
	'mythic'
];

export interface RaritySpec {
	/** Share of a region's finds at this rarity before weather and upgrades */
	weight: number;
	/** Clean cuts the harvest needs */
	cuts: number;
	/** Marker speed, as a share of the bar per second */
	speed: number;
	/** Share of the bar that counts as the sweet spot */
	zone: number;
	/** Base deposit value, in coins */
	value: number;
	/** Memory a fresh card of this rarity has, in GB */
	vram: number;
	/** The badge and glow colour */
	color: string;
}

export const RARITY_SPECS: Record<Rarity, RaritySpec> = {
	common: { weight: 100, cuts: 1, speed: 0.55, zone: 0.3, value: 12, vram: 4, color: '#8d9a62' },
	uncommon: { weight: 55, cuts: 1, speed: 0.65, zone: 0.26, value: 30, vram: 6, color: '#4fa8d8' },
	rare: { weight: 24, cuts: 2, speed: 0.75, zone: 0.22, value: 75, vram: 8, color: '#7c5cd8' },
	epic: { weight: 6, cuts: 2, speed: 0.85, zone: 0.19, value: 160, vram: 12, color: '#d84f9e' },
	legendary: {
		weight: 2,
		cuts: 3,
		speed: 0.95,
		zone: 0.16,
		value: 340,
		vram: 16,
		color: '#e0a93c'
	},
	mythic: { weight: 0.5, cuts: 3, speed: 1.05, zone: 0.14, value: 700, vram: 24, color: '#e5484d' }
};

/** How long a growing card takes to gain one more GB of VRAM */
export const VRAM_GROW_MS = 20_000;
/** A card left growing tops out at this multiple of its starting VRAM */
export const VRAM_MAX_MULTIPLIER = 4;

/**
 * The VRAM a card has after growing for a while: every card gains memory over time, so an
 * old card is worth much more than a fresh one.
 */
export function vramAt(card: CardId, ageMs: number): number {
	const base = RARITY_SPECS[cardById(card).rarity].vram;
	const grown = Math.floor(Math.max(0, ageMs) / VRAM_GROW_MS);
	return Math.min(base * VRAM_MAX_MULTIPLIER, base + grown);
}

export function rarityIndex(rarity: Rarity): number {
	return RARITIES.indexOf(rarity);
}

// ---------------------------------------------------------------------------------------------
// Mutations

export type Weather = 'clear' | 'rain' | 'fog';

/** Where the day/night cycle is: the light changes the finds as much as the weather */
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export type MutationId = 'golden' | 'crystal' | 'prismatic' | 'luminous' | 'soaked' | 'misty';

export interface Mutation {
	id: MutationId;
	/** Price multiplier */
	multiplier: number;
	/** Only in this weather, when set */
	weather?: Weather;
	/** Only at night, when set */
	night?: boolean;
	/** Share of mutated finds carrying it */
	weight: number;
	color: string;
}

export const MUTATIONS: readonly Mutation[] = [
	{ id: 'golden', multiplier: 3, weight: 5, color: '#ffce48' },
	{ id: 'crystal', multiplier: 4, weight: 2.4, color: '#8cf0ff' },
	{ id: 'prismatic', multiplier: 8, weight: 0.6, color: '#ff78f0' },
	{ id: 'luminous', multiplier: 1.8, weight: 5, night: true, color: '#96ffaa' },
	{ id: 'soaked', multiplier: 1.3, weight: 5, weather: 'rain', color: '#608cc4' },
	{ id: 'misty', multiplier: 1.5, weight: 5, weather: 'fog', color: '#d0dce0' }
];

/** Share of finds that carry a mutation */
export const MUTATION_CHANCE = 0.1;

export function mutationById(id: MutationId): Mutation {
	return MUTATIONS.find((mutation) => mutation.id === id)!;
}

/** Weather raises the odds of the rarities it is known for */
const WEATHER_BOOST: Partial<Record<Weather, Partial<Record<Rarity, number>>>> = {
	clear: {},
	rain: { rare: 1.4, epic: 1.3, legendary: 1.2 },
	fog: { epic: 1.6, legendary: 1.5, mythic: 1.3 }
};

/** And so does the time of day: the rare kinds come out at night */
const PHASE_BOOST: Record<DayPhase, Partial<Record<Rarity, number>>> = {
	dawn: {},
	day: {},
	dusk: {},
	night: { legendary: 1.4, mythic: 1.8 }
};

/** The weight a rarity gets in this weather and light */
export function rarityBoost(rarity: Rarity, weather: Weather, phase: DayPhase): number {
	return (WEATHER_BOOST[weather]?.[rarity] ?? 1) * (PHASE_BOOST[phase][rarity] ?? 1);
}

/**
 * Picks a card of the region, weighted by rarity and shifted by weather and light. `luck` tilts
 * the odds towards the rarer cards, which is what the screwdriver does.
 */
export function rollCard(
	region: RegionId,
	weather: Weather,
	phase: DayPhase,
	random: Random,
	luck = 0
): CardId {
	const pool = cardsOf(region).map((card) => ({
		card,
		weight:
			RARITY_SPECS[card.rarity].weight *
			rarityBoost(card.rarity, weather, phase) *
			(1 + luck * rarityIndex(card.rarity))
	}));
	const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
	let roll = random() * total;
	for (const entry of pool) {
		roll -= entry.weight;
		if (roll <= 0) return entry.card.id;
	}
	return pool[pool.length - 1]!.card.id;
}

/**
 * Picks a mutation for a find in this weather and light, or null; the weather ones only in their
 * weather, the luminous one only at night.
 */
export function rollMutation(
	random: Random,
	weather: Weather,
	phase: DayPhase,
	chance = MUTATION_CHANCE
): MutationId | null {
	if (random() >= chance) return null;
	const pool = MUTATIONS.filter(
		(mutation) =>
			(!mutation.weather || mutation.weather === weather) && (!mutation.night || phase === 'night')
	);
	const total = pool.reduce((sum, mutation) => sum + mutation.weight, 0);
	let roll = random() * total;
	for (const mutation of pool) {
		roll -= mutation.weight;
		if (roll <= 0) return mutation.id;
	}
	return pool[pool.length - 1]?.id ?? null;
}

// ---------------------------------------------------------------------------------------------
// Regions

export type RegionId = 'valley' | 'strait' | 'market' | 'dresden' | 'orinoco' | 'groom';

export interface Region {
	id: RegionId;
	/** Cards growing here at once, before the scanner adds more */
	cap: number;
	/** Paper colour of the region's ground */
	tint: string;
}

export const REGIONS: readonly Region[] = [
	{
		id: 'valley',
		cap: 12,
		tint: '#e8d9a8'
	},
	{
		id: 'strait',
		cap: 12,
		tint: '#b8d8d0'
	},
	{
		id: 'market',
		cap: 12,
		tint: '#e8c8a0'
	},
	{
		id: 'dresden',
		cap: 14,
		tint: '#c8c8d8'
	},
	{
		id: 'orinoco',
		cap: 14,
		tint: '#e8cf98'
	},
	{
		id: 'groom',
		cap: 14,
		tint: '#c8b8e0'
	}
];

export function regionById(id: RegionId): Region {
	return REGIONS.find((region) => region.id === id)!;
}

// ---------------------------------------------------------------------------------------------
// Cards

export type CardId = string;

/** The hardware that grows in the grove: a graphics card is only one of the things on the vine */
export type CardKind = 'gpu' | 'cpu' | 'ram' | 'ssd' | 'psu' | 'board';

export const CARD_KINDS: readonly CardKind[] = ['gpu', 'cpu', 'ram', 'ssd', 'psu', 'board'];

export interface CardType {
	id: CardId;
	/** In-universe product name, the same in every language */
	name: string;
	vendor: string;
	kind: CardKind;
	rarity: Rarity;
	region: RegionId;
	/** Shroud colour of the drawn card */
	shroud: string;
	/** Coolers on a graphics card; the other kinds are drawn by their own shape */
	fans: 1 | 2 | 3;
}

/** A catalogue entry before the kinds: anything that does not name one is a graphics card */
type CardSeed = Omit<CardType, 'kind'> & { kind?: CardKind };

/** The card list, region by region and cheapest first inside a region */
const CARD_SEEDS: readonly CardSeed[] = [
	// Silicon Valley: the starter grove
	{
		id: 'gtx-480',
		name: 'Novidia GTX 480 Space Heater',
		vendor: 'Novidia',
		rarity: 'common',
		region: 'valley',
		shroud: '#3a4a3a',
		fans: 2
	},
	{
		id: 'integrated',
		name: 'Intl Integrated Whatever',
		vendor: 'Intl',
		rarity: 'common',
		region: 'valley',
		shroud: '#3a5a7a',
		fans: 1
	},
	{
		id: 'rage-fury',
		name: 'AMeD Rage Fury',
		vendor: 'AMeD',
		rarity: 'common',
		region: 'valley',
		shroud: '#7a3a3a',
		fans: 2
	},
	{
		id: 'voodoo',
		name: '3dlux Voodoo',
		vendor: '3dlux',
		rarity: 'uncommon',
		region: 'valley',
		shroud: '#4a3a6a',
		fans: 2
	},
	{
		id: 'titan-garage',
		name: 'Novidia Titan of the Garage',
		vendor: 'Novidia',
		rarity: 'uncommon',
		region: 'valley',
		shroud: '#2a3a2a',
		fans: 3
	},
	{
		id: 'pentagon-cpu',
		name: 'Intl Pentagon of the People',
		vendor: 'Intl',
		kind: 'cpu',
		rarity: 'common',
		region: 'valley',
		shroud: '#3a4a5a',
		fans: 1
	},
	{
		id: '640k-ram',
		name: 'Highnyx 640K Is Enough',
		vendor: 'Highnyx',
		kind: 'ram',
		rarity: 'common',
		region: 'valley',
		shroud: '#4a5a3a',
		fans: 1
	},
	{
		id: 'rust-drive',
		name: 'West Dig Rust Drive',
		vendor: 'West Dig',
		kind: 'ssd',
		rarity: 'uncommon',
		region: 'valley',
		shroud: '#5a4a3a',
		fans: 1
	},

	// Taiwan Strait: the foundry coast
	{
		id: 'mx-440',
		name: 'Novidia MX 440',
		vendor: 'Novidia',
		rarity: 'common',
		region: 'strait',
		shroud: '#2a4a3a',
		fans: 1
	},
	{
		id: 'intl-trio',
		name: 'Intl Trio',
		vendor: 'Intl',
		rarity: 'common',
		region: 'strait',
		shroud: '#2a4a6a',
		fans: 2
	},
	{
		id: 'hd-3870',
		name: 'AMeD HD 3870',
		vendor: 'AMeD',
		rarity: 'uncommon',
		region: 'strait',
		shroud: '#6a2a3a',
		fans: 2
	},
	{
		id: 'ti-4200',
		name: 'Novidia Ti 4200',
		vendor: 'Novidia',
		rarity: 'uncommon',
		region: 'strait',
		shroud: '#2a5a3a',
		fans: 2
	},
	{
		id: 'foundry-sample',
		name: 'Novidia Foundry Sample',
		vendor: 'Novidia',
		rarity: 'rare',
		region: 'strait',
		shroud: '#1a3a2a',
		fans: 3
	},
	{
		id: 'wafer-ssd',
		name: 'West Dig Wafer Drive',
		vendor: 'West Dig',
		kind: 'ssd',
		rarity: 'common',
		region: 'strait',
		shroud: '#2a4a4a',
		fans: 1
	},
	{
		id: 'hbm-stick',
		name: 'Highnyx HBM Stick',
		vendor: 'Highnyx',
		kind: 'ram',
		rarity: 'uncommon',
		region: 'strait',
		shroud: '#3a3a5a',
		fans: 1
	},
	{
		id: 'fab-sample-cpu',
		name: 'Intl Foundry Sample CPU',
		vendor: 'Intl',
		kind: 'cpu',
		rarity: 'rare',
		region: 'strait',
		shroud: '#2a3a4a',
		fans: 1
	},

	// Shenzhen market: the stalls
	{
		id: 'rx-580',
		name: 'AMeD RX 580 Rebadge',
		vendor: 'AMeD',
		rarity: 'uncommon',
		region: 'market',
		shroud: '#8a3a3a',
		fans: 2
	},
	{
		id: 'gt-1030',
		name: 'Novidia GT 1030 Spreadsheet Edition',
		vendor: 'Novidia',
		rarity: 'rare',
		region: 'market',
		shroud: '#3a5a2a',
		fans: 1
	},
	{
		id: 'arc-zero',
		name: 'Intl Arc Zero',
		vendor: 'Intl',
		rarity: 'rare',
		region: 'market',
		shroud: '#2a4a8a',
		fans: 3
	},
	{
		id: 'fury-nano',
		name: 'AMeD Fury Nano',
		vendor: 'AMeD',
		rarity: 'epic',
		region: 'market',
		shroud: '#9a2a3a',
		fans: 2
	},
	{
		id: 'not-a-scam',
		name: 'Novidia "Not a Scam" 5090',
		vendor: 'Novidia',
		rarity: 'epic',
		region: 'market',
		shroud: '#4a6a2a',
		fans: 3
	},
	{
		id: 'lucky-board',
		name: 'Lucky Dragon Socket Board',
		vendor: 'Lucky Dragon',
		kind: 'board',
		rarity: 'uncommon',
		region: 'market',
		shroud: '#3a5a4a',
		fans: 1
	},
	{
		id: 'explode-psu',
		name: 'Explode 800W Mystery PSU',
		vendor: 'Explode',
		kind: 'psu',
		rarity: 'rare',
		region: 'market',
		shroud: '#5a3a2a',
		fans: 1
	},
	{
		id: 'pulled-ram',
		name: 'Highnyx Pulled From Server',
		vendor: 'Highnyx',
		kind: 'ram',
		rarity: 'rare',
		region: 'market',
		shroud: '#3a4a6a',
		fans: 1
	},

	// Dresden: the fab belt
	{
		id: 'vega-supernova',
		name: 'AMeD Vega Supernova',
		vendor: 'AMeD',
		rarity: 'rare',
		region: 'dresden',
		shroud: '#a83a3a',
		fans: 3
	},
	{
		id: 'core-ultra-gpu',
		name: 'Intl Core Ultra GPU',
		vendor: 'Intl',
		rarity: 'rare',
		region: 'dresden',
		shroud: '#3a5a9a',
		fans: 2
	},
	{
		id: 'quadro-funeral',
		name: 'Novidia Quadro Funeral',
		vendor: 'Novidia',
		rarity: 'epic',
		region: 'dresden',
		shroud: '#2a2a3a',
		fans: 2
	},
	{
		id: 'instinct',
		name: 'AMeD Instinct',
		vendor: 'AMeD',
		rarity: 'epic',
		region: 'dresden',
		shroud: '#6a2a2a',
		fans: 3
	},
	{
		id: 'h100-export',
		name: 'Novidia H100 Export Controlled',
		vendor: 'Novidia',
		rarity: 'legendary',
		region: 'dresden',
		shroud: '#1a3a1a',
		fans: 3
	},
	{
		id: 'ecc-stick',
		name: 'Highnyx ECC Golden Sample',
		vendor: 'Highnyx',
		kind: 'ram',
		rarity: 'rare',
		region: 'dresden',
		shroud: '#3a3a4a',
		fans: 1
	},
	{
		id: 'enterprise-brick',
		name: 'West Dig Enterprise Brick',
		vendor: 'West Dig',
		kind: 'ssd',
		rarity: 'epic',
		region: 'dresden',
		shroud: '#2a3a3a',
		fans: 1
	},
	{
		id: 'xeon-fab',
		name: 'Intl Xeon Fab Special',
		vendor: 'Intl',
		kind: 'cpu',
		rarity: 'epic',
		region: 'dresden',
		shroud: '#2a3a5a',
		fans: 1
	},

	// Orinoco belt: the oil-cooled rigs
	{
		id: 'radeon-oil',
		name: 'AMeD Radeon Oil-Cooled',
		vendor: 'AMeD',
		rarity: 'epic',
		region: 'orinoco',
		shroud: '#8a4a2a',
		fans: 3
	},
	{
		id: 'a100-uncrated',
		name: 'Novidia A100 Uncrated',
		vendor: 'Novidia',
		rarity: 'legendary',
		region: 'orinoco',
		shroud: '#2a4a2a',
		fans: 2
	},
	{
		id: 'mi300-sump',
		name: 'AMeD MI300 Sump',
		vendor: 'AMeD',
		rarity: 'legendary',
		region: 'orinoco',
		shroud: '#5a2a2a',
		fans: 3
	},
	{
		id: 'blackwell-one',
		name: 'Novidia Blackwell One Per Customer',
		vendor: 'Novidia',
		rarity: 'mythic',
		region: 'orinoco',
		shroud: '#1a2a1a',
		fans: 3
	},
	{
		id: 'mining-surplus',
		name: 'AMeD Radeon Pro Mining Surplus',
		vendor: 'AMeD',
		rarity: 'mythic',
		region: 'orinoco',
		shroud: '#7a2a2a',
		fans: 3
	},
	{
		id: 'oilfield-psu',
		name: 'Explode Oilfield 1600W',
		vendor: 'Explode',
		kind: 'psu',
		rarity: 'epic',
		region: 'orinoco',
		shroud: '#5a4a2a',
		fans: 1
	},
	{
		id: 'mining-board',
		name: 'Lucky Dragon Mining Board',
		vendor: 'Lucky Dragon',
		kind: 'board',
		rarity: 'legendary',
		region: 'orinoco',
		shroud: '#4a3a2a',
		fans: 1
	},
	{
		id: 'sump-cpu',
		name: 'AMeD Sump Threadripper',
		vendor: 'AMeD',
		kind: 'cpu',
		rarity: 'legendary',
		region: 'orinoco',
		shroud: '#5a3a3a',
		fans: 1
	},

	// Groom Lake: the hangar
	{
		id: 'b200-flight',
		name: 'Novidia B200 Flight Test',
		vendor: 'Novidia',
		rarity: 'epic',
		region: 'groom',
		shroud: '#2a3a4a',
		fans: 2
	},
	{
		id: 'quantum-something',
		name: 'Intl Quantum Something',
		vendor: 'Intl',
		rarity: 'legendary',
		region: 'groom',
		shroud: '#3a3a8a',
		fans: 3
	},
	{
		id: 'rtx-9090',
		name: 'Novidia RTX 9090 Ti Super',
		vendor: 'Novidia',
		rarity: 'legendary',
		region: 'groom',
		shroud: '#1a4a2a',
		fans: 3
	},
	{
		id: 'x-infinity',
		name: 'AMeD Radeon X Infinity',
		vendor: 'AMeD',
		rarity: 'mythic',
		region: 'groom',
		shroud: '#8a1a2a',
		fans: 3
	},
	{
		id: 'engineering-sample',
		name: 'Novidia Engineering Sample',
		vendor: 'Novidia',
		rarity: 'mythic',
		region: 'groom',
		shroud: '#3a3a3a',
		fans: 2
	},
	{
		id: 'hangar-backplane',
		name: 'Novidia Hangar Backplane',
		vendor: 'Novidia',
		kind: 'board',
		rarity: 'epic',
		region: 'groom',
		shroud: '#2a3a3a',
		fans: 1
	},
	{
		id: 'flight-line-psu',
		name: 'Explode Flight-Line PSU',
		vendor: 'Explode',
		kind: 'psu',
		rarity: 'legendary',
		region: 'groom',
		shroud: '#3a3a4a',
		fans: 1
	},
	{
		id: 'black-site-ssd',
		name: 'West Dig Black Site Drive',
		vendor: 'West Dig',
		kind: 'ssd',
		rarity: 'mythic',
		region: 'groom',
		shroud: '#2a2a2a',
		fans: 1
	}
];

/** The catalogue as the game sees it: entries that name no kind are graphics cards */
export const CARDS: readonly CardType[] = CARD_SEEDS.map((card) => ({ kind: 'gpu', ...card }));

export const CARD_IDS: readonly CardId[] = CARDS.map((card) => card.id);

export function cardById(id: CardId): CardType {
	return CARDS.find((card) => card.id === id)!;
}

/** The cards that grow in a region */
export function cardsOf(region: RegionId): readonly CardType[] {
	return CARDS.filter((card) => card.region === region);
}
