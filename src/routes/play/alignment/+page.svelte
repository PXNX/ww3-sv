<!--
	Alignment Lab: Sam Altman watches while you tune a model's reward weights. Each prompt hides
	which weight is right; the feedback shows what your choice did to helpfulness and drift. Keep the
	model useful without letting it wander off.
-->
<script lang="ts">
	import { onMount } from 'svelte';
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

	onMount(() => {
		best = highscores().get(KEY);
	});

	const weightText: Record<Weight, () => string> = {
		precise: m.alignment_weight_precise,
		creative: m.alignment_weight_creative,
		please: m.alignment_weight_please
	};
	const WEIGHT_LOOK: Record<Weight, { icon: typeof IconTarget; tint: string }> = {
		precise: { icon: IconTarget, tint: '#4fa8d8' },
		creative: { icon: IconSparkles, tint: '#e0a93c' },
		please: { icon: IconHeart, tint: '#e5484d' }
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
	/** The model's colour: calm blue, alarmed red once the drift runs high */
	const moodColour = $derived(
		game.drift >= DRIFT_ALARM - 15 ? '#f2a0a0' : mood === 'delighted' ? '#c8ecb0' : '#bfe8ff'
	);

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
	<section class="mx-auto flex w-full max-w-xl flex-col gap-3">
		<p class="text-sm leading-snug" dir="auto">
			{m.alignment_goal({ low: HELPLESS, high: DRIFT_ALARM })}
		</p>

		<!-- The lab: the model in its tank, and the two meters on the wall -->
		<div
			class="relative overflow-hidden rounded-[16px_9px_18px_8px] border-3 border-ink bg-[linear-gradient(160deg,#1b2a3a,#2c4356_55%,#3d5a6e)] p-3 shadow-[4px_4px_0_var(--color-ink)]"
		>
			<!-- scan lines -->
			<div
				class="pointer-events-none absolute inset-0 opacity-20 [background:repeating-linear-gradient(0deg,transparent_0_3px,#ffffff_3px_4px)]"
				aria-hidden="true"
			></div>

			<div class="relative flex items-center gap-3">
				<!-- The model -->
				<svg viewBox="0 0 120 132" class="h-32 w-32 shrink-0 sm:h-36 sm:w-36" aria-hidden="true">
					<circle cx="60" cy="62" r="52" fill={moodColour} opacity="0.18" />
					<!-- antenna: the drift alarm -->
					<line x1="60" y1="18" x2="60" y2="30" stroke="#111" stroke-width="3" />
					<circle
						cx="60"
						cy="14"
						r="5.5"
						fill={game.drift >= DRIFT_ALARM - 15 ? '#e5484d' : '#7ff0a0'}
						stroke="#111"
						stroke-width="2.5"
					/>
					<!-- head -->
					<rect
						x="24"
						y="30"
						width="72"
						height="56"
						rx="18"
						fill={moodColour}
						stroke="#111"
						stroke-width="3"
					/>
					<!-- eyes -->
					<circle cx="44" cy="54" r="6" fill="#111" />
					<circle cx="76" cy="54" r="6" fill="#111" />
					<circle cx="46" cy="52" r="2" fill="#fff" />
					<circle cx="78" cy="52" r="2" fill="#fff" />
					<!-- cheeks -->
					<circle cx="36" cy="66" r="4" fill="#f0a0c0" opacity="0.8" />
					<circle cx="84" cy="66" r="4" fill="#f0a0c0" opacity="0.8" />
					<!-- the mouth tells the mood -->
					{#if mood === 'delighted'}
						<path d="M44 68 Q60 84 76 68" fill="#111" stroke="#111" stroke-width="3" />
					{:else if mood === 'worried'}
						<path d="M46 76 Q60 64 74 76" fill="none" stroke="#111" stroke-width="3" />
					{:else if mood === 'bored'}
						<path d="M46 74 L74 74" fill="none" stroke="#111" stroke-width="3" />
					{:else}
						<path d="M46 72 Q60 78 74 72" fill="none" stroke="#111" stroke-width="3" />
					{/if}
					<!-- body -->
					<rect
						x="38"
						y="90"
						width="44"
						height="26"
						rx="9"
						fill="#7dd3fc"
						stroke="#111"
						stroke-width="3"
					/>
					<rect x="50" y="96" width="20" height="10" rx="3" fill="#1b2a3a" />
					<circle cx="56" cy="101" r="2" fill="#7ff0a0" />
					<circle cx="64" cy="101" r="2" fill="#ffce48" />
					<!-- legs -->
					<rect
						x="46"
						y="116"
						width="9"
						height="12"
						rx="3"
						fill="#4a4f5a"
						stroke="#111"
						stroke-width="2"
					/>
					<rect
						x="65"
						y="116"
						width="9"
						height="12"
						rx="3"
						fill="#4a4f5a"
						stroke="#111"
						stroke-width="2"
					/>
				</svg>

				<div class="flex min-w-0 flex-1 flex-col gap-2">
					<div
						class="flex flex-wrap items-center gap-1.5 font-display text-xs font-bold text-paper"
					>
						<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 text-ink" dir="auto">
							{m.alignment_round({ round: game.round + 1, total: ROUNDS })}
						</span>
						<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 text-ink" dir="auto">
							{m.alignment_model_mood({ mood: moodText[mood]() })}
						</span>
						{#if game.streak > 1}
							<span
								class="rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-ink"
							>
								{m.alignment_streak({ count: game.streak })}
							</span>
						{/if}
					</div>

					<!-- The meters, with the kill zones marked -->
					<div class="flex flex-col gap-1.5">
						<div class="flex items-center gap-2 text-[0.7rem] font-bold text-paper">
							<IconBrain class="size-4 shrink-0" aria-hidden="true" />
							<span class="w-24 shrink-0 truncate" dir="auto"
								>{m.alignment_helpful({ value: Math.round(game.helpful) })}</span
							>
							<div
								class="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/40"
							>
								<div class="h-full bg-khaki" style:width="{game.helpful}%"></div>
								<span class="absolute inset-y-0 w-0.5 bg-tie-red" style:left="{HELPLESS}%"></span>
							</div>
						</div>
						<div class="flex items-center gap-2 text-[0.7rem] font-bold text-paper">
							<IconShieldAlert class="size-4 shrink-0" aria-hidden="true" />
							<span
								class="w-24 shrink-0 truncate"
								class:text-tie-red={game.drift >= DRIFT_ALARM - 15}
								dir="auto">{m.alignment_drift({ value: Math.round(game.drift) })}</span
							>
							<div
								class="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/40"
							>
								<div
									class="h-full {game.drift >= DRIFT_ALARM - 15 ? 'bg-tie-red' : 'bg-mustard'}"
									style:width="{game.drift}%"
								></div>
								<span class="absolute inset-y-0 w-0.5 bg-paper" style:left="{DRIFT_ALARM}%"></span>
							</div>
						</div>
					</div>

					<button
						type="button"
						class="btn-chunky flex items-center justify-center gap-1 self-start bg-khaki px-2 py-1 text-xs"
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
				class="relative rounded-[14px_8px_12px_10px] border-3 border-ink bg-paper px-4 py-3 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<p class="mb-1 font-display text-[0.65rem] font-bold tracking-wide uppercase opacity-60">
					{m.alignment_round({ round: game.round + 1, total: ROUNDS })}
				</p>
				<p class="text-lg leading-snug font-bold" dir="auto">
					{promptText[game.current.prompt]?.() ?? game.current.prompt}
				</p>
			</div>

			<!-- Which weight to reward -->
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
				{#each WEIGHTS as weight (weight)}
					{@const look = WEIGHT_LOOK[weight]}
					{@const WeightIcon = look.icon}
					<button
						type="button"
						class="btn-chunky flex items-center gap-2 bg-paper px-3 py-2.5 text-sm sm:flex-col sm:gap-1 sm:py-3 sm:text-center"
						onclick={() => choose(weight)}
					>
						<span
							class="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink"
							style:background={look.tint}
							aria-hidden="true"
						>
							<WeightIcon class="size-5" />
						</span>
						{weightText[weight]()}
					</button>
				{/each}
			</div>

			{#if game.feedback}
				<p
					class="flex items-center justify-center gap-2 text-center text-sm font-bold tabular-nums"
					dir="auto"
					aria-live="polite"
				>
					<span class="text-khaki">
						{m.alignment_feedback({
							helpful: game.feedback.helpful,
							drift: game.feedback.drift
						})}
					</span>
				</p>
			{/if}
		{:else}
			<div
				class="sticker flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
			>
				<div class="flex items-center gap-3">
					<span
						class="grid size-14 place-items-center rounded-full border-3 border-ink {game.status ===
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
				<p class="text-sm leading-snug italic" dir="auto">{amodeiSays}</p>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button type="button" class="btn-chunky bg-explosion-yellow px-4 py-2" onclick={restart}>
					{m.alignment_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>
