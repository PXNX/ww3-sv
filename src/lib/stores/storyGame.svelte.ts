/*
 * Story Mode store: loads the saved campaign, advances it through briefings and answers, and
 * writes progress back after every step. The campaign resets on a new calendar day.
 */
import {
	createStory,
	newProgress,
	progressOf,
	withCurrentCampaign,
	type StoryProgress,
	type StoryState
} from '#lib/game/story/campaign.js';
import { localStore, type Store } from '#lib/services/storage.js';

export const STORY_KEY = 'story:progress';

export interface StoryGameOptions {
	store?: () => Store;
	now?: () => Date;
}

export class StoryGame {
	progress = $state<StoryProgress>(newProgress());
	#store: () => Store;
	#now: () => Date;

	constructor({ store = localStore, now = () => new Date() }: StoryGameOptions = {}) {
		this.#store = store;
		this.#now = now;
	}

	load(): StoryState {
		this.progress = withCurrentCampaign(this.#store().read<unknown>(STORY_KEY, null), this.#now());
		this.#write();
		return createStory(this.progress);
	}

	save(state: StoryState) {
		this.progress = progressOf(state);
		this.#write();
	}

	#write() {
		this.#store().write(STORY_KEY, this.progress);
	}
}

let shared: StoryGame | undefined;

export function storyGame(): StoryGame {
	shared ??= new StoryGame();
	return shared;
}
