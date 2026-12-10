<!--
	The studio gauge at the top of Sondage Surge: your map share grows from the left in rally red,
	La Candidate's bloc from the right in navy, the undecided départements sit in between, and the
	needle marks the line an absolute majority has to cross. The gauge stays left to right in every
	language; only its caption follows the text direction.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { SIDE_COLOR } from '#lib/game/sondage/board.js';

	let {
		you,
		rival,
		total,
		needed
	}: {
		/** Départements held by each side, and in all */
		you: number;
		rival: number;
		total: number;
		/** Départements for an absolute majority */
		needed: number;
	} = $props();

	const percent = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);
	const youPercent = $derived(percent(you));
	const rivalPercent = $derived(percent(rival));
	const undecided = $derived(total - you - rival);
	/** The majority line, where it really sits on the gauge (middle before the first count) */
	const majorityPercent = $derived(total > 0 ? (needed / total) * 100 : 50);
	const youCalled = $derived(you >= needed);
	const rivalCalled = $derived(rival >= needed);
</script>

<div class="flex flex-col gap-1.5">
	<div dir="ltr" class="flex items-stretch justify-between gap-2">
		<span
			dir="auto"
			class="inline-flex items-center gap-1 rounded-[7px_4px_6px_5px] border-2 border-ink bg-tie-red px-1.5 py-0.5 text-[0.65rem] leading-none font-bold text-ink tabular-nums shadow-[1px_1px_0_var(--color-ink)] sm:text-xs"
		>
			<span class="size-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true"></span>
			{m.sondage_poll_you({ percent: youPercent })}
		</span>
		<span
			dir="auto"
			class="hidden items-center text-center text-[0.65rem] font-bold tracking-wider uppercase opacity-70 sm:flex"
		>
			{m.sondage_poll_title()}
		</span>
		<span
			dir="auto"
			class="inline-flex items-center gap-1 rounded-[6px_4px_7px_5px] border-2 border-ink bg-[#1f3a6e] px-1.5 py-0.5 text-[0.65rem] leading-none font-bold text-paper tabular-nums shadow-[1px_1px_0_var(--color-ink)] sm:text-xs"
		>
			{m.sondage_poll_rival({ percent: rivalPercent })}
			<span class="size-1.5 shrink-0 rounded-full bg-explosion-yellow" aria-hidden="true"></span>
		</span>
	</div>

	<div
		class="relative"
		dir="ltr"
		role="img"
		aria-label={m.sondage_poll_aria({ you, rival, undecided, needed })}
	>
		<div
			class="track relative flex h-6 overflow-hidden rounded-full border-3 border-ink bg-stage shadow-[inset_0_3px_6px_rgb(0_0_0/0.45)] sm:h-7"
		>
			<div
				class="fill relative h-full transition-[width] duration-500 motion-reduce:transition-none"
				class:won={youCalled}
				style:width="{(you / Math.max(1, total)) * 100}%"
				style:background={SIDE_COLOR.you}
			>
				<span class="candy absolute inset-0" aria-hidden="true"></span>
			</div>
			<div class="undecided relative h-full flex-1">
				<span class="hatch absolute inset-0" aria-hidden="true"></span>
			</div>
			<div
				class="fill relative h-full transition-[width] duration-500 motion-reduce:transition-none"
				class:won={rivalCalled}
				style:width="{(rival / Math.max(1, total)) * 100}%"
				style:background={SIDE_COLOR.rival}
			>
				<span class="candy absolute inset-0" aria-hidden="true"></span>
			</div>

			<!-- Studio scale: a tick every tenth, so the needle reads against something -->
			<span class="ticks pointer-events-none absolute inset-0" aria-hidden="true">
				{#each Array(11) as _, tick (tick)}
					<span class="tick absolute inset-y-0 w-px bg-white/25" style:left="{tick * 10}%"></span>
				{/each}
			</span>

			<span class="gloss pointer-events-none absolute inset-x-0 top-0 h-1/2" aria-hidden="true"
			></span>
		</div>

		<!-- The majority needle, with its little flag -->
		<span
			class="needle pointer-events-none absolute -top-1 -bottom-1 z-10 w-0.5 -translate-x-1/2 bg-explosion-yellow"
			style:left="{majorityPercent}%"
			aria-hidden="true"
		>
			<span
				class="absolute -top-0.5 left-1/2 size-2 -translate-x-1/2 rotate-45 border border-ink bg-explosion-yellow"
			></span>
		</span>
	</div>

	<p dir="auto" class="text-center text-[0.7rem] leading-none font-semibold">
		{m.sondage_poll_majority({ needed })}
	</p>
</div>

<style>
	.track {
		direction: ltr;
	}

	.undecided {
		background: #23334f;
	}

	.hatch {
		background:
			repeating-linear-gradient(135deg, rgb(232 225 188 / 0.28) 0 3px, transparent 3px 7px),
			linear-gradient(180deg, rgb(255 255 255 / 0.08), transparent 60%);
	}

	.candy {
		background: repeating-linear-gradient(
			115deg,
			rgb(255 255 255 / 0.22) 0 5px,
			transparent 5px 10px
		);
		animation: candy 4s linear infinite;
	}

	.fill.won {
		box-shadow: inset 0 0 0 2px var(--color-explosion-yellow);
	}

	.gloss {
		background: linear-gradient(180deg, rgb(255 255 255 / 0.35), transparent);
		border-radius: 999px 999px 0 0;
	}

	.needle {
		box-shadow: 0 0 6px var(--color-explosion-yellow);
	}

	@keyframes candy {
		to {
			background-position: 24px 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.candy {
			animation: none;
		}
	}
</style>
