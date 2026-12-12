<!--
	Petrobras playfield: the two fronts as a pair of scenes - the boardroom with its long table,
	suits, takeover shark and vulture, and the society feed as a glowing phone under the algorithm's
	eye - each with its tension meter, the round ticker above them, the problem on the front in play
	with its clock and a spotlight on the algorithm's round, the two calls, and the fixed-step loop.
	Behind it all lies the Atlantic: the Rio shoreline on the horizon, a rig silhouette and the slow
	swell. The overlays stay: the start card with the offshore rig, the pause card with the
	boardroom briefing, the verdict toast, the quiet note about the ignored front, the red flash for
	a lost point and the stamp on a settled prompt. The playfield stays left to right and never
	scrolls. Reduced motion: no shark drift, tape, blink, sway or swell; the toasts simply fade.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PetrobrasGame } from '#lib/stores/petrobrasGame.svelte.js';
	import type { Choice } from '#lib/game/petrobras/scenarios.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import PetrobrasBoardroom from './PetrobrasBoardroom.svelte';
	import PetrobrasBriefing from './PetrobrasBriefing.svelte';
	import PetrobrasFeed from './PetrobrasFeed.svelte';
	import PetrobrasPlatformScene from './PetrobrasPlatformScene.svelte';
	import PetrobrasRoundTicker from './PetrobrasRoundTicker.svelte';
	import PetrobrasSeascape from './PetrobrasSeascape.svelte';
	import PetrobrasTension from './PetrobrasTension.svelte';
	import { choiceName, frontName, scenarioText } from './petrobrasText.js';
	import IconBriefcase from '~icons/lucide/briefcase-business';
	import IconCheck from '~icons/lucide/check';
	import IconClock from '~icons/lucide/clock';
	import IconEye from '~icons/lucide/eye';
	import IconFlame from '~icons/lucide/flame';
	import IconMegaphone from '~icons/lucide/megaphone';
	import IconPlay from '~icons/lucide/play';
	import IconShieldCheck from '~icons/lucide/shield-check';
	import IconTriangleAlert from '~icons/lucide/triangle-alert';
	import IconX from '~icons/lucide/x';

	let { game }: { game: PetrobrasGame } = $props();

	let field: HTMLDivElement | undefined = $state();

	const CALLS = [
		{ choice: 'firm', key: 'Digit1' },
		{ choice: 'loose', key: 'Digit2' }
	] as const satisfies readonly { choice: Choice; key: string }[];

	const loop = createFixedLoop({
		update: (dtMs) => game.update(dtMs),
		render: () => {}
	});

	onMount(() => {
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			stopHidden();
		};
	});

	$effect(() => {
		if (game.status === 'playing') loop.start();
		else loop.pause();
	});

	// The card jolts whenever a call is missed or the clock runs out
	$effect(() => {
		const count = game.shakeCount;
		if (count === 0 || !field || game.reducedMotion) return;
		field.animate(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: 'translate(-5px, 2px) rotate(-0.3deg)' },
				{ transform: 'translate(5px, -2px) rotate(0.3deg)' },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 240, easing: 'ease-out' }
		);
	});

	const neglected = $derived(game.boss ? null : game.front === 'board' ? 'society' : 'board');
	const promptUp = $derived(game.status === 'playing' && game.phase === 'prompt');
	const clockClass = $derived(
		game.clock > 0.5 ? 'bg-[#6f8d4b]' : game.clock > 0.25 ? 'bg-explosion-yellow' : 'bg-tie-red'
	);
	const boardNeglected = $derived(neglected === 'board' && game.status === 'playing');
	const societyNeglected = $derived(neglected === 'society' && game.status === 'playing');
	const boardActive = $derived(game.front === 'board' && game.status === 'playing');
	const societyActive = $derived(game.front === 'society' && game.status === 'playing');
	const verdict = $derived(game.phase === 'feedback' ? game.last : null);
	const feedSeed = $derived(game.round * 7 + game.scenarioIndex);

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
			return;
		}
		const target = event.target;
		if (target instanceof HTMLElement && target.closest('input, select, textarea')) return;
		if (event.code === 'KeyP') {
			if (!event.repeat && !(target instanceof HTMLButtonElement)) game.togglePause();
			return;
		}
		if (target instanceof HTMLButtonElement) return;
		if (event.code === 'Digit1' || event.code === 'Numpad1') {
			event.preventDefault();
			game.choose('firm');
		} else if (event.code === 'Digit2' || event.code === 'Numpad2') {
			event.preventDefault();
			game.choose('loose');
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	bind:this={field}
	data-playfield
	dir="ltr"
	class="field-room relative isolate flex w-full touch-none flex-col gap-2 overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-sand p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:p-3"
	style:touch-action="none"
>
	<!-- The Atlantic behind everything: a paper sky over the shoreline and the swell -->
	<div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
		<div class="absolute inset-0 bg-linear-to-b from-sand via-sand to-flag-blue/40"></div>
		<PetrobrasSeascape class="absolute inset-x-0 bottom-0 h-[58%] w-full opacity-80" />
	</div>

	<PetrobrasRoundTicker
		round={game.round}
		boss={game.boss}
		frontLabel={frontName(game.front)}
		reducedMotion={game.reducedMotion}
	/>

	<!-- The two fronts, side by side, scored by the lower one -->
	<div class="grid grid-cols-2 gap-2">
		<div
			class="flex min-w-0 flex-col gap-1 rounded-md border-3 border-ink bg-paper p-1.5 shadow-[2px_2px_0_var(--color-ink)]"
			class:front-neglected={boardNeglected}
		>
			<PetrobrasBoardroom
				value={game.board}
				neglected={boardNeglected}
				active={boardActive}
				boss={game.boss}
				reducedMotion={game.reducedMotion}
			/>
			<PetrobrasTension
				label={m.petrobras_front_board()}
				value={game.board}
				kind="board"
				neglected={boardNeglected}
				reducedMotion={game.reducedMotion}
			/>
			{#if boardNeglected}
				<p dir="auto" class="truncate text-[11px] leading-tight font-semibold text-tie-red">
					{m.petrobras_neglected()}
				</p>
			{/if}
		</div>

		<div
			class="flex min-w-0 flex-col gap-1 rounded-md border-3 border-ink bg-paper p-1.5 shadow-[2px_2px_0_var(--color-ink)]"
			class:front-neglected={societyNeglected}
		>
			<PetrobrasFeed
				value={game.society}
				seed={feedSeed}
				neglected={societyNeglected}
				active={societyActive}
				boss={game.boss}
				reducedMotion={game.reducedMotion}
			/>
			<PetrobrasTension
				label={m.petrobras_front_society()}
				value={game.society}
				kind="society"
				neglected={societyNeglected}
				reducedMotion={game.reducedMotion}
			/>
			{#if societyNeglected}
				<p dir="auto" class="truncate text-[11px] leading-tight font-semibold text-tie-red">
					{m.petrobras_neglected()}
				</p>
			{/if}
		</div>
	</div>

	<!-- The problem on the front in play, with the clock; the algorithm's round gets the spotlight -->
	<div
		class="relative flex min-h-24 flex-col justify-between gap-2 overflow-hidden rounded-md border-3 {game.boss
			? 'border-tie-red'
			: 'border-ink'} bg-paper p-2 shadow-[2px_2px_0_var(--color-ink)] sm:min-h-28 sm:p-3"
		class:boss-card={game.boss}
	>
		{#if game.boss}
			<div class="boss-spot pointer-events-none absolute inset-0" aria-hidden="true">
				<div class="spot-beam"></div>
				<div class="spot-vignette"></div>
				<svg
					class="spot-eye absolute top-1/2 -right-1 w-16 -translate-y-1/2 opacity-30 sm:w-20"
					viewBox="0 0 80 44"
				>
					<path
						d="M4 22 Q40 -6 76 22 Q40 50 4 22 Z"
						fill="#f2ecda"
						stroke="#111"
						stroke-width="3"
					/>
					<circle cx="40" cy="22" r="13" fill="#e5484d" stroke="#111" stroke-width="2.5" />
					<circle cx="40" cy="22" r="6" fill="#111" />
					<circle cx="36" cy="18" r="2" fill="#f2ecda" />
				</svg>
				{#each [12, 28, 46, 64, 82] as left, index (left)}
					<span class="spot-mote" style:left="{left}%" style:animation-delay="{index * 400}ms"
					></span>
				{/each}
			</div>
		{/if}

		<div class="relative z-10 flex items-start gap-2">
			<span
				class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sand"
				aria-hidden="true"
			>
				{#if game.front === 'board'}
					<IconBriefcase class="size-3.5" />
				{:else if game.front === 'society'}
					<IconMegaphone class="size-3.5" />
				{:else}
					<IconEye class="size-3.5" />
				{/if}
			</span>
			<p
				dir="auto"
				class="font-display text-sm leading-snug font-bold sm:text-base"
				class:pr-10={game.boss}
				aria-live="polite"
			>
				{scenarioText(game.front, game.scenarioIndex)}
			</p>
		</div>

		<div class="relative z-10 flex flex-col gap-1">
			<div
				class="relative h-2.5 overflow-hidden rounded-sm border-2 border-ink bg-sand"
				aria-hidden="true"
			>
				<div
					class="h-full transition-[width] duration-100 ease-linear motion-reduce:transition-none {clockClass}"
					class:clock-low={game.clock <= 0.25 && game.status === 'playing'}
					style:width="{game.clock * 100}%"
				></div>
				<div class="absolute inset-0 flex">
					{#each Array(8) as _, index (index)}
						<span class="flex-1 border-r border-ink/20 last:border-r-0"></span>
					{/each}
				</div>
			</div>
		</div>

		{#if verdict}
			{#key verdict}
				<div
					class="verdict-stamp absolute right-2 bottom-10 z-10 flex size-10 items-center justify-center rounded-md border-3 border-ink text-[#141414] shadow-[2px_2px_0_var(--color-ink)] sm:size-12"
					class:bg-[#8fd19e]={verdict.kind === 'correct'}
					class:bg-explosion-yellow={verdict.kind === 'timeout'}
					class:bg-tie-red={verdict.kind === 'wrong' || verdict.kind === 'neglect'}
					aria-hidden="true"
				>
					{#if verdict.kind === 'correct'}
						<IconCheck class="size-6 sm:size-8" />
					{:else if verdict.kind === 'timeout'}
						<IconClock class="size-6 sm:size-8" />
					{:else if verdict.kind === 'wrong'}
						<IconX class="size-6 sm:size-8" />
					{:else}
						<IconTriangleAlert class="size-6 sm:size-8" />
					{/if}
				</div>
			{/key}
		{/if}
	</div>

	<!-- The two calls -->
	<div class="grid grid-cols-2 gap-2">
		{#each CALLS as call (call.choice)}
			<button
				type="button"
				class="btn-chunky group relative min-h-14 flex-col gap-0.5 overflow-hidden px-2 py-2 text-sm leading-tight disabled:opacity-60 sm:text-base"
				class:bg-[#8fd19e]={promptUp && call.choice === 'firm'}
				class:bg-explosion-yellow={promptUp && call.choice === 'loose'}
				aria-keyshortcuts={call.key === 'Digit1' ? '1' : '2'}
				disabled={!promptUp}
				onclick={() => game.choose(call.choice)}
			>
				<span
					class="pointer-events-none absolute inset-0 opacity-[0.07]"
					style:background="repeating-linear-gradient(135deg, var(--color-ink) 0 2px, transparent
					2px 8px)"
					aria-hidden="true"
				></span>
				<span
					class="relative flex items-center gap-1 font-display text-[10px] font-bold tabular-nums opacity-70 sm:text-xs"
				>
					<kbd class="rounded-sm border border-ink bg-paper px-1 leading-none">
						{call.key === 'Digit1' ? '1' : '2'}
					</kbd>
				</span>
				<span class="relative flex items-center gap-1">
					{#if call.choice === 'firm'}
						<IconShieldCheck class="size-4 shrink-0" aria-hidden="true" />
					{:else}
						<IconFlame class="size-4 shrink-0" aria-hidden="true" />
					{/if}
					<span dir="auto">{choiceName(game.front, call.choice)}</span>
				</span>
			</button>
		{/each}
	</div>

	{#if game.toast && game.status === 'playing'}
		{#key game.toast.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[42%] z-10 text-center font-display text-xl leading-tight font-bold text-[#f2ecda] [-webkit-text-stroke:5px_#111] [paint-order:stroke] sm:text-2xl"
				aria-live="polite"
			>
				{game.toast.text}
			</p>
		{/key}
	{/if}

	{#if game.neglectNote && game.status === 'playing'}
		{#key game.neglectNote.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[56%] z-10 text-center font-display text-sm leading-tight font-bold text-[#f2ecda] [-webkit-text-stroke:4px_#111] [paint-order:stroke] sm:text-base"
			>
				{game.neglectNote.text}
			</p>
		{/key}
	{/if}

	<!-- A red flash around the field whenever a front loses a point to a bad call -->
	{#key game.hurtCount}
		{#if game.hurtCount > 0 && game.status === 'playing'}
			<div class="hurt pointer-events-none absolute inset-0 z-10 border-8 border-tie-red"></div>
		{/if}
	{/key}

	{#if game.status === 'ready'}
		<div
			class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-ink/40 p-4"
		>
			<div
				class="sticker pop-in flex w-full max-w-sm flex-col items-center gap-3 p-3 text-center sm:p-4"
				style:--tilt="-1.5deg"
			>
				<PetrobrasPlatformScene />
				<p dir="auto" class="text-sm leading-snug font-semibold">{m.petrobras_ready_hint()}</p>
				{#if game.best !== null}
					<p class="text-sm font-semibold">{m.petrobras_best({ score: game.best })}</p>
				{/if}
				<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.petrobras_start()}
				</button>
			</div>
		</div>
	{:else if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()}>
			<PetrobrasBriefing class="w-full" />
		</PauseOverlay>
	{/if}
</div>

<style>
	.field-room::before {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(ellipse 90% 55% at 50% 0%, rgb(245 200 58 / 0.14), transparent 70%);
	}

	.front-neglected {
		outline: 2px dashed var(--color-tie-red);
		outline-offset: 2px;
	}

	.boss-card {
		box-shadow:
			var(--shadow-hard-small),
			0 0 0 2px rgb(245 200 58 / 0.45),
			0 0 22px 4px rgb(245 200 58 / 0.25);
	}

	.spot-beam {
		position: absolute;
		inset: -35% -10% auto;
		height: 165%;
		transform-origin: 50% 0;
		background: radial-gradient(ellipse at 50% 0%, rgb(245 200 58 / 0.55), transparent 62%);
		clip-path: polygon(46% 0, 54% 0, 94% 100%, 6% 100%);
		animation: spot-sway 5.5s ease-in-out infinite alternate;
	}

	.boss-spot {
		animation: spot-in 380ms ease-out both;
	}

	.spot-vignette {
		position: absolute;
		inset: 0;
		background: radial-gradient(ellipse at 50% 0%, transparent 38%, rgb(7 13 25 / 0.45));
	}

	.spot-mote {
		position: absolute;
		bottom: 30%;
		width: 3px;
		height: 3px;
		border-radius: 9999px;
		background: #f5c83a;
		opacity: 0;
		animation: spot-mote 3.2s ease-in-out infinite;
	}

	.clock-low {
		animation: clock-low 700ms ease-in-out infinite alternate;
	}

	.verdict-stamp {
		animation: verdict-stamp 260ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
	}

	.notice {
		animation: notice 1300ms ease-out forwards;
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	@keyframes spot-sway {
		to {
			transform: rotate(2.2deg) scaleX(1.06);
		}
	}

	@keyframes spot-in {
		from {
			opacity: 0;
		}
	}

	@keyframes spot-mote {
		0%,
		100% {
			opacity: 0;
			translate: 0 0;
		}
		35% {
			opacity: 0.8;
		}
		80% {
			opacity: 0;
			translate: 0 -26px;
		}
	}

	@keyframes clock-low {
		to {
			filter: brightness(1.35);
		}
	}

	@keyframes verdict-stamp {
		from {
			transform: rotate(-16deg) scale(1.9);
			opacity: 0;
		}
		to {
			transform: rotate(-10deg) scale(1);
			opacity: 1;
		}
	}

	@keyframes notice {
		0% {
			opacity: 0;
			transform: scale(0.7);
		}
		12% {
			opacity: 1;
			transform: scale(1.08);
		}
		20% {
			transform: scale(1);
		}
		75% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-0.75rem);
		}
	}

	@keyframes hurt {
		from {
			opacity: 0.85;
		}
		to {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spot-beam,
		.spot-mote,
		.boss-spot,
		.clock-low,
		.verdict-stamp {
			animation: none;
		}

		.notice {
			animation: none;
		}

		.hurt {
			animation-duration: 1ms;
		}
	}
</style>
