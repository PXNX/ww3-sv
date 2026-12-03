<!--
	Story Mode: six radio calls from three characters. Each call is a short mission with one sensible
	answer out of three. Wrong answers never block progress, only cost accuracy. Finishing the daily
	campaign opens the Raid Zone briefing and grants a supply drop via crossover gifts.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import GameShell from '#lib/components/GameShell.svelte';
	import {
		advance,
		answer,
		beginMission,
		createStory,
		MISSION_COUNT,
		MISSIONS,
		progressOf,
		retryMission,
		accuracy,
		type StoryState
	} from '#lib/game/story/campaign.js';
	import { getMissionLines } from '#lib/game/story/lines.js';
	import { m } from '#lib/paraglide/messages.js';
	import { leaderById } from '#lib/theme/leaders.js';
	import { storyGame } from '#lib/stores/storyGame.svelte.js';

	const game = storyGame();
	const modeName = m.mode_story_name();

	let story = $state<StoryState>(createStory(game.progress));
	let started = $state(false);

	onMount(() => {
		story = game.load();
		started = true;
	});

	function persist(next: StoryState) {
		story = next;
		game.save(next);
	}

	const currentMission = $derived(MISSIONS[story.mission]);
	const lines = $derived(getMissionLines());
	const currentLines = $derived(currentMission ? lines[story.mission] : null);
	const currentLeader = $derived(currentMission ? leaderById(currentMission.character) : null);
	const done = $derived(story.mission >= MISSION_COUNT);
	const completedCount = $derived(story.completed.length);
	const acc = $derived(accuracy(progressOf(story)));

	function onBegin() {
		persist(beginMission(story));
	}
	function onAnswer(pick: number) {
		persist(answer(story, pick));
	}
	function onRetry() {
		persist(retryMission(story));
	}
	function onAdvance() {
		persist(advance(story));
	}
</script>

<GameShell title={modeName}>
	<section class="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-4">
		<div
			class="rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-3 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
			dir="auto"
		>
			<p>{m.story_progress({ done: completedCount, total: MISSION_COUNT })}</p>
		</div>

		{#if !started}
			<p class="text-center font-bold" dir="auto">{m.story_loading()}</p>
		{:else if done}
			<div
				class="pop-in flex flex-col items-center gap-3 rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-5 text-center shadow-[4px_4px_0_var(--color-ink)]"
			>
				<h2 class="text-2xl font-bold" dir="auto">{m.story_complete_title()}</h2>
				<p dir="auto">{m.story_complete_body({ accuracy: acc })}</p>
				<p class="text-sm font-bold" dir="auto">{m.story_complete_reward()}</p>
				<a class="btn-chunky bg-explosion-yellow" href={resolve('/play/raid')}>
					{m.story_open_raid()}
				</a>
			</div>
		{:else if currentMission && currentLines && currentLeader}
			<div
				class="flex flex-col gap-4 rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-4 shadow-[4px_4px_0_var(--color-ink)]"
			>
				<div class="flex items-center gap-3">
					<img
						src={currentLeader.portrait}
						alt={currentLeader.name()}
						class="size-16 rounded-full border-3 border-ink object-cover"
						width="64"
						height="64"
					/>
					<div>
						<p class="font-display text-lg font-bold" dir="auto">{currentLeader.name()}</p>
						<p class="text-sm opacity-75" dir="auto">
							{m.story_call_label({ current: story.mission + 1, total: MISSION_COUNT })}
						</p>
					</div>
				</div>

				<p class="text-base leading-relaxed" dir="auto">{currentLines.briefing}</p>

				{#if story.phase === 'briefing'}
					<button type="button" class="btn-chunky self-start bg-explosion-yellow" onclick={onBegin}>
						{m.story_answer_button()}
					</button>
				{:else if story.phase === 'choice'}
					<div class="flex flex-col gap-2" role="group" aria-label={m.story_choices_label()}>
						{#each currentLines.options as option, index (index)}
							<button
								type="button"
								class="btn-chunky justify-start text-left"
								dir="auto"
								onclick={() => onAnswer(index)}
							>
								{option}
							</button>
						{/each}
					</div>
				{:else if story.phase === 'feedback'}
					<div
						class="rounded-[10px_6px_12px_8px] border-2 border-ink p-3 {story.right
							? 'bg-moss/20'
							: 'bg-tie-red/15'}"
						role="status"
						aria-live="polite"
					>
						<p class="font-bold" dir="auto">
							{story.right ? currentLines.right : currentLines.wrong}
						</p>
					</div>
					{#if story.right}
						<button
							type="button"
							class="btn-chunky self-start bg-explosion-yellow"
							onclick={onAdvance}
						>
							{story.mission + 1 >= MISSION_COUNT ? m.story_finish_button() : m.story_next_button()}
						</button>
					{:else}
						<button type="button" class="btn-chunky self-start" onclick={onRetry}>
							{m.story_retry_button()}
						</button>
					{/if}
				{/if}
			</div>
		{/if}
	</section>
</GameShell>
