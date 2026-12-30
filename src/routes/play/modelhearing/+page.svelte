<!-- A Senate hearing: Amodei wants Chinese models banned, Huang wants them all. Keep the dial in the compromise band. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import ModelhearingBench from '#lib/components/ModelhearingBench.svelte';
	import ModelhearingGavel from '#lib/components/ModelhearingGavel.svelte';
	import ModelhearingScene from '#lib/components/ModelhearingScene.svelte';
	import ModelhearingWitnessMic from '#lib/components/ModelhearingWitnessMic.svelte';
	import {
		answer,
		BAND_HIGH,
		BAND_LOW,
		BRIEFINGS,
		createHearing,
		filibuster,
		ROUNDS
	} from '#lib/game/modelhearing/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import IconBan from '~icons/lucide/ban';
	import IconKey from '~icons/lucide/key-round';
	import IconMicroscope from '~icons/lucide/microscope';
	import IconPause from '~icons/lucide/pause';
	import IconHourglass from '~icons/lucide/hourglass';
	import IconFolderOpen from '~icons/lucide/folder-open';
	import IconStar from '~icons/lucide/star';

	const KEY = ['modelhearing', 'score'] as const;
	const modeName = m.mode_modelhearing_name();

	let game = $state(createHearing(createRandom(randomSeed())));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let restartButton = $state<HTMLButtonElement>();

	// The actions vanish with the verdict card, so the keyboard lands on its way out
	$effect(() => {
		if (game.status !== 'playing') restartButton?.focus();
	});

	onMount(() => {
		best = highscores().get(KEY);
	});

	const witnessText = {
		safety: m.hearing_witness_safety,
		markets: m.hearing_witness_markets,
		partnership: m.hearing_witness_partnership,
		briefing: m.hearing_witness_briefing
	};
	const actionText = {
		ban: m.hearing_action_ban,
		access: m.hearing_action_access,
		investigate: m.hearing_action_investigate,
		hold: m.hearing_action_hold
	};
	const ACTION_LOOK = {
		ban: { icon: IconBan, tint: '#e5484d' },
		access: { icon: IconKey, tint: '#4fa8d8' },
		investigate: { icon: IconMicroscope, tint: '#8a5a9e' },
		hold: { icon: IconPause, tint: '#aeb4be' }
	};

	function choose(action: keyof typeof actionText) {
		if (game.status !== 'playing') return;
		const before = game.briefings;
		game = answer(game, action, createRandom(randomSeed()));
		if (game.briefings === before && action !== 'hold') return;
		if (game.status !== 'playing') {
			const result = highscores().submit(KEY, game.score);
			best = result.best;
			isNewBest = result.isNewBest;
		}
	}

	function restart() {
		game = createHearing(createRandom(randomSeed()));
		isNewBest = false;
	}
</script>

