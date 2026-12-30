<!--
	The two moments around a night of Purr Pentagram where the player decides something: the pact
	before the first night, and between two nights the result of the last one with the charms on
	offer. It covers the play area as a scrolling layer, so it fits a small phone in either direction.
-->
<script lang="ts">
	import { litCount } from '#lib/game/purrpentagram/candles.js';
	import type { CharmId } from '#lib/game/purrpentagram/charms.js';
	import { PACTS, type PactId } from '#lib/game/purrpentagram/pacts.js';
	import { totalHearts } from '#lib/game/purrpentagram/state.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PurrPentagramGame } from '#lib/stores/purrPentagramGame.svelte.js';
	import { charmIcon, charmText } from './purrCharms.js';
	import IconFlame from '~icons/lucide/flame';
	import IconHeart from '~icons/lucide/heart';
	import IconMoon from '~icons/lucide/moon-star';
	import IconPlay from '~icons/lucide/play';
	import IconStar from '~icons/lucide/star';

	let { game, shownStars }: { game: PurrPentagramGame; shownStars: number } = $props();

	const PACT_TEXT: Record<PactId, { name: () => string; desc: () => string }> = {
		none: { name: m.purr_pact_none_name, desc: m.purr_pact_none_desc },
		mercy: { name: m.purr_pact_mercy_name, desc: m.purr_pact_mercy_desc },
		shadows: { name: m.purr_pact_shadows_name, desc: m.purr_pact_shadows_desc },
		plenty: { name: m.purr_pact_plenty_name, desc: m.purr_pact_plenty_desc }
	};
	const healed = $derived(game.state.mistakes === 0 && game.state.lives < game.state.maxLives);

	const pick = (charm: CharmId) => game.nextNight(charm);

	// Keyboard players land in the panel when it opens, so Tab goes straight to the charms
	let summary: HTMLDivElement | undefined = $state();
	$effect(() => summary?.focus());
</script>

<div
	class="absolute inset-0 z-20 flex overflow-y-auto rounded-[14px_8px_16px_10px] bg-ink/45 p-2 sm:p-4"
>
	{#if game.status === 'ready'}
		<div
			class="sticker pop-in m-auto flex w-full max-w-md flex-col items-center gap-3 p-4 text-center"
			style:--tilt="-1deg"
		>
			<p dir="auto" class="text-sm leading-snug font-semibold">{m.purr_ready_hint()}</p>
			{#if game.best !== null}
				<p class="text-sm font-semibold">{m.purr_best({ score: game.best })}</p>
			{/if}
			<fieldset class="w-full text-start">
				<legend class="mb-1 text-sm font-bold">{m.purr_pact_title()}</legend>
				<div class="grid gap-1.5 min-[420px]:grid-cols-2">
					{#each PACTS as pact (pact)}
						<label
							class="relative flex cursor-pointer items-start gap-2 rounded-md border-2 border-ink px-2 py-1.5 text-xs leading-tight has-focus-visible:outline-3 {game.pact ===
							pact
								? 'bg-explosion-yellow'
								: 'bg-paper'}"
						>
							<input
								type="radio"
								name="purr-pact"
								class="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
								checked={game.pact === pact}
								onchange={() => game.setPact(pact)}
							/>
							<span dir="auto">
								<strong class="block text-sm">{PACT_TEXT[pact].name()}</strong>
								{PACT_TEXT[pact].desc()}
							</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
				<IconPlay class="size-5" aria-hidden="true" />
				{m.purr_start()}
			</button>
		</div>
	{:else}
		<div
			class="sticker pop-in m-auto flex w-full max-w-lg flex-col outline-none items-center gap-2 p-3 text-center sm:p-4"
			style:--tilt="0.6deg"
			bind:this={summary}
			tabindex="-1"
			role="dialog"
			aria-labelledby="purr-night-over"
		>
			<h2 id="purr-night-over" dir="auto" class="flex items-center gap-2 text-2xl font-bold">
				<IconMoon class="size-6" aria-hidden="true" />
				{m.purr_night_over({ night: game.night })}
			</h2>
			<div
				class="flex items-center gap-2"
				role="img"
				aria-label={m.purr_stars_label({ count: game.stars })}
			>
				{#each [1, 2, 3] as n (n)}
					<IconStar
						class="size-9 transition-transform duration-300 {n <= shownStars
							? 'scale-100 text-ink [&_*]:fill-warning'
							: 'scale-75 text-ink/30'}"
						aria-hidden="true"
					/>
				{/each}
				<span class="ms-2 font-display text-3xl leading-none font-bold tabular-nums"
					>{game.score}</span
				>
			</div>
			<p class="flex items-center gap-4 text-sm font-bold">
				<span class="flex items-center gap-1" title={m.purr_stat_hearts()}>
					<IconHeart class="size-4 text-ink [&_*]:fill-tie-red" aria-hidden="true" />
					<span class="sr-only">{m.purr_stat_hearts()}</span>{totalHearts(game.state)}/15
				</span>
				<span class="flex items-center gap-1" title={m.purr_stat_candles()}>
					<IconFlame class="size-4 text-ink [&_*]:fill-explosion-yellow" aria-hidden="true" />
					<span class="sr-only">{m.purr_stat_candles()}</span>{litCount(game.state.candles)}/5
				</span>
				<span title={m.purr_stat_combo()}>
					<span class="sr-only">{m.purr_stat_combo()}</span>x{game.state.bestCombo}
				</span>
			</p>
			{#if healed}
				<p dir="auto" class="text-sm font-semibold text-tie-red">{m.purr_clean_night()}</p>
			{/if}
			<h3 dir="auto" class="mt-1 text-sm font-bold">{m.purr_charm_title()}</h3>
			<div class="grid w-full gap-2 min-[480px]:grid-cols-3">
				{#each game.offers as charm, i (charm)}
					{@const Icon = charmIcon(charm)}
					{@const text = charmText(charm)}
					<button
						type="button"
						class="pop-in flex items-center gap-2 rounded-[12px_6px_13px_8px] border-3 border-ink bg-sand p-2 text-start shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-y-0.5 hover:bg-explosion-yellow focus-visible:bg-explosion-yellow min-[480px]:flex-col min-[480px]:text-center"
						style:animation-delay="{120 + i * 90}ms"
						onclick={() => pick(charm)}
					>
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-[#4a2466] text-[#ffd45e]"
						>
							<Icon class="size-6" aria-hidden="true" />
						</span>
						<span class="min-w-0">
							<strong dir="auto" class="block leading-tight">{text.name}</strong>
							<span dir="auto" class="block text-xs leading-snug">{text.desc}</span>
						</span>
					</button>
				{/each}
			</div>
			<button type="button" class="btn-chunky mt-1 px-3 py-1 text-sm" onclick={() => game.endRun()}>
				{m.purr_end_run()}
			</button>
		</div>
	{/if}
</div>
