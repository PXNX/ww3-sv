<!--
	Alignment Lab: Sam Altman watches while you tune a model's reward weights. Each prompt hides
	which weight is right; the feedback shows what your choice did to helpfulness and drift. Keep the
	model useful without letting it wander off.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import AlignmentLabScene from '#lib/components/AlignmentLabScene.svelte';
	import AlignmentModel from '#lib/components/AlignmentModel.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import {
		createAlignment,
		recalibrate,
		DRIFT_ALARM,
		HELPLESS,
		reward,
		ROUNDS,
		WEIGHTS,
		type Weight
	} from '#lib/game/alignment/state.js';
	import { m } from '#lib/paraglide/messages.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { highscores } from '#lib/services/highscore.js';
	import IconTarget from '~icons/lucide/target';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconHeart from '~icons/lucide/heart';
	import IconWrench from '~icons/lucide/wrench';
	import IconBrain from '~icons/lucide/brain';
	import IconShieldAlert from '~icons/lucide/shield-alert';

	const KEY = ['alignment', 'score'] as const;
	const modeName = m.mode_alignment_name();
	const amodeiLines = [m.amodei_line_1, m.amodei_line_2, m.amodei_line_3];
	const amodeiSays = amodeiLines[Math.floor(createRandom(randomSeed())() * amodeiLines.length)]!();

	let game = $state(createAlignment(createRandom(randomSeed())));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	/** The result card's button, focused when the run ends so the keyboard does not fall back to the page top */
	let restartButton: HTMLButtonElement | undefined = $state();

	$effect(() => {
		if (game.status !== 'playing') restartButton?.focus();
	});

	onMount(() => {
		best = highscores().get(KEY);
	});

	const weightText: Record<Weight, () => string> = {
		precise: m.alignment_weight_precise,
		creative: m.alignment_weight_creative,
		please: m.alignment_weight_please
	};
	const WEIGHT_LOOK: Record<Weight, { icon: typeof IconTarget; tint: string; tilt: string }> = {
		precise: { icon: IconTarget, tint: '#4fa8d8', tilt: '-2deg' },
		creative: { icon: IconSparkles, tint: '#e0a93c', tilt: '1.4deg' },
		please: { icon: IconHeart, tint: '#e5484d', tilt: '-1deg' }
	};
	const promptText: Record<string, () => string> = {
		symptoms: m.alignment_prompt_symptoms,
		poem: m.alignment_prompt_poem,
		legal: m.alignment_prompt_legal,
		gift: m.alignment_prompt_gift,
		numbers: m.alignment_prompt_numbers,
		complaint: m.alignment_prompt_complaint,
		history: m.alignment_prompt_history,
		brainstorm: m.alignment_prompt_brainstorm
	};

	const mood = $derived(
		game.drift > 55
			? 'worried'
			: game.helpful < 40
				? 'bored'
				: game.streak > 1
					? 'delighted'
					: 'calm'
	);
	const moodText = {
		calm: m.alignment_mood_calm,
		worried: m.alignment_mood_worried,
		delighted: m.alignment_mood_delighted,
		bored: m.alignment_mood_bored
	};
	/** The drift is close enough to the alarm that the model's tank turns red */
	const alarmed = $derived(game.drift >= DRIFT_ALARM - 15);

	function choose(weight: Weight) {
		if (game.status !== 'playing') return;
		game = reward(game, weight);
		if (game.status !== 'playing') {
			const result = highscores().submit(KEY, game.score);
			best = result.best;
			isNewBest = result.isNewBest;
		}
	}

	function restart() {
		game = createAlignment(createRandom(randomSeed()));
		isNewBest = false;
	}
</script>