<GameShell title={modeName} score={game.score} {best}>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-3" data-playfield>
		<div class="hearing-frame sticker overflow-hidden p-1" style:--tilt="-0.8deg">
			<ModelhearingScene class="block w-full rounded-[4px_2px_5px_3px]" />
		</div>

		<p class="text-sm leading-snug" dir="auto">
			{m.hearing_goal({ low: BAND_LOW, high: BAND_HIGH })}
		</p>

		<!-- The hearing room: the committee, the witness stand and the bench -->
		<div
			class="hearing-hud relative overflow-hidden rounded-[16px_9px_18px_8px] border-3 border-ink px-3 pt-3 text-ink shadow-[4px_4px_0_var(--color-ink)]"
		>
			<div class="relative flex items-end justify-center gap-5">
				<div class="flex flex-col items-center gap-1">
					<img
						src="/assets/cameos/huang.svg"
						alt=""
						class="size-14 rounded-full border-3 border-ink bg-paper object-cover"
					/>
					<span class="rounded-full bg-paper/80 px-2 text-[0.6rem] leading-4 font-bold">
						{m.leader_huang_name()}
					</span>
				</div>
				<div class="flex flex-col items-center gap-1">
					<span class="grid size-16 place-items-center rounded-full border-3 border-ink bg-sand">
						<svg viewBox="-11 -31 22 37" class="size-9" aria-hidden="true" focusable="false">
							<ModelhearingWitnessMic />
						</svg>
					</span>
					<span
						class="rounded-full bg-explosion-yellow px-2 text-[0.6rem] leading-4 font-bold text-ink"
					>
						{m.hearing_round({ round: game.round + 1, total: ROUNDS })}
					</span>
				</div>
				<div class="flex flex-col items-center gap-1">
					<img
						src="/assets/cameos/amodei.svg"
						alt=""
						class="size-14 rounded-full border-3 border-ink bg-paper object-cover"
					/>
					<span class="rounded-full bg-paper/80 px-2 text-[0.6rem] leading-4 font-bold">
						{m.leader_amodei_name()}
					</span>
				</div>
			</div>
			<!-- the bench -->
			<div class="-mx-3 mt-2 border-y-3 border-ink">
				<ModelhearingBench class="block h-7 w-full" />
			</div>
			<div class="flex items-center justify-between gap-2 py-1.5 text-[0.65rem] font-bold">
				<span class="flex items-center gap-1" dir="auto">
					<IconFolderOpen class="size-3.5" aria-hidden="true" />
					{m.hearing_briefings({ count: game.briefings })} / {BRIEFINGS}
				</span>
				<span class="flex items-center gap-1" dir="auto">
					<IconStar class="size-3.5 text-explosion-yellow" aria-hidden="true" />
					{m.hearing_credibility({ value: Math.round(game.credibility) })}
				</span>
			</div>
		</div>

		<!-- The policy dial: where the room's mood sits, and the band that counts -->
		<div
			class="flex flex-col gap-1.5 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-3 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex items-center justify-between font-display text-xs font-bold tabular-nums">
				<span dir="auto">{m.hearing_policy({ value: Math.round(game.policy) })}</span>
				<span class="opacity-70" dir="auto">
					{m.hearing_goal_band({ low: BAND_LOW, high: BAND_HIGH })}
				</span>
			</div>
			<div
				class="relative h-6 overflow-hidden rounded-md border-2 border-ink bg-sand"
				role="meter"
				aria-label={m.hearing_policy({ value: Math.round(game.policy) })}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(game.policy)}
			>
				<!-- ticks -->
				{#each Array.from({ length: 9 }, (_, index) => index + 1) as tick (tick)}
					<span class="absolute inset-y-1 w-px bg-ink/15" style:left="{tick * 10}%"></span>
				{/each}
				<div
					class="absolute inset-y-0 border-x-2 border-ink/50 bg-khaki/60"
					style:left="{BAND_LOW}%"
					style:width="{BAND_HIGH - BAND_LOW}%"
				></div>
				<!-- the needle -->
				<div
					class="absolute -top-0.5 -bottom-0.5 w-1 -translate-x-1/2 bg-ink transition-[left]"
					style:left="{game.policy}%"
				></div>
				<span
					class="absolute -top-1 size-3 -translate-x-1/2 rotate-45 border border-ink bg-tie-red"
					style:left="{game.policy}%"
					aria-hidden="true"
				></span>
			</div>
			<div class="flex justify-between text-[0.6rem] font-bold tabular-nums opacity-60">
				<span>0</span>
				<span>50</span>
				<span>100</span>
			</div>
		</div>

		{#if game.status === 'playing' && game.event}
			<!-- What the witness says -->
			<div class="flex items-start gap-2">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-full border-3 border-ink bg-sand"
					aria-hidden="true"
				>
					<svg viewBox="-11 -31 22 37" class="size-7" focusable="false">
						<ModelhearingWitnessMic />
					</svg>
				</span>
				<div
					class="relative flex-1 rounded-[14px_10px_14px_4px] border-3 border-ink bg-paper px-4 py-3 shadow-[3px_3px_0_var(--color-ink)]"
				>
					<p class="text-lg leading-snug font-bold" dir="auto" aria-live="polite">
						{witnessText[game.event.line as keyof typeof witnessText]?.() ?? game.event.line}
					</p>
				</div>
			</div>

			<!-- What the committee does about it -->
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each Object.keys(actionText) as action (action)}
					{@const look = ACTION_LOOK[action as keyof typeof ACTION_LOOK]}
					{@const ActionIcon = look.icon}
					<button
						type="button"
						class="btn-chunky flex flex-col items-center gap-1 bg-paper px-2 py-2 text-xs {action ===
						'hold'
							? 'opacity-70'
							: ''}"
						disabled={action !== 'hold' && game.briefings <= 0}
						onclick={() => choose(action as keyof typeof actionText)}
					>
						<span
							class="grid size-8 place-items-center rounded-full border-2 border-ink"
							style:background={look.tint}
							aria-hidden="true"
						>
							<ActionIcon class="size-4.5 text-paper" />
						</span>
						{actionText[action as keyof typeof actionText]()}
					</button>
				{/each}
			</div>

			<div class="flex items-center justify-between gap-2">
				{#if game.spyRevealed}
					<p class="text-sm font-bold text-tie-red" dir="auto">{m.hearing_spy()}</p>
				{:else}
					<span></span>
				{/if}
				<button
					type="button"
					class="btn-chunky flex min-h-8 items-center gap-1 bg-khaki px-2 py-1 text-xs"
					disabled={game.filibusters <= 0}
					onclick={() => (game = filibuster(game, createRandom(randomSeed())))}
				>
					<IconHourglass class="size-3.5" aria-hidden="true" />
					{m.hearing_filibuster({ count: game.filibusters })}
				</button>
			</div>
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
						<svg
							viewBox="-24 -26 52 34"
							class="result-gavel size-10"
							aria-hidden="true"
							focusable="false"
						>
							<ModelhearingGavel />
						</svg>
					</span>
					<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
						{game.status === 'won' ? m.hearing_result_win() : m.hearing_result_lose()}
					</h2>
				</div>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button
					bind:this={restartButton}
					type="button"
					class="btn-chunky bg-explosion-yellow px-4 py-2"
					onclick={restart}
				>
					{m.alignment_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>

<style>
	/* The hearing room HUD: warm paper wall with the pendant lamp's glow at the top */
	.hearing-hud {
		background:
			radial-gradient(
				120% 90% at 50% 0%,
				color-mix(in srgb, var(--color-explosion-yellow) 26%, transparent),
				transparent 70%
			),
			linear-gradient(180deg, var(--color-paper), var(--color-sand));
	}

	/* The panorama is decoration: on a short screen the game gets the room instead */
	@media (max-height: 720px) {
		.hearing-frame {
			display: none;
		}
	}

	/* The committee's gavel knocks once when the verdict card opens */
	.result-gavel {
		transform-origin: 50% 80%;
		animation: gavel-knock 700ms var(--ease-spring) 150ms both;
	}

	@keyframes gavel-knock {
		0% {
			rotate: 0deg;
		}
		30% {
			rotate: -16deg;
		}
		55% {
			rotate: 7deg;
		}
		75% {
			rotate: -3deg;
		}
		100% {
			rotate: 0deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.result-gavel {
			animation: none;
		}
	}
</style>
