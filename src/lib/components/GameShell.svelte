<!--
	Shared frame for every game page: a Field HQ top bar with the game title, score/best chips and
	the page's actions, plus the playfield itself. While a game is running (`confirmLeave`) the back
	link asks once more before throwing it away, unless the page passes `onQuit`: then the back link
	ends the run as a loss, showing the game over screen the game already has. Whatever sound is
	still playing stops when the page is left. Immersive games fill the whole viewport instead: the
	controls and compact score/best chips float above the playfield, and the `--hud-top` variable
	tells the game how far down its own overlays start to stay clear of them; `--hud-left` and
	`--hud-right` keep overlays along the top edge clear of the corners, where Telegram's full
	screen puts its own buttons. Landscape games also go full screen on phones while immersive,
	hiding the browser bars. `fitKeyboard` keeps an immersive page with a text field inside the area
	the on-screen keyboard leaves.
	A `compact` page uses the same top bar with tighter spacing for games whose board needs the
	height; `back={false}` drops the back link, for a game opened from a chat's game message that
	has nowhere to go back to. A game with its own level or difficulty choice passes `backTo` while
	playing, so the back link returns to that choice instead of the start screen.
	`backStyle="terminal"` draws the back link as a green-on-black terminal button (`< menu`,
	always with its text) for games with their own full-screen look. A page opened from a chat's
	game message runs in Telegram's game browser, where every pixel of height counts and there is
	no start screen: it always gets the slim header and no back link. On short sideways screens a
	wide page drops the title and score chips and keeps just the controls above the playfield.
	The game area is a size container, so a playfield with a fixed aspect ratio can cap its width
	with `100cqh` and always fit the height that is left under the header.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onDestroy, onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import { m } from '#lib/paraglide/messages.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { telemetry } from '#lib/services/telemetry.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import '#lib/styles/hackers.css';
	import IconArrowLeft from '~icons/lucide/arrow-left';

	let {
		title,
		score,
		best,
		actions,
		confirmLeave = false,
		onQuit,
		wide = false,
		immersive = false,
		landscape = false,
		compact: compactProp = false,
		back: backProp = true,
		backTo,
		backStyle = 'default',
		fitKeyboard = false,
		children
	}: {
		title: string;
		score?: number;
		best?: number | null;
		/** Extra header controls, such as a pause button */
		actions?: Snippet;
		/** True while a game is in progress: the back link then needs a second tap to leave */
		confirmLeave?: boolean;
		/** Ends the running game as a loss instead of leaving the page */
		onQuit?: () => void;
		/** Landscape games: use the full width and drop the banner on short (sideways phone) screens */
		wide?: boolean;
		/** The game fills the whole viewport; the back link and the actions float on top of it */
		immersive?: boolean;
		/** Played sideways: while immersive, phones go full screen and lock to landscape */
		landscape?: boolean;
		/** Not immersive: the top bar uses tighter spacing for boards that need the height */
		compact?: boolean;
		/** Shows the back link to the start screen */
		back?: boolean;
		/** The game's own level or difficulty choice: the back link returns there instead of the start screen */
		backTo?: () => void;
		/** 'terminal' swaps the chunky back button for a green-on-black terminal one */
		backStyle?: 'default' | 'terminal';
		/** Immersive pages with a text field: the frame follows the visible area above the on-screen keyboard */
		fitKeyboard?: boolean;
		children: Snippet;
	} = $props();

	// Telegram's game browser: nowhere to go back to, and the board needs the height
	const groupGame = telegram().groupGame !== null;
	const compact = $derived(compactProp || groupGame);
	const back = $derived(backProp && !groupGame);

	// One game_open event per mode visit, from the frame every play page already shares
	onMount(() => {
		const path = page.url.pathname;
		if (path.startsWith('/play/')) {
			telemetry.track('game_open', { mode: path.split('/')[2] ?? 'unknown' });
		}
	});

	const CONFIRM_MS = 3000;
	let confirmingLeave = $state(false);
	let confirmTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(confirmTimer));

	// A page that can end its own run takes over the back link while that run is going; a page with
	// its own level or difficulty choice goes back there, which is not a loss
	const terminalBack = $derived(backStyle === 'terminal');
	const backClass = $derived(
		terminalBack
			? 'hk-back shrink-0'
			: 'btn-chunky min-h-9 min-w-9 shrink-0 justify-center px-1.5 py-1 text-sm sm:px-3'
	);
	const labelClass = (confirming: boolean) =>
		terminalBack ? '' : confirming ? '' : 'hidden sm:inline';

	const quit = $derived(confirmLeave && !backTo ? onQuit : undefined);

	function askAgain() {
		confirmingLeave = true;
		clearTimeout(confirmTimer);
		confirmTimer = setTimeout(() => (confirmingLeave = false), CONFIRM_MS);
	}

	// A running game is only left on the second tap within a few seconds; modified clicks
	// (new tab, download, ...) keep their normal browser behaviour
	function onBack(event: MouseEvent) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		if (!confirmLeave || confirmingLeave) return;
		event.preventDefault();
		askAgain();
	}

	// The same second tap, but back to the game's own choice screen
	function onBackTo() {
		if (confirmLeave && !confirmingLeave) {
			askAgain();
			return;
		}
		backTo?.();
	}

	$effect(() => {
		if (!confirmLeave) confirmingLeave = false;
	});

	// Runs right after the tap that started the game, which still counts as the gesture that full
	// screen needs
	$effect(() => {
		if (!immersive || !landscape) return;
		void enterLandscape();
		return () => leaveLandscape();
	});

	// The on-screen keyboard shrinks the visible area without moving fixed elements on iOS, and moves
	// the page under them on some Android browsers. Pinning the frame to the visual viewport keeps
	// the text field right above the keyboard and stops the page jumping when it opens or closes.
	let viewport = $state<{ top: number; height: number } | null>(null);
	$effect(() => {
		const visual = window.visualViewport;
		if (!immersive || !fitKeyboard || !visual) return;
		let frame = 0;
		const measure = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const keyboard = window.innerHeight - visual.height > 80;
				viewport = keyboard ? { top: visual.offsetTop, height: visual.height } : null;
				if (keyboard && window.scrollY !== 0 && visual.offsetTop === 0) window.scrollTo(0, 0);
			});
		};
		measure();
		visual.addEventListener('resize', measure);
		visual.addEventListener('scroll', measure);
		return () => {
			cancelAnimationFrame(frame);
			visual.removeEventListener('resize', measure);
			visual.removeEventListener('scroll', measure);
			viewport = null;
		};
	});

	// Nothing a game started (a voice line, a long explosion) keeps sounding on the next page
	$effect(() => () => soundManager().stopAll());

	// Pull-to-refresh would reload the page and throw the run away, so a play page locks it
	$effect(() => {
		document.documentElement.dataset.pullLock = '';
		return () => delete document.documentElement.dataset.pullLock;
	});