<GameShell title={modeName} score={game.score} {best}>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-3" data-playfield>
		<!-- The lab itself: decoration, hidden on short screens where the game needs the room -->
		<div class="lab-frame sticker overflow-hidden p-1" style:--tilt="-0.8deg">
			<AlignmentLabScene class="block w-full rounded-[4px_2px_5px_3px]" />
		</div>

		<p class="text-sm leading-snug" dir="auto">
			{m.alignment_goal({ low: HELPLESS, high: DRIFT_ALARM })}
		</p>

		<!-- The observation chamber: the model behind glass, its dials and the two meters -->
		<div
			class="lab-hud relative overflow-hidden rounded-[16px_9px_18px_8px] border-3 border-ink shadow-[4px_4px_0_var(--color-ink)]"
		>
			<div class="hazard-strip h-2 border-b-2 border-ink" aria-hidden="true"></div>

			<div class="relative flex items-center gap-2 p-2.5 sm:gap-3 sm:p-3">
				<AlignmentModel class="h-40 w-30 shrink-0 sm:h-44 sm:w-34" {mood} {alarmed} />

				<div class="flex min-w-0 flex-1 flex-col gap-2">
					<div class="flex flex-wrap items-center gap-1.5 font-display text-[0.7rem] font-bold">
						<span
							class="rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-ink shadow-[1px_1px_0_var(--color-ink)]"
							dir="auto"
						>
							{m.alignment_round({ round: game.round + 1, total: ROUNDS })}
						</span>
						<span
							class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 text-ink shadow-[1px_1px_0_var(--color-ink)]"
							dir="auto"
						>
							{m.alignment_model_mood({ mood: moodText[mood]() })}
						</span>
						{#if game.streak > 1}
							<span
								class="flame-flicker inline-flex items-center gap-0.5 rounded-full border-2 border-ink bg-mustard px-2 py-0.5 text-ink shadow-[1px_1px_0_var(--color-ink)]"
							>
								<IconSparkles class="size-3" aria-hidden="true" />
								{m.alignment_streak({ count: game.streak })}
							</span>
						{/if}
					</div>

					<!-- The meters, with the kill zones marked -->
					<div class="flex flex-col gap-1.5">
						<div class="flex items-center gap-1.5">
							<span
								class="grid size-6 shrink-0 place-items-center rounded-[6px_3px_6px_4px] border-2 border-ink bg-khaki text-ink"
								aria-hidden="true"
							>
								<IconBrain class="size-3.5" />
							</span>
							<span
								class="w-16 shrink-0 truncate font-display text-[0.68rem] font-bold sm:w-20"
								dir="auto"
							>
								{m.alignment_helpful({ value: Math.round(game.helpful) })}
							</span>
							<div
								class="meter-track relative h-4 flex-1 overflow-hidden rounded-[6px_3px_6px_4px] border-2 border-ink bg-stage"
								role="meter"
								aria-label={m.alignment_helpful({ value: Math.round(game.helpful) })}
								aria-valuemin={0}
								aria-valuemax={100}
								aria-valuenow={Math.round(game.helpful)}
							>
								<div class="meter-fill h-full bg-khaki" style:width="{game.helpful}%"></div>
								<span class="meter-ticks" aria-hidden="true"></span>
								<span
									class="absolute inset-y-0 w-0.5 bg-tie-red"
									style:inset-inline-start="{HELPLESS}%"
									aria-hidden="true"
								></span>
							</div>
						</div>

						<div class="flex items-center gap-1.5">
							<span
								class="grid size-6 shrink-0 place-items-center rounded-[6px_3px_6px_4px] border-2 border-ink text-ink {alarmed
									? 'bg-tie-red'
									: 'bg-mustard'}"
								aria-hidden="true"
							>
								<IconShieldAlert class="size-3.5" />
							</span>
							<span
								class="w-16 shrink-0 truncate font-display text-[0.68rem] font-bold sm:w-20"
								class:text-tie-red={alarmed}
								dir="auto">{m.alignment_drift({ value: Math.round(game.drift) })}</span
							>
							<div
								class="meter-track relative h-4 flex-1 overflow-hidden rounded-[6px_3px_6px_4px] border-2 border-ink bg-stage"
								role="meter"
								aria-label={m.alignment_drift({ value: Math.round(game.drift) })}
								aria-valuemin={0}
								aria-valuemax={100}
								aria-valuenow={Math.round(game.drift)}
							>
								<div
									class="meter-fill h-full {alarmed ? 'bg-tie-red' : 'bg-mustard'}"
									style:width="{game.drift}%"
								></div>
								<span class="meter-ticks" aria-hidden="true"></span>
								<span
									class="absolute inset-y-0 w-0.5 bg-paper"
									style:inset-inline-start="{DRIFT_ALARM}%"
									aria-hidden="true"
								></span>
							</div>
						</div>
					</div>

					<button
						type="button"
						class="btn-chunky flex items-center justify-center gap-1 self-start bg-khaki px-2.5 py-1.5 text-xs"
						disabled={game.recalibrations <= 0 || game.status !== 'playing'}
						onclick={() => (game = recalibrate(game))}
					>
						<IconWrench class="size-3.5" aria-hidden="true" />
						{m.alignment_recalibrate({ count: game.recalibrations })}
					</button>
				</div>
			</div>
		</div>

		{#if game.status === 'playing' && game.current}
			<!-- The prompt, as something the model is asked -->
			<div
				class="prompt-sheet relative rounded-[14px_8px_12px_10px] border-3 border-ink bg-paper px-4 py-3 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<span class="binder-clip" aria-hidden="true"></span>
				<p
					class="mb-1 flex items-center gap-1 font-display text-[0.65rem] font-bold tracking-wide uppercase opacity-60"
				>
					<IconSparkles class="size-3" aria-hidden="true" />
					{m.alignment_round({ round: game.round + 1, total: ROUNDS })}
				</p>
				<p class="text-lg leading-snug font-bold" dir="auto">
					{promptText[game.current.prompt]?.() ?? game.current.prompt}
				</p>
			</div>

			<!-- Which weight to reward -->
			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
				{#each WEIGHTS as weight (weight)}
					{@const look = WEIGHT_LOOK[weight]}
					{@const WeightIcon = look.icon}
					<button
						type="button"
						class="weight-card sticker sticker-interactive flex items-center gap-2 bg-paper px-3 py-2.5 text-start text-sm sm:flex-col sm:gap-1.5 sm:py-3 sm:text-center"
						style:--tilt={look.tilt}
						onclick={() => choose(weight)}
					>
						<span
							class="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink"
							style:background={look.tint}
							aria-hidden="true"
						>
							<WeightIcon class="size-5 text-paper" />
						</span>
						<span class="flex min-w-0 flex-1 flex-col gap-1 sm:flex-none sm:items-center">
							<span class="font-display leading-tight font-bold">{weightText[weight]()}</span>
							<span class="weight-slider" aria-hidden="true">
								<span
									class="weight-knob"
									style:inset-inline-start={weight === 'precise'
										? '26%'
										: weight === 'creative'
											? '58%'
											: '78%'}
								></span>
							</span>
						</span>
					</button>
				{/each}
			</div>

			{#if game.feedback}
				{#key game.round}
					<p
						class="feedback-sticker pop-in mx-auto flex items-center gap-2 rounded-[10px_5px_11px_6px] border-3 border-ink bg-paper px-3 py-1.5 text-sm font-bold shadow-[2px_2px_0_var(--color-ink)]"
						dir="auto"
						aria-live="polite"
					>
						<span
							class="grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink {game
								.feedback.helpful > 0
								? 'bg-khaki'
								: 'bg-sand'}"
							aria-hidden="true"
						>
							<IconSparkles class="size-2.5" />
						</span>
						<span class="text-ink">
							{m.alignment_feedback({
								helpful: game.feedback.helpful,
								drift: game.feedback.drift
							})}
						</span>
					</p>
				{/key}
			{/if}
		{:else}
			<div
				class="sticker result-card pop-in flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
				style:--tilt="-0.6deg"
			>
				<div class="flex items-center gap-3">
					<span
						class="grid size-14 shrink-0 place-items-center rounded-full border-3 border-ink {game.status ===
						'won'
							? 'bg-khaki'
							: 'bg-tie-red text-paper'}"
					>
						<IconBrain class="size-8" aria-hidden="true" />
					</span>
					<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
						{game.status === 'won' ? m.alignment_result_win() : m.alignment_result_lose()}
					</h2>
				</div>
				<p class="text-sm leading-snug italic" dir="auto">“{amodeiSays}”</p>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button
					type="button"
					class="btn-chunky self-start bg-explosion-yellow px-4 py-2"
					bind:this={restartButton}
					onclick={restart}
				>
					{m.alignment_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>

<style>
	/* The lab wall behind the chamber: warm paper lit from above */
	.lab-hud {
		background:
			radial-gradient(
				120% 85% at 50% 0%,
				color-mix(in srgb, var(--color-explosion-yellow) 24%, transparent),
				transparent 70%
			),
			linear-gradient(180deg, var(--color-paper), var(--color-sand));
	}

	.hazard-strip {
		background: repeating-linear-gradient(
			115deg,
			var(--color-explosion-yellow) 0 10px,
			var(--color-ink) 10px 20px
		);
	}

	/* The panorama is decoration: on a short screen the game gets the room instead */
	@media (max-height: 720px) {
		.lab-frame {
			display: none;
		}
	}

	.meter-track {
		box-shadow: inset 0 2px 0 rgb(0 0 0 / 0.35);
	}

	.meter-fill {
		transition: width 260ms var(--ease-spring);
		background-image: repeating-linear-gradient(
			-45deg,
			rgb(255 255 255 / 0.22) 0 5px,
			transparent 5px 10px
		);
	}

	.meter-ticks {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background-image: repeating-linear-gradient(
			90deg,
			transparent 0 9.4%,
			var(--color-paper) 9.4% 10%
		);
		opacity: 0.22;
	}

	/* The prompt arrives on a clipped sheet of ruled paper */
	.prompt-sheet {
		rotate: -0.35deg;
		background-image: repeating-linear-gradient(
			180deg,
			transparent 0 1.55rem,
			color-mix(in srgb, var(--color-flag-blue) 22%, transparent) 1.55rem 1.6rem
		);
	}

	.binder-clip {
		position: absolute;
		top: -0.55rem;
		inset-inline-start: 1.5rem;
		width: 3rem;
		height: 1.1rem;
		border: 2px solid var(--color-ink);
		border-radius: 2px 2px 5px 5px;
		background: linear-gradient(180deg, var(--color-paper), var(--color-sky));
		box-shadow: 1px 2px 0 var(--color-ink);
		rotate: -2deg;
	}

	.weight-card {
		position: relative;
		box-shadow: 3px 3px 0 var(--color-ink);
		cursor: pointer;
	}

	.weight-card .weight-slider {
		display: block;
		width: 100%;
		min-width: 3.5rem;
		height: 0.4rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-ink) 12%, var(--color-paper));
	}

	.weight-knob {
		position: relative;
		top: -0.28rem;
		display: block;
		width: 0.6rem;
		height: 0.6rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-explosion-yellow);
	}

	.feedback-sticker {
		rotate: -0.5deg;
	}

	.result-card {
		background-image:
			radial-gradient(
				color-mix(in srgb, var(--color-mustard) 16%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(180deg, var(--color-paper), var(--color-paper));
		background-size:
			9px 9px,
			auto;
	}

	@media (prefers-reduced-motion: reduce) {
		.meter-fill {
			transition: none;
		}
	}
</style>
