<!--
	Security Council Veto playfield: the draft resolution on its paper with the clock bar, the five
	seats around the horseshoe table, the three action buttons, the fixed-step loop, and the
	overlays (start card, pause card, toast, the red flash for a lost heart, the veto stamp with its
	screen shake). The chamber is drawn with plain CSS and SVG: wall panels, the council emblem,
	the chamber clock, wooden nameplates, the chair's gavel.
	The playfield stays left-to-right and never scrolls. Reduced motion: no shake, no slam, no
	gavel knock, the stamp simply appears.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { SEATS } from '#lib/game/veto/seats.js';
	import { formatDraftNumber } from '#lib/game/veto/resolutions.js';
	import { ACTIONS, actionForStance, type Action } from '#lib/game/veto/vote.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { VetoGame } from '#lib/stores/vetoGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import VetoClock from './VetoClock.svelte';
	import VetoEmblem from './VetoEmblem.svelte';
	import VetoGavel from './VetoGavel.svelte';
	import VetoPodium from './VetoPodium.svelte';
	import VetoRaisedHand from './VetoRaisedHand.svelte';
	import { actionName, resolutionText } from './vetoText.js';
	import IconAbstain from '~icons/lucide/hand';
	import IconYes from '~icons/lucide/thumbs-up';
	import IconPlay from '~icons/lucide/play';
	import IconStamp from '~icons/lucide/stamp';

	let { game }: { game: VetoGame } = $props();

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

	// Screen shake: the whole table jolts when the veto stamp lands
	$effect(() => {
		const count = game.shakeCount;
		if (count === 0 || !field || game.reducedMotion) return;
		const reach = 5 * game.shakePower;
		field.animate(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: `translate(${-reach}px, ${reach}px) rotate(${-0.4 * game.shakePower}deg)` },
				{
					transform: `translate(${reach}px, ${-reach * 0.6}px) rotate(${0.4 * game.shakePower}deg)`
				},
				{ transform: `translate(${-reach * 0.6}px, ${-reach * 0.5}px)` },
				{ transform: `translate(${reach * 0.4}px, ${reach * 0.4}px)` },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 260 + 140 * game.shakePower, easing: 'ease-out' }
		);
	});

	const ICONS = { yes: IconYes, abstain: IconAbstain, veto: IconStamp } as const;
	const BUTTON_CLASS: Record<Action, string> = {
		yes: 'bg-[#8fd19e] text-[#111111]',
		abstain: 'bg-sand',
		veto: 'bg-tie-red text-paper'
	};

	const verdictUp = $derived(game.phase !== 'question');
	const barClass = $derived(
		game.clock > 0.5 ? 'bg-flag-blue' : game.clock > 0.25 ? 'bg-mustard' : 'bg-tie-red'
	);
	// All five seats agree: the table gets a brass glow
	const unanimous = $derived(
		game.status === 'playing' &&
			game.cards.length === SEATS.length &&
			game.cards.every((card) => card === game.cards[0])
	);
	// The gavel knocks on a veto stamp and on a lost heart
	const knock = $derived(game.shakeCount + game.hurtCount);

	function buttonState(action: Action): 'right' | 'wrong' | undefined {
		if (!verdictUp) return undefined;
		if (action === game.expected) return 'right';
		return game.last?.kind === 'wrong' && game.last.chosen === action ? 'wrong' : undefined;
	}

	const KEYS: Record<string, Action> = {
		Digit1: 'yes',
		Numpad1: 'yes',
		KeyY: 'yes',
		Digit2: 'abstain',
		Numpad2: 'abstain',
		KeyA: 'abstain',
		Digit3: 'veto',
		Numpad3: 'veto',
		KeyV: 'veto'
	};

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
		const action = KEYS[event.code];
		if (action && !event.repeat) {
			event.preventDefault();
			game.vote(action);
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	bind:this={field}
	data-playfield
	dir="ltr"
	class="chamber relative flex w-full touch-none flex-col gap-2.5 overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:gap-3 sm:p-3"
	style:touch-action="none"
>
	<!-- The chamber wall: panels, a brass cornice and a soft spotlight -->
	<div class="wall pointer-events-none absolute inset-0" aria-hidden="true"></div>

	<!-- The draft resolution on its paper, with the clock bar underneath -->
	<div
		class="paper relative flex flex-col gap-1.5 rounded-md border-3 border-ink bg-paper px-3 py-2 shadow-[2px_2px_0_var(--color-ink)]"
		role="group"
		aria-label={m.veto_draft_aria({
			number: formatDraftNumber(game.resolution.number),
			title: resolutionText(game.resolution.index)
		})}
	>
		<VetoEmblem
			class="pointer-events-none absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
		/>
		<div
			class="relative flex items-center justify-between gap-2 border-b-2 border-ink/30 pb-1 font-display text-[0.65rem] font-bold tracking-wide uppercase sm:text-xs"
		>
			<span class="flex items-center gap-1.5">
				<span class="h-2 w-2 rounded-full border border-ink bg-explosion-yellow"></span>
				<span dir="auto">{m.veto_draft_label()}</span>
			</span>
			<span class="tabular-nums">{formatDraftNumber(game.resolution.number)}</span>
		</div>
		{#key game.round}
			<p
				dir="auto"
				class="resolution relative flex min-h-[3.25rem] items-center justify-center text-center font-display text-xl leading-tight font-bold text-balance sm:min-h-[4rem] sm:text-3xl"
			>
				{resolutionText(game.resolution.index)}
			</p>
		{/key}
		<div class="relative flex items-center gap-2" aria-hidden="true">
			<div class="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sand">
				<div class="h-full {barClass}" style:width="{game.clock * 100}%"></div>
				<span class="ticks absolute inset-0"></span>
			</div>
			<span class="h-2 w-2 shrink-0 rounded-full border border-ink {barClass}"></span>
		</div>

		{#if game.stamp}
			{#key game.stamp.id}
				<div
					class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
					aria-hidden="true"
				>
					<span class="splat splat-a"></span>
					<span class="splat splat-b"></span>
					<span class="splat splat-c"></span>
					<div
						class="stamp -rotate-6 rounded-[5px] border-[5px] border-tie-red bg-paper/65 p-1"
						class:stamp-unanimous={unanimous}
					>
						<div
							class="rounded-[2px] border-2 border-tie-red px-4 py-1 text-center font-display leading-none font-bold text-tie-red uppercase"
						>
							<span class="block text-4xl sm:text-5xl">{m.veto_stamp_veto()}</span>
							{#if game.stamp.tieBreak}
								<span class="mt-1 block text-xs leading-tight sm:text-sm">
									{m.veto_stamp_tie()}
								</span>
							{/if}
						</div>
					</div>
				</div>
			{/key}
		{/if}

		<!-- The draft is struck down after a wrong vote or a timeout -->
		{#key game.hurtCount}
			{#if (game.last?.kind === 'wrong' || game.last?.kind === 'timeout') && game.status === 'playing'}
				<div class="strike pointer-events-none absolute inset-0 z-10" aria-hidden="true">
					<span
						class="strike-line absolute top-1/2 left-1/2 h-1.5 w-[86%] -translate-x-1/2 -translate-y-1/2 -rotate-[18deg] rounded-full bg-tie-red/80"
					></span>
					<span
						class="strike-line absolute top-1/2 left-1/2 h-1.5 w-[86%] -translate-x-1/2 -translate-y-1/2 rotate-[14deg] rounded-full bg-tie-red/80"
					></span>
				</div>
			{/if}
		{/key}
	</div>

	<!-- Wall frieze: the council emblem flanked by mouldings, the chamber clock on the right -->
	<div class="relative flex h-8 items-center justify-center sm:h-9" aria-hidden="true">
		<span class="frieze-line absolute inset-x-0 top-1/2 h-0.5"></span>
		<svg
			viewBox="0 0 24 24"
			class="absolute top-1/2 left-0.5 h-6 w-6 -translate-y-1/2 drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:h-7 sm:w-7"
		>
			<circle cx="12" cy="12" r="10" fill="#c9a24a" stroke="#111111" stroke-width="1.8" />
			<path
				d="M12 5.5 L13.7 9.5 L18 9.9 L14.7 12.8 L15.7 17 L12 14.8 L8.3 17 L9.3 12.8 L6 9.9 L10.3 9.5 Z"
				fill="#f5c83a"
				stroke="#111111"
				stroke-width="1"
				stroke-linejoin="round"
			/>
		</svg>
		<VetoEmblem
			class="relative h-8 w-8 shrink-0 drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:h-9 sm:w-9"
		/>
		<VetoClock
			clock={game.clock}
			class="absolute top-1/2 right-0.5 h-8 w-8 -translate-y-1/2 drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:h-9 sm:w-9"
		/>
	</div>

	<!-- The five permanent seats around the horseshoe table -->
	<div class="relative">
		<!-- The green baize over its wooden rim; the top edge bows away like the open horseshoe -->
		<div
			class="council-table pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20"
			class:unanimous
			aria-hidden="true"
		></div>

		<div
			role="group"
			aria-label={m.veto_board_label()}
			class="relative z-10 flex items-end justify-between gap-1 pb-6 sm:gap-3 sm:pb-7"
		>
			{#each SEATS as seat, i (seat)}
				{@const card = game.cards[i]}
				{#if card}
					<VetoPodium
						{seat}
						{card}
						position={i}
						marked={verdictUp && !game.tieBreak && actionForStance(card) === game.expected}
						dimmed={verdictUp && !game.tieBreak && actionForStance(card) !== game.expected}
					/>
				{/if}
			{/each}
		</div>

		<!-- The chair's gavel on the table rim -->
		<VetoGavel
			hit={knock}
			class="pointer-events-none absolute bottom-0 left-0.5 z-20 h-6 w-8 sm:h-8 sm:w-10"
		/>

		<!-- A delegate's card raised at the other end of the rim -->
		<svg
			viewBox="-16 -62 36 62"
			class="pointer-events-none absolute right-0.5 bottom-0 z-20 h-7 w-4 overflow-visible sm:h-9 sm:w-5"
			aria-hidden="true"
			focusable="false"
		>
			<VetoRaisedHand />
		</svg>
	</div>

	<!-- Your vote -->
	<div role="group" aria-label={m.veto_actions_label()} class="grid grid-cols-3 gap-2 sm:gap-3">
		{#each ACTIONS as action, i (action)}
			{@const Icon = ICONS[action]}
			{@const state = buttonState(action)}
			<button
				type="button"
				class="btn-chunky relative flex-col gap-1 px-1 py-3 text-sm leading-tight sm:text-lg {BUTTON_CLASS[
					action
				]}"
				class:verdict-right={state === 'right'}
				class:verdict-wrong={state === 'wrong'}
				aria-keyshortcuts={['1', '2', '3'][i]}
				onpointerdown={(event) => {
					if (event.pointerType === 'mouse' && event.button !== 0) return;
					game.vote(action);
				}}
				onclick={(event) => {
					// A tap already voted on pointer-down; this catches keyboard and assistive activation
					if (event.detail === 0) game.vote(action);
				}}
			>
				<span
					class="absolute top-1 right-1 hidden rounded-[3px] border border-ink/50 bg-paper/75 px-1 font-display text-[0.6rem] leading-tight font-bold text-ink sm:block"
					aria-hidden="true">{i + 1}</span
				>
				<Icon class="size-6 sm:size-7" aria-hidden="true" />
				<span dir="auto" class="max-w-full break-words">{actionName(action)}</span>
			</button>
		{/each}
	</div>

	{#if game.toast && game.status === 'playing'}
		{#key game.toast.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[38%] z-10 text-center font-display text-2xl leading-tight font-bold text-paper [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke] sm:text-3xl"
				aria-live="polite"
			>
				{game.toast.text}
			</p>
		{/key}
	{/if}

	{#if game.paceNote && game.status === 'playing'}
		{#key game.paceNote.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[55%] z-10 text-center font-display text-lg leading-tight font-bold text-paper [-webkit-text-stroke:4px_var(--color-ink)] [paint-order:stroke] sm:text-xl"
			>
				{game.paceNote.text}
			</p>
		{/key}
	{/if}

	<!-- A red flash around the field whenever a heart is lost -->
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
				<VetoEmblem class="h-12 w-12 drop-shadow-[2px_2px_0_var(--color-ink)]" />
				<p dir="auto" class="text-sm leading-snug font-semibold">{m.veto_ready_hint()}</p>
				{#if game.best !== null}
					<p class="text-sm font-semibold">{m.veto_best({ score: game.best })}</p>
				{/if}
				<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.veto_start()}
				</button>
			</div>
		</div>
	{:else if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()} />
	{/if}
</div>

<style>
	/* Deep green chamber wall with a warm spotlight from the ceiling */
	.chamber {
		background: radial-gradient(120% 90% at 50% -10%, #6d9a7c 0%, #47745a 42%, #2c4f3d 100%);
	}

	.wall {
		background-image:
			radial-gradient(70% 50% at 50% 0%, rgb(255 240 200 / 0.18), transparent 70%),
			linear-gradient(
				90deg,
				rgb(0 0 0 / 0.24) 0 0.4rem,
				transparent 0.4rem calc(100% - 0.4rem),
				rgb(0 0 0 / 0.24) calc(100% - 0.4rem)
			),
			repeating-linear-gradient(90deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 2.6rem);
		box-shadow: inset 0 0 3rem rgb(0 0 0 / 0.3);
	}

	/* Brass cornice under the top edge */
	.wall::before {
		content: '';
		position: absolute;
		inset: 0.25rem 0.4rem auto;
		height: 0.22rem;
		border-radius: 999px;
		background: linear-gradient(180deg, #e0c07a, #8a5a2b);
		opacity: 0.5;
	}

	/* The wood wainscot behind the vote buttons, with its own brass inlay */
	.wall::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 3.4rem;
		border-top: 2px solid rgb(17 17 17 / 0.5);
		background:
			linear-gradient(180deg, rgb(217 180 90 / 0.4) 0 0.16rem, transparent 0.16rem),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.16) 0 3px, transparent 3px 3.4rem),
			linear-gradient(180deg, #8a5a2b, #543414);
		opacity: 0.42;
	}

	.ticks {
		background-image: repeating-linear-gradient(
			90deg,
			transparent 0 calc(10% - 1px),
			rgb(17 17 17 / 0.2) calc(10% - 1px) 10%
		);
	}

	/* The horseshoe table: green felt, a gold inlay and the wooden front rim */
	.council-table {
		border: 3px solid var(--color-ink);
		border-bottom: 0;
		border-radius: 48% 48% 9px 9px / 30% 30% 9px 9px;
		background:
			radial-gradient(80% 55% at 50% 0%, rgb(255 255 255 / 0.16), transparent 70%),
			linear-gradient(180deg, #5d9a6b 0%, #47815a 68%, #d9b45a 68%, #b07a3f 71%, #7a4a22 100%);
		box-shadow:
			inset 0 4px 0 rgb(255 255 255 / 0.08),
			inset 0 -0.4rem 0 rgb(0 0 0 / 0.18);
	}

	.council-table.unanimous {
		box-shadow:
			inset 0 4px 0 rgb(255 255 255 / 0.08),
			inset 0 0 26px 5px rgb(245 200 58 / 0.45),
			inset 0 -0.4rem 0 rgb(0 0 0 / 0.18),
			0 0 0 3px var(--color-explosion-yellow),
			0 0 22px 6px rgb(245 200 58 / 0.45);
	}

	.frieze-line {
		background: linear-gradient(90deg, transparent, rgb(217 180 90 / 0.7), transparent);
	}

	.notice {
		animation: notice 1300ms ease-out forwards;
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	.resolution {
		animation: flash 420ms ease-out both;
	}

	.stamp {
		animation: slam 520ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
		box-shadow: 3px 3px 0 var(--color-ink);
	}

	.stamp-unanimous {
		box-shadow:
			0 0 0 3px var(--color-explosion-yellow),
			3px 3px 0 var(--color-ink);
	}

	/* Ink splats thrown out when the stamp hits the paper */
	.splat {
		position: absolute;
		background: var(--color-tie-red);
		opacity: 0.22;
		animation: splat 420ms ease-out 120ms both;
	}

	.splat-a {
		top: 18%;
		left: 16%;
		width: 1.4rem;
		height: 0.9rem;
		border-radius: 62% 38% 55% 45% / 48% 62% 38% 52%;
		rotate: -18deg;
	}

	.splat-b {
		right: 14%;
		bottom: 20%;
		width: 1rem;
		height: 1.3rem;
		border-radius: 45% 55% 38% 62% / 55% 42% 58% 45%;
		rotate: 24deg;
	}

	.splat-c {
		top: 26%;
		right: 22%;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50% 45% 55% 48%;
	}

	/* The struck-out draft after a wrong vote or a timeout */
	.strike-line {
		animation: strike 300ms ease-out both;
		transform-origin: center;
	}

	.verdict-right {
		box-shadow:
			0 0 0 3px var(--color-paper),
			0 0 0 6px var(--color-ink);
	}

	.verdict-wrong {
		opacity: 0.55;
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

	/* The new draft blinks in, like a flashing notice */
	@keyframes flash {
		0% {
			opacity: 0;
			transform: scale(0.9);
		}
		30% {
			opacity: 1;
		}
		45% {
			opacity: 0.35;
		}
		60%,
		100% {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes slam {
		0% {
			opacity: 0;
			transform: translateY(-2.5rem) scale(2.4);
		}
		55% {
			opacity: 1;
			transform: translateY(0.15rem) scale(0.92);
		}
		70% {
			transform: translateY(-0.1rem) scale(1.06);
		}
		85% {
			transform: scale(0.98);
		}
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes splat {
		from {
			opacity: 0;
			transform: scale(0);
		}
		to {
			opacity: 0.22;
			transform: scale(1);
		}
	}

	@keyframes strike {
		from {
			scale: 0 1;
			opacity: 0;
		}
		to {
			scale: 1 1;
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.notice {
			animation: none;
		}

		.resolution {
			animation: none;
		}

		.stamp {
			animation: stamp-fade 200ms linear both;
		}

		.splat,
		.strike-line {
			animation: none;
		}

		.hurt {
			animation-duration: 1ms;
		}

		@keyframes stamp-fade {
			from {
				opacity: 0;
			}
			to {
				opacity: 1;
			}
		}
	}
</style>