</script>

{#snippet backLink()}
	{#if back}
		{#if quit}
			<button type="button" class={backClass} aria-label={m.game_back()} onclick={quit}>
				{#if terminalBack}
					<span class="hk-back-arrow" aria-hidden="true">&lt;</span>
				{:else}
					<IconArrowLeft class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
				{/if}
				<span class={labelClass(false)}>{m.game_back()}</span>
			</button>
		{:else if backTo}
			<button
				type="button"
				class={backClass}
				class:bg-explosion-yellow={confirmingLeave && !terminalBack}
				class:hk-back-confirm={confirmingLeave && terminalBack}
				aria-label={confirmingLeave ? m.game_back_confirm() : m.game_back()}
				onclick={onBackTo}
			>
				{#if terminalBack}
					<span class="hk-back-arrow" aria-hidden="true">&lt;</span>
				{:else}
					<IconArrowLeft class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
				{/if}
				<span class={labelClass(confirmingLeave)}>
					{confirmingLeave ? m.game_back_confirm() : m.game_back()}
				</span>
			</button>
		{:else}
			<a
				href={resolve('/')}
				class={backClass}
				class:bg-explosion-yellow={confirmingLeave && !terminalBack}
				class:hk-back-confirm={confirmingLeave && terminalBack}
				aria-label={confirmingLeave ? m.game_back_confirm() : m.game_back()}
				onclick={onBack}
			>
				{#if terminalBack}
					<span class="hk-back-arrow" aria-hidden="true">&lt;</span>
				{:else}
					<IconArrowLeft class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
				{/if}
				<span class={labelClass(confirmingLeave)}>
					{confirmingLeave ? m.game_back_confirm() : m.game_back()}
				</span>
			</a>
		{/if}
	{/if}
{/snippet}

{#snippet scoreChips(small: boolean)}
	<div
		class="flex max-w-full flex-wrap items-center {small
			? 'gap-1'
			: 'gap-1.5'} font-display leading-none"
	>
		<span
			class="inline-flex {small
				? 'min-h-7 gap-1 px-1.5 py-0.5'
				: 'min-h-8 gap-1.5 px-2.5 py-1'} items-center rounded-full border-2 border-ink bg-paper text-ink shadow-(--shadow-hard-small)"
		>
			<span
				class="{small ? 'text-[0.55rem]' : 'text-[0.6rem]'} font-extrabold uppercase opacity-70"
			>
				{m.game_score()}
			</span>
			{#key score}
				<span
					class="pop-in {small
						? 'text-sm'
						: 'text-lg sm:text-xl'} leading-none font-bold tabular-nums"
				>
					{score}
				</span>
			{/key}
		</span>
		{#if best}
			<span
				class="inline-flex {small
					? 'min-h-7 gap-1 px-1.5 py-0.5'
					: 'min-h-8 gap-1.5 px-2.5 py-1'} items-center rounded-full border-2 border-ink bg-explosion-yellow text-ink shadow-(--shadow-hard-small)"
			>
				<span
					class="{small ? 'text-[0.55rem]' : 'text-[0.6rem]'} font-extrabold uppercase opacity-70"
				>
					{m.game_best()}
				</span>
				{#key best}
					<span
						class="pop-in {small ? 'text-xs' : 'text-base'} leading-none font-bold tabular-nums"
					>
						{best}
					</span>
				{/key}
			</span>
		{/if}
	</div>
{/snippet}

<svelte:head>
	<title>{title}</title>
</svelte:head>

<main
	style:top={viewport ? `${viewport.top}px` : undefined}
	style:height={viewport ? `${viewport.height}px` : undefined}
	style:bottom={viewport ? 'auto' : undefined}
	class={immersive
		? 'juice-shake fixed inset-0 overflow-hidden [--hud-left:calc(0.5rem+var(--top-left-inset))] [--hud-right:calc(0.5rem+var(--top-right-inset))] [--hud-top:calc(3.25rem+var(--top-inset))]'
		: `juice-shake mx-auto flex h-dvh w-full ${wide ? 'max-w-none' : 'max-w-3xl'} flex-col gap-2 overflow-hidden pt-[calc(0.5rem+var(--top-inset))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] [--hud-left:0.5rem] [--hud-right:0.5rem] [--hud-top:0.5rem] sm:gap-3 sm:pt-[calc(0.75rem+var(--top-inset))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pl-[max(0.75rem,env(safe-area-inset-left))] sm:pr-[max(0.75rem,env(safe-area-inset-right))]`}
>
	<span class="sr-only" role="status">{confirmingLeave ? m.game_back_confirm() : ''}</span>
	{#if immersive}
		<div
			class="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 pt-[calc(0.5rem+var(--top-inset))] pr-(--hud-right) pl-(--hud-left) *:pointer-events-auto"
		>
			<div class="flex min-w-0 items-center gap-2">
				{@render backLink()}
				{#if score !== undefined}
					{@render scoreChips(true)}
				{/if}
			</div>
			<div class="game-actions flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
				{@render actions?.()}
			</div>
		</div>
		<h1 class="sr-only" dir="auto">{title}</h1>
	{:else}
		<div class="game-bar-frame flex w-full shrink-0 justify-center">
			<header
				class="game-banner game-bar relative z-20 flex w-full shrink-0 flex-wrap items-center gap-x-2 gap-y-2 border-3 border-ink bg-banner-slate text-paper shadow-(--shadow-hard) {compact
					? 'game-bar-compact gap-y-1.5 px-2 pt-2.5 pb-2 sm:gap-x-3 sm:px-3 sm:pt-3.5 sm:pb-2.5'
					: 'px-2.5 pt-3.5 pb-2.5 sm:gap-x-3 sm:px-4 sm:pt-4 sm:pb-3'} {wide && !compact
					? 'game-bar-wide'
					: ''}"
			>
				{#if back}
					{@render backLink()}
				{/if}
				<h1
					dir="auto"
					class="game-bar-title grow font-display leading-tight font-bold text-balance break-words {compact
						? 'min-w-16 basis-0 text-base sm:text-xl'
						: 'min-w-0 basis-24 text-lg sm:text-2xl'}"
				>
					{title}
				</h1>
				{#if actions}
					<div
						class="game-actions ms-auto flex max-w-full min-w-0 shrink-0 flex-wrap items-center justify-end gap-1.5"
					>
						{@render actions()}
					</div>
				{/if}
				{#if score !== undefined}
					<div
						class="game-bar-score ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5"
					>
						{@render scoreChips(compact)}
					</div>
				{/if}
			</header>
		</div>
	{/if}

	<div
		class={immersive
			? 'game-enter absolute inset-0 flex flex-col overflow-hidden'
			: 'game-enter [container-type:size] flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto sm:gap-3'}
	>
		{@render children()}
	</div>
</main>

<style>
	.game-bar-frame {
		padding-left: max(0px, calc(var(--top-left-inset) - env(safe-area-inset-left)));
		padding-right: max(0px, calc(var(--top-right-inset) - env(safe-area-inset-right)));
	}

	.game-bar {
		border-radius: var(--panel-radius, 16px 10px 18px 8px);
		animation: game-bar-in 240ms ease-out both;
	}

	@keyframes game-bar-in {
		from {
			opacity: 0;
			translate: 0 -6px;
		}
		to {
			opacity: 1;
			translate: 0 0;
		}
	}

	.game-actions :global(.btn-chunky) {
		min-height: 2.25rem;
		min-width: 2.25rem;
		gap: 0.375rem;
		padding: 0.25rem 0.375rem;
		font-size: 0.875rem;
	}

	@media (min-width: 40rem) {
		.game-actions :global(.btn-chunky) {
			padding-inline: 0.75rem;
		}
	}

	@media (max-height: 520px) {
		.game-bar-compact {
			padding-top: 0.375rem;
			padding-bottom: 0.375rem;
			row-gap: 0.25rem;
		}

		.game-bar-wide {
			padding: 0;
			border-width: 0;
			border-radius: 0;
			background: transparent;
			box-shadow: none;
		}

		.game-bar-wide::before {
			display: none;
		}

		.game-bar-wide .game-bar-title {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			white-space: nowrap;
			clip-path: inset(50%);
		}

		.game-bar-wide .game-bar-score {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.game-bar {
			animation: none;
		}
	}
</style>
