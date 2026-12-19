/*
 * The campaign story of Beachhead, told one island at a time. Every island on the chart is a
 * chapter: a fragment from the people who lived it (a pier note, a mercenary contract, a forge
 * song) and what the chapter leaves behind once the island is taken. The first nine islands carry
 * the hand-written arc up to the Orc Admiral's throne; the islands beyond are named after their
 * biome and share a chapter per biome. The strings live in the message files, so every language
 * can tell the story for itself.
 */
import { m } from '#lib/paraglide/messages.js';
import { ISLANDS } from '#lib/game/beachhead/config.js';

export interface StoryChapter {
	/** 1-based chapter number, the same as the island's place on the chart */
	number: number;
	title: () => string;
	/** Who the fragment comes from, shown as a little label */
	source: () => string;
	text: () => string;
	/** What the chapter leaves behind once the island is taken */
	after: () => string;
}

type ChapterText = Omit<StoryChapter, 'number'>;

/** The hand-written arc: the first nine islands, from the home shore to the Admiral's throne */
const CORE: readonly ChapterText[] = [
	{
		title: () => m.beachhead_story_1_title(),
		source: () => m.beachhead_story_1_source(),
		text: () => m.beachhead_story_1_text(),
		after: () => m.beachhead_story_1_after()
	},
	{
		title: () => m.beachhead_story_2_title(),
		source: () => m.beachhead_story_2_source(),
		text: () => m.beachhead_story_2_text(),
		after: () => m.beachhead_story_2_after()
	},
	{
		title: () => m.beachhead_story_3_title(),
		source: () => m.beachhead_story_3_source(),
		text: () => m.beachhead_story_3_text(),
		after: () => m.beachhead_story_3_after()
	},
	{
		title: () => m.beachhead_story_4_title(),
		source: () => m.beachhead_story_4_source(),
		text: () => m.beachhead_story_4_text(),
		after: () => m.beachhead_story_4_after()
	},
	{
		title: () => m.beachhead_story_5_title(),
		source: () => m.beachhead_story_5_source(),
		text: () => m.beachhead_story_5_text(),
		after: () => m.beachhead_story_5_after()
	},
	{
		title: () => m.beachhead_story_6_title(),
		source: () => m.beachhead_story_6_source(),
		text: () => m.beachhead_story_6_text(),
		after: () => m.beachhead_story_6_after()
	},
	{
		title: () => m.beachhead_story_7_title(),
		source: () => m.beachhead_story_7_source(),
		text: () => m.beachhead_story_7_text(),
		after: () => m.beachhead_story_7_after()
	},
	{
		title: () => m.beachhead_story_8_title(),
		source: () => m.beachhead_story_8_source(),
		text: () => m.beachhead_story_8_text(),
		after: () => m.beachhead_story_8_after()
	},
	{
		title: () => m.beachhead_story_9_title(),
		source: () => m.beachhead_story_9_source(),
		text: () => m.beachhead_story_9_text(),
		after: () => m.beachhead_story_9_after()
	}
];

/** How many chapters the hand-written arc has */
export const STORY_ISLANDS = CORE.length;

/** The islands past the arc get one chapter per biome */
const EXTRA: Record<'ice' | 'jungle' | 'desert' | 'orc', ChapterText> = {
	ice: {
		title: () => m.beachhead_story_ice_title(),
		source: () => m.beachhead_story_ice_source(),
		text: () => m.beachhead_story_ice_text(),
		after: () => m.beachhead_story_ice_after()
	},
	jungle: {
		title: () => m.beachhead_story_jungle_title(),
		source: () => m.beachhead_story_jungle_source(),
		text: () => m.beachhead_story_jungle_text(),
		after: () => m.beachhead_story_jungle_after()
	},
	desert: {
		title: () => m.beachhead_story_desert_title(),
		source: () => m.beachhead_story_desert_source(),
		text: () => m.beachhead_story_desert_text(),
		after: () => m.beachhead_story_desert_after()
	},
	orc: {
		title: () => m.beachhead_story_orc_title(),
		source: () => m.beachhead_story_orc_source(),
		text: () => m.beachhead_story_orc_text(),
		after: () => m.beachhead_story_orc_after()
	}
};

/** The chapter of an island: the written arc first, then the biome's chapter */
export function chapterFor(index: number): StoryChapter {
	const number = index + 1;
	const core = CORE[index];
	if (core) return { number, ...core };
	const theme = ISLANDS[index]?.theme;
	return {
		number,
		...(theme && theme in EXTRA ? EXTRA[theme as keyof typeof EXTRA] : EXTRA.jungle)
	};
}
