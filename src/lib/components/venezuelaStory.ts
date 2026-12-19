/*
 * The campaign story of El Presidente, one chapter per level. Each chapter has a title, the brief
 * that opens the level and the aftermath that closes it once the flag is reached. The strings live
 * in the message files, so every language can tell the story for itself.
 */
import { m } from '#lib/paraglide/messages.js';

export interface LevelChapter {
	/** 1-based chapter number, the same as the level's place in the list */
	number: number;
	title: () => string;
	/** The opening scene, read before the level starts */
	brief: () => string;
	/** What the chapter leaves behind once the flag is reached */
	after: () => string;
}

type ChapterText = Omit<LevelChapter, 'number'>;

const CHAPTERS: readonly ChapterText[] = [
	{
		title: () => m.venezuela_story_1_title(),
		brief: () => m.venezuela_story_1_brief(),
		after: () => m.venezuela_story_1_after()
	},
	{
		title: () => m.venezuela_story_2_title(),
		brief: () => m.venezuela_story_2_brief(),
		after: () => m.venezuela_story_2_after()
	},
	{
		title: () => m.venezuela_story_3_title(),
		brief: () => m.venezuela_story_3_brief(),
		after: () => m.venezuela_story_3_after()
	},
	{
		title: () => m.venezuela_story_4_title(),
		brief: () => m.venezuela_story_4_brief(),
		after: () => m.venezuela_story_4_after()
	},
	{
		title: () => m.venezuela_story_5_title(),
		brief: () => m.venezuela_story_5_brief(),
		after: () => m.venezuela_story_5_after()
	},
	{
		title: () => m.venezuela_story_6_title(),
		brief: () => m.venezuela_story_6_brief(),
		after: () => m.venezuela_story_6_after()
	},
	{
		title: () => m.venezuela_story_7_title(),
		brief: () => m.venezuela_story_7_brief(),
		after: () => m.venezuela_story_7_after()
	}
];

/** How many chapters the campaign has */
export const STORY_LEVELS = CHAPTERS.length;

/** The chapter of a level, clamped to the written ones */
export function chapterFor(index: number): LevelChapter {
	const at = Math.min(Math.max(index, 0), CHAPTERS.length - 1);
	return { number: at + 1, ...CHAPTERS[at] };
}
