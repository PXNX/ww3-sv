/*
 * Story Mode: six radio calls from three characters. Every call is a short mission with one
 * sensible answer out of three. A wrong answer never blocks progress, it only costs accuracy and
 * sends the same call back with a different punchline. The completed calls unlock the Raid Zone
 * briefing in the story page and a supply drop in the raid profile (see crossover/gifts.ts).
 */
import { dayKey } from '#lib/game/random.js';

export const STORY_CHARACTERS = ['zelensky', 'merz', 'musk'] as const;
export type StoryCharacter = (typeof STORY_CHARACTERS)[number];

export interface Mission {
	id: string;
	character: StoryCharacter;
	/** Index of the sensible answer in the mission's three options */
	correct: number;
}

export const MISSIONS: readonly Mission[] = [
	{ id: 'swarm', character: 'zelensky', correct: 1 },
	{ id: 'convoy', character: 'zelensky', correct: 2 },
	{ id: 'ledger', character: 'merz', correct: 0 },
	{ id: 'prices', character: 'merz', correct: 2 },
	{ id: 'uplink', character: 'musk', correct: 1 },
	{ id: 'target', character: 'musk', correct: 0 }
];

export const MISSION_COUNT = MISSIONS.length;
export const ANSWERS_PER_MISSION = 3;

/** Where the story store keeps its progress; the raid gift reads the same key */
export const STORY_KEY = 'story:progress';

/**
 * What survives a visit: the calendar day the calls belong to, the ids already answered right and
 * the number of wrong answers. A new day brings a fresh campaign, like the raid's daily quests.
 * Ids, not indices, so reordering missions cannot turn a finished campaign into a fresh one.
 */
export interface StoryProgress {
	day: string;
	completed: string[];
	misses: number;
}

export type StoryPhase = 'briefing' | 'choice' | 'feedback';

export interface StoryState {
	/** The day this campaign belongs to */
	day: string;
	/** Index into MISSIONS; MISSION_COUNT once the campaign is over */
	mission: number;
	phase: StoryPhase;
	picked: number | null;
	right: boolean;
	completed: string[];
	misses: number;
}

export function newProgress(now: Date = new Date()): StoryProgress {
	return { day: dayKey(now), completed: [], misses: 0 };
}

/** A saved progress is only trusted where it is well formed, and ids we no longer know are dropped */
export function parseProgress(value: unknown, now: Date = new Date()): StoryProgress {
	if (!value || typeof value !== 'object') return newProgress(now);
	const saved = value as Record<string, unknown>;
	const completed = Array.isArray(saved.completed)
		? saved.completed.filter(
				(id): id is string =>
					typeof id === 'string' && MISSIONS.some((mission) => mission.id === id)
			)
		: [];
	return {
		day: typeof saved.day === 'string' ? saved.day : dayKey(now),
		completed: [...new Set(completed)],
		misses:
			typeof saved.misses === 'number' && Number.isFinite(saved.misses) && saved.misses >= 0
				? Math.floor(saved.misses)
				: 0
	};
}

/** Yesterday's calls are worth nothing today: the campaign comes back with the new day */
export function withCurrentCampaign(progress: unknown, now: Date = new Date()): StoryProgress {
	const state = parseProgress(progress, now);
	return state.day === dayKey(now) ? state : newProgress(now);
}

/** Picks up where the player left off, at the briefing of the first unanswered call */
export function createStory(progress: StoryProgress): StoryState {
	const state = parseProgress(progress);
	const next = MISSIONS.findIndex((mission) => !state.completed.includes(mission.id));
	return {
		day: state.day,
		mission: next === -1 ? MISSION_COUNT : next,
		phase: 'briefing',
		picked: null,
		right: false,
		completed: state.completed,
		misses: state.misses
	};
}

/** The briefing's button reveals the three answers */
export function beginMission(state: StoryState): StoryState {
	return state.phase === 'briefing' ? { ...state, phase: 'choice' } : state;
}

/** Answers the open call; a wrong pick keeps the mission open for a retry */
export function answer(state: StoryState, pick: number): StoryState {
	if (
		state.phase !== 'choice' ||
		!Number.isInteger(pick) ||
		pick < 0 ||
		pick >= ANSWERS_PER_MISSION
	) {
		return state;
	}
	const mission = MISSIONS[state.mission];
	if (!mission) return state;
	const right = pick === mission.correct;
	return {
		...state,
		phase: 'feedback',
		picked: pick,
		right,
		completed: right ? [...state.completed, mission.id] : state.completed,
		misses: right ? state.misses : state.misses + 1
	};
}

/** A wrong call is tried again without leaving the mission */
export function retryMission(state: StoryState): StoryState {
	return state.phase === 'feedback' && !state.right
		? { ...state, phase: 'choice', picked: null }
		: state;
}

/** Goes on to the next unanswered call, or to the finale when the last one is done */
export function advance(state: StoryState): StoryState {
	if (state.phase !== 'feedback' || !state.right) return state;
	const next = MISSIONS.findIndex(
		(mission, index) => index > state.mission && !state.completed.includes(mission.id)
	);
	return { ...state, mission: next === -1 ? MISSION_COUNT : next, phase: 'briefing', picked: null };
}

/** The part of the state that is stored between visits */
export function progressOf(state: StoryState): StoryProgress {
	return { day: state.day, completed: [...state.completed], misses: state.misses };
}

export function isComplete(progress: StoryProgress): boolean {
	return MISSIONS.every((mission) => progress.completed.includes(mission.id));
}

/** Share of answered calls that were right on the first try, for the finale card */
export function accuracy(progress: StoryProgress): number {
	const attempts = progress.completed.length + progress.misses;
	return attempts === 0 ? 100 : Math.round((progress.completed.length / attempts) * 100);
}
