<!--
	The achievements wall: a trophy header with the count, the boosts earned so far and a progress
	bar, then every achievement as a plaque. Earned plaques are bright with a medal, locked ones
	are faded with a padlock; the newest trophy glints once. Text stays in the reader's language,
	numbers in the game's format.
-->
<script lang="ts">
	import { ACHIEVEMENTS } from '#lib/game/tycoon/config.js';
	import { formatCount } from '#lib/game/tycoon/format.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { TycoonGame } from '#lib/stores/tycoonGame.svelte.js';
	import IconLock from '~icons/lucide/lock';
	import IconTrophy from '~icons/lucide/trophy';
	import {
		achievementDescription,
		achievementHat,
		achievementName,
		achievementReward
	} from './tycoonText.js';

	let { game }: { game: TycoonGame } = $props();

	const locale = getLocale();
	const percent = $derived((game.achievementIds.length / ACHIEVEMENTS.length) * 100);
	// The achievements unlock in order, so the last one in the list is the newest trophy
	const newest = $derived(game.achievementIds[game.achievementIds.length - 1] ?? null);
	// The boosts the unlocked achievements add up to, as whole percents
	const boosts = $derived(
		Object.fromEntries(
			Object.entries(game.achievementBoosts).map(([kind, value]) => [
				kind,
				formatCount(value * 100, locale)
			])
		) as Record<keyof typeof game.achievementBoosts, string>
	);
</script>

<div class="flex flex-col gap-2">
	<div class="sticker relative overflow-hidden bg-paper p-3" style:--tilt="0.4deg">
		<div
			class="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full border-[6px] border-explosion-yellow/40"
			aria-hidden="true"
		></div>
		<div class="relative flex items-center gap-3">
			<span
				class="grid size-12 shrink-0 place-items-center rounded-full border-3 border-ink bg-explosion-yellow shadow-[2px_2px_0_var(--color-ink)]"
			>
				<IconTrophy class="size-6" aria-hidden="true" />
			</span>
			<div class="min-w-0 flex-1">
				<p dir="auto" class="font-display text-sm leading-tight font-bold">
					{m.tycoon_achievements_summary({
						count: formatCount(game.achievementIds.length, locale),
						total: formatCount(ACHIEVEMENTS.length, locale)
					})}
				</p>
				<p dir="auto" class="text-xs leading-tight font-semibold tabular-nums">
					{m.tycoon_achievements_boosts(boosts)}
				</p>
			</div>
		</div>
		<div
			class="relative mt-2 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-paper"
			role="progressbar"
			aria-label={m.tycoon_tab_achievements()}
			aria-valuemin="0"
			aria-valuemax={ACHIEVEMENTS.length}
			aria-valuenow={game.achievementIds.length}
		>
			<div
				class="tycoon-wall-progress h-full rounded-full bg-explosion-yellow"
				style:width="{percent}%"
			></div>
		</div>
	</div>

	<ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
		{#each ACHIEVEMENTS as achievement (achievement.id)}
			{@const unlocked = game.achievementIds.includes(achievement.id)}
			{@const hat = achievementHat(achievement.id)}
			<li
				class="tycoon-plaque relative flex items-start gap-2 overflow-hidden rounded-[10px_6px_12px_6px] border-3 border-ink px-3 py-2 {unlocked
					? 'bg-explosion-yellow'
					: 'bg-paper'}"
			>
				{#if unlocked && achievement.id === newest}
					<span class="tycoon-shine" aria-hidden="true"></span>
				{/if}
				<span
					class="relative grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink {unlocked
						? 'bg-paper'
						: 'bg-sand/60'}"
				>
					{#if unlocked}
						<IconTrophy class="size-4" aria-hidden="true" />
					{:else}
						<IconLock class="size-4 opacity-40" aria-hidden="true" />
					{/if}
				</span>
				<span class="flex min-w-0 flex-col">
					<span dir="auto" class="font-display text-sm leading-tight font-bold">
						{achievementName(achievement.id)}
					</span>
					<span dir="auto" class="text-xs leading-tight">
						{achievementDescription(achievement)}
					</span>
					<span dir="auto" class="text-xs leading-tight font-bold">
						{achievementReward(achievement.reward)}
					</span>
					{#if hat}
						<span dir="auto" class="text-xs leading-tight font-bold text-tie-red">
							{m.tycoon_ach_hat({ hat })}
						</span>
					{/if}
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.tycoon-plaque {
		content-visibility: auto;
		contain-intrinsic-size: auto 76px;
	}

	.tycoon-wall-progress {
		transition: width 400ms var(--ease-spring);
	}

	/* One glint travelling over the newest trophy */
	.tycoon-shine {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			115deg,
			transparent 35%,
			rgb(255 255 255 / 0.55) 48%,
			transparent 60%
		);
		transform: translateX(-130%);
		animation: tycoon-shine 3.6s 0.4s ease-in-out infinite;
	}

	@keyframes tycoon-shine {
		0%,
		55% {
			transform: translateX(-130%);
		}
		85%,
		100% {
			transform: translateX(130%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tycoon-shine {
			display: none;
		}

		.tycoon-wall-progress {
			transition: none;
		}
	}
</style>
