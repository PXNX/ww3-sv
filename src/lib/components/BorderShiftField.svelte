<!--
	Border Shift playfield: the night checkpoint with its radio, the waiting convoy, the patience
	bar, the three inspection tools with their clues, and the two decisions. The fixed-step loop
	only drains the convoy's patience. The playfield stays left to right and never scrolls.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Hint, Tool } from '#lib/game/bordershift/convoys.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { BorderShiftGame } from '#lib/stores/bordershiftGame.svelte.js';
	import BorderShiftCheckpoint from './BorderShiftCheckpoint.svelte';
	import BorderShiftRadio from './BorderShiftRadio.svelte';
	import PauseOverlay from './PauseOverlay.svelte';
	import { transmissionFor, verdictStory } from './bordershiftStory.js';
	import { clueText, toolLabel, truthText, vehicleText } from './bordershiftText.js';
	import IconArrowLeft from '~icons/lucide/arrow-left';
	import IconArrowRight from '~icons/lucide/arrow-right';
	import IconCamera from '~icons/lucide/camera';
	import IconFileText from '~icons/lucide/file-text';
	import IconPlay from '~icons/lucide/play';
	import IconRadar from '~icons/lucide/radar';
	import IconRadio from '~icons/lucide/radio';
	import IconX from '~icons/lucide/x';

	let { game }: { game: BorderShiftGame } = $props();

	let field: HTMLDivElement | undefined = $state();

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

	// The post jolts whenever a call goes wrong
	$effect(() => {
		const count = game.shakeCount;
		if (count === 0 || !field || game.reducedMotion) return;
		field.animate(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: 'translate(-6px, 3px) rotate(-0.4deg)' },
				{ transform: 'translate(6px, -3px) rotate(0.4deg)' },
				{ transform: 'translate(-3px, -2px)' },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 260, easing: 'ease-out' }
		);
	});

	const watching = $derived(game.status === 'playing' && game.phase === 'watch');
	const patienceClass = $derived(
		game.patience > 0.5
			? 'bg-[#6f8d4b]'
			: game.patience > 0.25
				? 'bg-explosion-yellow'
				: 'bg-tie-red'
	);

	/** The latest close-up shown over the checkpoint; the clue text for every tool stays below */
	let latest = $state<{ tool: Tool; hint: Hint } | null>(null);

	/** The radio transmission of the newest shift, until the player dismisses it */
	let dispatch = $state<{ wave: number; speaker: string; text: string } | null>(null);
	let shownWave = 0;

	// A new shift brings a new transmission from the radio; a fresh night starts the story over
	$effect(() => {
		const fresh = game.convoyNumber === 1 && game.correct === 0 && game.wrong === 0;
		if (fresh) shownWave = 0;
		if (game.status !== 'playing' || game.wave === shownWave) return;
		shownWave = game.wave;
		const transmission = transmissionFor(game.wave);
		dispatch = { wave: game.wave, speaker: transmission.speaker(), text: transmission.text() };
	});

	// A new convoy clears the revealed hints, so the close-up goes with them
	$effect(() => {
		const revealed = game.revealed;
		if (revealed.documents === null && revealed.camera === null && revealed.ground === null) {
			latest = null;
		}
	});

	function inspect(tool: Tool) {
		if (!watching || game.revealed[tool] !== null) return;
		game.inspect(tool);
		const hint = game.revealed[tool];
		if (hint !== null) latest = { tool, hint };
	}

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
		if (!watching) return;
		if (event.code === 'KeyD' && !event.repeat) inspect('documents');
		if (event.code === 'KeyC' && !event.repeat) inspect('camera');
		if (event.code === 'KeyG' && !event.repeat) inspect('ground');
		if (
			event.code === 'ArrowRight' ||
			(event.code === 'Enter' && !(target instanceof HTMLButtonElement))
		) {
			event.preventDefault();
			game.decide('pass');
		}
		if (event.code === 'ArrowLeft') {
			event.preventDefault();
			game.decide('refuse');
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	bind:this={field}
	data-playfield
	dir="ltr"
	class="relative flex w-full flex-1 touch-none flex-col gap-2 overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-sand p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:p-3"
>
	<!-- The night post: watchtower, booth, fence, floodlights, barrier and the waiting convoy -->
	<BorderShiftCheckpoint {game} inspection={latest} reducedMotion={game.reducedMotion} />

	<!-- The radio's transmission for this shift, over the post until it is dismissed -->
	{#if dispatch && game.status === 'playing'}
		<div
			class="dispatch absolute inset-x-2 top-2 z-10 flex items-start gap-1.5 rounded-[10px_6px_12px_8px] border-2 border-ink bg-[#f3e6c2] px-2 py-1 text-start shadow-[2px_2px_0_var(--color-ink)]"
			role="note"
			aria-live="polite"
		>
			<IconRadio class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
			<div class="min-w-0 flex-1">
				<p class="font-display text-[0.62rem] leading-tight font-bold uppercase opacity-70">
					{dispatch.speaker}
				</p>
				<p dir="auto" class="text-[0.7rem] leading-snug font-semibold sm:text-xs">
					{dispatch.text}
				</p>
			</div>
			<button
				type="button"
				class="btn-chunky -me-0.5 flex size-10 shrink-0 items-center justify-center rounded-full p-0"
				aria-label={m.bordershift_story_dismiss()}
				title={m.bordershift_story_dismiss()}
				onclick={() => (dispatch = null)}
			>
				<IconX class="size-4" aria-hidden="true" />
			</button>
		</div>
	{/if}

	<!-- The radio behind the queue, its voice print following the campaign -->
	<BorderShiftRadio {game} reducedMotion={game.reducedMotion} />

	<!-- Who is at the barrier, and how much patience is left -->
	<div class="flex flex-col gap-1.5 rounded-md border-3 border-ink bg-paper px-3 py-2">
		<p dir="auto" class="font-display text-base leading-tight font-bold sm:text-lg">
			{vehicleText(game.vehicle)}
		</p>
		<div class="flex items-center gap-2">
			<p class="shrink-0 text-xs font-bold whitespace-nowrap">{m.bordershift_patience_label()}</p>
			<div
				class="relative h-3 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sand"
				role="progressbar"
				aria-label={m.bordershift_aria_patience()}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(game.patience * 100)}
			>
				<div
					class="h-full {patienceClass} transition-[width] duration-200 {game.patience <= 0.25 &&
					!game.reducedMotion
						? 'bs-urgent'
						: ''}"
					style:width="{game.patience * 100}%"
				></div>
				<span class="bs-ticks pointer-events-none absolute inset-0"></span>
			</div>
		</div>
	</div>

	<!-- The three tools and the clues they found -->
	<div class="grid grid-cols-3 gap-2">
		<button
			type="button"
			class="btn-chunky flex-col gap-1 px-1.5 py-2 text-xs leading-tight disabled:opacity-60 sm:text-sm"
			disabled={!watching || game.revealed.documents !== null}
			aria-keyshortcuts="D"
			onclick={() => inspect('documents')}
		>
			<IconFileText class="size-5" aria-hidden="true" />
			<span dir="auto">{toolLabel('documents')}</span>
		</button>
		<button
			type="button"
			class="btn-chunky flex-col gap-1 px-1.5 py-2 text-xs leading-tight disabled:opacity-60 sm:text-sm"
			disabled={!watching || game.revealed.camera !== null}
			aria-keyshortcuts="C"
			onclick={() => inspect('camera')}
		>
			<IconCamera class="size-5" aria-hidden="true" />
			<span dir="auto">{toolLabel('camera')}</span>
		</button>
		<button
			type="button"
			class="btn-chunky flex-col gap-1 px-1.5 py-2 text-xs leading-tight disabled:opacity-60 sm:text-sm"
			disabled={!watching || game.revealed.ground !== null}
			aria-keyshortcuts="G"
			onclick={() => inspect('ground')}
		>
			<IconRadar class="size-5" aria-hidden="true" />
			<span dir="auto">{toolLabel('ground')}</span>
		</button>
	</div>

	{#if game.revealed.documents !== null || game.revealed.camera !== null || game.revealed.ground !== null}
		<div class="flex flex-col gap-1.5" aria-live="polite">
			{#if game.revealed.documents !== null}
				<p
					dir="auto"
					class="flex items-start gap-1.5 rounded-md border-2 border-ink bg-explosion-yellow/25 px-2 py-1 text-xs leading-snug font-semibold sm:text-sm"
				>
					<IconFileText class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>
						<span class="font-bold">{m.bordershift_papers_label()}</span>
						{clueText('documents', game.revealed.documents)}
					</span>
				</p>
			{/if}
			{#if game.revealed.camera !== null}
				<p
					dir="auto"
					class="flex items-start gap-1.5 rounded-md border-2 border-ink bg-explosion-yellow/25 px-2 py-1 text-xs leading-snug font-semibold sm:text-sm"
				>
					<IconCamera class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>
						<span class="font-bold">{m.bordershift_photo_label()}</span>
						{clueText('camera', game.revealed.camera)}
					</span>
				</p>
			{/if}
			{#if game.revealed.ground !== null}
				<p
					dir="auto"
					class="flex items-start gap-1.5 rounded-md border-2 border-ink bg-explosion-yellow/25 px-2 py-1 text-xs leading-snug font-semibold sm:text-sm"
				>
					<IconRadar class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>
						<span class="font-bold">{m.bordershift_ground_label()}</span>
						{clueText('ground', game.revealed.ground)}
					</span>
				</p>
			{/if}
		</div>
	{/if}

	<!-- The decision -->
	<div class="grid grid-cols-2 gap-2">
		<button
			type="button"
			class="btn-chunky flex-col gap-1 bg-explosion-yellow px-2 py-2 text-sm leading-tight disabled:opacity-60 sm:text-base"
			disabled={!watching}
			aria-keyshortcuts="ArrowLeft"
			onclick={() => game.decide('refuse')}
		>
			<IconArrowLeft class="size-5" aria-hidden="true" />
			<span dir="auto">{m.bordershift_action_refuse()}</span>
		</button>
		<button
			type="button"
			class="btn-chunky flex-col gap-1 bg-[#8fd19e] px-2 py-2 text-sm leading-tight disabled:opacity-60 sm:text-base"
			disabled={!watching}
			aria-keyshortcuts="ArrowRight"
			onclick={() => game.decide('pass')}
		>
			<IconArrowRight class="size-5" aria-hidden="true" />
			<span dir="auto">{m.bordershift_action_pass()}</span>
		</button>
	</div>

	<!-- What the call was worth, shown while the next convoy waits -->
	{#if game.last && game.phase !== 'watch' && game.status !== 'ready'}
		<div
			class="rounded-md border-3 border-ink px-3 py-1.5 text-center {game.last.kind === 'correct'
				? 'bg-[#8fd19e]'
				: 'bg-tie-red text-paper'}"
			aria-live="polite"
		>
			<p dir="auto" class="font-display text-sm leading-tight font-bold sm:text-base">
				{game.last.kind === 'correct'
					? m.bordershift_verdict_correct({ points: game.last.points })
					: m.bordershift_verdict_wrong()}
			</p>
			<p dir="auto" class="text-xs leading-tight font-semibold sm:text-sm">
				{m.bordershift_verdict_was({ truth: truthText(game.last.truth) })}
			</p>
			<p dir="auto" class="text-xs leading-snug font-semibold italic opacity-90">
				{verdictStory(game.last.truth, game.last.kind)}
			</p>
		</div>
	{/if}

	{#if game.toast && game.status === 'playing'}
		{#key game.toast.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[38%] z-10 text-center font-display text-xl leading-tight font-bold text-paper [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke] sm:text-2xl"
				aria-live="polite"
			>
				{game.toast.text}
			</p>
		{/key}
	{/if}

	{#if game.waveNote && game.status === 'playing'}
		{#key game.waveNote.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[56%] z-10 text-center font-display text-base leading-tight font-bold text-paper [-webkit-text-stroke:4px_var(--color-ink)] [paint-order:stroke] sm:text-lg"
			>
				{game.waveNote.text}
			</p>
		{/key}
	{/if}

	{#key game.hurtCount}
		{#if game.hurtCount > 0 && game.status === 'playing'}
			<div class="hurt pointer-events-none absolute inset-0 z-10 border-8 border-tie-red"></div>
		{/if}
	{/key}

	{#if game.status === 'ready'}
		<div
			class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-ink/35 p-4"
		>
			<div
				class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-3 p-4 text-center"
				style:--tilt="-1.5deg"
			>
				<p dir="auto" class="text-sm leading-snug font-semibold">{m.bordershift_ready_hint()}</p>
				{#if game.best !== null}
					<p class="text-sm font-semibold">{m.bordershift_best({ score: game.best })}</p>
				{/if}
				<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.bordershift_start()}
				</button>
			</div>
		</div>
	{:else if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()} />
	{/if}
</div>

<style>
	.notice {
		animation: notice 1300ms ease-out forwards;
	}

	.dispatch {
		animation: dispatch-in 320ms cubic-bezier(0.3, 1.5, 0.5, 1);
	}

	@keyframes dispatch-in {
		from {
			opacity: 0;
			transform: translateY(-10px) scale(0.96);
		}
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	/* Ten segments on the patience bar, so the remaining time reads at a glance */
	.bs-ticks {
		background-image: repeating-linear-gradient(
			90deg,
			transparent 0 calc(10% - 1px),
			var(--color-ink) calc(10% - 1px) 10%
		);
		opacity: 0.18;
	}

	.bs-urgent {
		animation: bs-urgent 0.7s ease-in-out infinite;
	}

	@keyframes bs-urgent {
		50% {
			opacity: 0.55;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.notice,
		.dispatch {
			animation: none;
		}

		.hurt {
			animation-duration: 1ms;
		}

		.bs-urgent {
			animation: none;
		}
	}
</style>
