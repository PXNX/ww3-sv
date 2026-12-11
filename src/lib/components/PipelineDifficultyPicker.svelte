<!--
	Difficulty choice before a Pipeline Panic game, drawn as three control-room console plates:
	hazard tape, corner screws, a status lamp and a pressure gauge that shivers on the selected
	level. The selected choice is highlighted and focused.
-->
<script lang="ts" module>
	import type { Difficulty } from '#lib/game/pipeline/pipelineStep.js';
	import { m } from '#lib/paraglide/messages.js';

	export const LEVEL_NAMES: Record<Difficulty, () => string> = {
		easy: m.pipeline_difficulty_easy,
		normal: m.pipeline_difficulty_normal,
		hard: m.pipeline_difficulty_hard
	};
</script>

<script lang="ts">
	import { DIFFICULTIES, DIFFICULTY_CONFIG } from '#lib/game/pipeline/pipelineStep.js';
	import { highscores } from '#lib/services/highscore.js';
	import PipelineGauge from './PipelineGauge.svelte';
	import IconGrid from '~icons/lucide/grid-3x3';
	import IconTrophy from '~icons/lucide/trophy';

	let {
		selected,
		onpick,
		reducedMotion = false
	}: {
		selected: Difficulty;
		onpick: (level: Difficulty) => void;
		reducedMotion?: boolean;
	} = $props();

	const focusSelected = (element: HTMLElement) => element.focus();
	/** Corner screws of a console plate: [vertical, horizontal] utility pairs */
	const SCREWS: [string, string][] = [
		['top-3', 'left-1.5'],
		['top-3', 'right-1.5'],
		['bottom-1.5', 'left-1.5'],
		['bottom-1.5', 'right-1.5']
	];
</script>

<section class="flex flex-col gap-4" aria-labelledby="pipeline-difficulty">
	<p class="leading-snug">{m.mode_pipeline_description()}</p>
	<h2 id="pipeline-difficulty" class="text-2xl font-bold">{m.pipeline_choose_difficulty()}</h2>
	<ul class="grid gap-4 sm:grid-cols-3">
		{#each DIFFICULTIES as level (level)}
			{@const config = DIFFICULTY_CONFIG[level]}
			{@const bestScore = highscores().get(['pipeline', level, 'score'])}
			{@const live = level === selected}
			<li class="flex">
				<button
					type="button"
					class="group relative flex w-full flex-col items-start gap-1 overflow-hidden rounded-[12px_7px_14px_9px] border-3 border-ink p-4 pt-5 text-start shadow-[4px_4px_0_var(--color-ink)] transition-[translate,box-shadow] duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 active:translate-y-0.5 active:shadow-[2px_2px_0_var(--color-ink)] {live
						? 'bg-explosion-yellow text-stage focus-visible:outline-ink'
						: 'bg-banner-slate text-white hover:-translate-y-1 focus-visible:outline-explosion-yellow'}"
					aria-current={live ? 'true' : undefined}
					onclick={() => onpick(level)}
					{@attach (element) => {
						if (live) focusSelected(element);
					}}
				>
					<!-- Hazard tape along the top edge of the plate -->
					<span
						class="absolute inset-x-0 top-0 h-2 border-b-2 border-ink"
						style:background="repeating-linear-gradient(115deg, var(--color-mustard) 0 8px,
						var(--color-ink) 8px 16px)"
						aria-hidden="true"
					></span>
					<!-- Corner screws -->
					{#each SCREWS as [v, h] (v + h)}
						<span
							class="absolute {v} {h} size-2 rounded-full border-2 border-ink bg-sky"
							aria-hidden="true"
						></span>
					{/each}

					<span class="flex w-full items-center justify-between gap-2 pe-1">
						<span class="font-display text-2xl leading-none font-bold">{LEVEL_NAMES[level]()}</span>
						<span
							class="size-3 shrink-0 rounded-full border-2 border-ink {live
								? 'bg-tie-red'
								: 'bg-ink/25'}"
							class:lamp-live={live && !reducedMotion}
							aria-hidden="true"
						></span>
					</span>
					<span class="flex w-full items-center justify-between gap-2">
						<span class="flex items-center gap-1.5 text-sm font-semibold" dir="ltr">
							<IconGrid class="size-4" aria-hidden="true" />
							{config.size}×{config.size}
						</span>
						<PipelineGauge
							value={(config.size - 4) / 4}
							active={live}
							{reducedMotion}
							class="size-8 shrink-0 opacity-90 drop-shadow-[1px_1px_0_var(--color-ink)]"
						/>
					</span>
					{#if bestScore !== null}
						<span class="flex items-center gap-1.5 text-sm font-bold">
							<IconTrophy class="size-4" aria-hidden="true" />
							{m.minefield_best_score({ score: bestScore })}
						</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</section>

<style>
	.lamp-live {
		animation: lamp-pulse 1.4s ease-in-out infinite;
	}

	@keyframes lamp-pulse {
		0%,
		100% {
			opacity: 1;
			box-shadow: 0 0 0 0 rgb(229 72 77 / 0.6);
		}
		50% {
			opacity: 0.65;
			box-shadow: 0 0 0 5px rgb(229 72 77 / 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp-live {
			animation: none;
		}
	}
</style>
