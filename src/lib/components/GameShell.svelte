<!--
	Shared frame for every game page: a back link to the start screen and a slate header banner
	with the mode name and the current score. The game itself goes in the default slot. While a
	game is running (`confirmLeave`) the back link asks once more before throwing it away, unless
	the page passes `onQuit`: then the back link ends the run as a loss, showing the game over
	screen the game already has. Whatever sound is still playing stops when the page is left. Immersive games fill the whole
	viewport instead: the controls and a small score badge float above the playfield, and the
	`--hud-top` variable tells the game how far down its own overlays start to stay clear of them;
	`--hud-left` and `--hud-right` keep overlays along the top edge clear of the corners, where
	Telegram's full screen puts its own buttons. Landscape games also go full screen on phones while immersive, hiding the browser bars.
	`fitKeyboard` keeps an immersive page with a text field inside the area the on-screen keyboard leaves.
	A `compact` page puts the back link and the actions into the banner, one row instead of two, for
	games whose board needs the height; `back={false}` drops the back link, for a game opened from a
	chat's game message that has nowhere to go back to. A game with its own level or difficulty
	choice passes `backTo` while playing, so the back link returns to that choice instead of the
	start screen. `backStyle="terminal"` draws the back link as a green-on-black terminal button
	(`< menu`, always with its text) for games with their own full-screen look.
	A page opened from a chat's game message runs in Telegram's game browser, where every pixel of
	height counts and there is no start screen: it always gets the slim banner and no back link.
	The game area is a size container, so a playfield with a fixed aspect ratio can cap its width
	with `100cqh` and always fit the height that is left under the banner.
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
		/** Not immersive: the back link and the actions sit in a slimmer banner instead of a row above it */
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
		terminalBack ? 'hk-back' : 'btn-chunky min-h-8 min-w-8 px-2 py-1 text-sm sm:px-3'
	);
	const labelClass = (confirming: boolean) =>
		terminalBack ? '' : confirming ? '' : 'hidden sm:inline';

	const quit = $derived(confirmLeave && !backTo ? onQuit : undefined);

	function askAgain() {
		confirmingLeave = true;
		clearTimeout(confirmTimer);
		confirmTimer = setTimeout(() => (confirmingLeave = false), CONFIRM_MS);
	}

	// A running game is only left on the second tap within a few seconds
	function onBack(event: MouseEvent) {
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
					<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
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
					<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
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
					<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
				{/if}
				<span class={labelClass(confirmingLeave)}>
					{confirmingLeave ? m.game_back_confirm() : m.game_back()}
				</span>
			</a>
		{/if}
	{/if}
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
		: `juice-shake mx-auto flex h-dvh ${wide ? 'max-w-none' : 'max-w-3xl'} flex-col gap-2 overflow-hidden px-2 pt-[calc(0.5rem+var(--top-inset))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] [--hud-left:0.5rem] [--hud-right:0.5rem] [--hud-top:0.5rem] sm:gap-3 sm:px-3 sm:pt-[calc(0.75rem+var(--top-inset))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))]`}
>
	<!-- Without a back link or actions the row above the banner would only be empty space -->
	{#if immersive || (!compact && (back || actions))}
		<div
			class={immersive
				? 'pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 pt-[calc(0.5rem+var(--top-inset))] pr-(--hud-right) pl-(--hud-left) *:pointer-events-auto'
				: 'flex items-center justify-between gap-2 pr-(--top-right-inset) pl-(--top-left-inset)'}
		>
			<div class="flex items-center gap-2">
				{@render backLink()}
				{#if immersive && score !== undefined}
					<div
						class="flex items-baseline gap-2 rounded-[10px_6px_12px_8px] border-3 border-ink bg-banner-slate px-2 py-1 font-display leading-none font-bold text-paper shadow-[3px_3px_0_var(--color-ink)]"
					>
						<span class="sr-only">{m.game_score()}</span>
						{#key score}
							<span class="pop-in text-lg tabular-nums">{score}</span>
						{/key}
						{#if best}
							{#key best}
								<span class="pop-in text-xs opacity-90">{m.game_best()}: {best}</span>
							{/key}
						{/if}
					</div>
				{/if}
			</div>
			<!-- Header buttons stay at least 32px, a comfortable tap on a small phone -->
			<div class="flex items-center gap-2 [&_.btn-chunky]:min-h-8 [&_.btn-chunky]:min-w-8">
				{@render actions?.()}
			</div>
		</div>
	{/if}

	{#if immersive}
		<h1 class="sr-only">{title}</h1>
	{:else if compact}
		<header
			class="game-banner ms-(--top-left-inset) me-(--top-right-inset) flex items-center gap-2 [&_.btn-chunky]:min-h-8 [&_.btn-chunky]:min-w-8 rounded-[14px_8px_16px_10px] border-3 border-ink bg-banner-slate ps-1.5 pe-3 pt-2.5 pb-1 text-paper shadow-[4px_4px_0_var(--color-ink)] sm:gap-3 sm:ps-2 sm:pe-4 sm:pt-3"
		>
			{@render backLink()}
			<h1
				class="min-w-0 flex-1 truncate text-lg leading-tight font-bold sm:text-2xl {back
					? ''
					: 'ps-1.5'}"
			>
				{title}
			</h1>
			{@render actions?.()}
			{#if score !== undefined}
				<div class="score-pod flex-row items-baseline gap-2 font-display leading-none">
					{#if best}
						{#key best}
							<span class="pop-in text-xs font-bold opacity-90">{m.game_best()}: {best}</span>
						{/key}
					{/if}
					<span class="sr-only">{m.game_score()}</span>
					{#key score}
						<span class="pop-in text-2xl font-bold tabular-nums sm:text-3xl">{score}</span>
					{/key}
				</div>
			{/if}
		</header>
	{:else}
		<header
			class="game-banner {wide
				? '[@media(max-height:520px)]:hidden'
				: ''} flex items-center justify-between gap-3 rounded-[14px_8px_16px_10px] border-3 border-ink bg-banner-slate px-3 pt-2.5 pb-1.5 text-paper shadow-[4px_4px_0_var(--color-ink)] sm:px-4 sm:pt-3 sm:pb-2"
		>
			<h1 class="text-xl leading-tight font-bold sm:text-2xl lg:text-3xl">{title}</h1>
			{#if score !== undefined}
				<div class="score-pod font-display leading-none">
					<span class="eyebrow">{m.game_score()}</span>
					{#key score}
						<span class="pop-in text-3xl font-bold tabular-nums">{score}</span>
					{/key}
					{#if best}
						{#key best}
							<span class="pop-in text-xs font-bold opacity-90">{m.game_best()}: {best}</span>
						{/key}
					{/if}
				</div>
			{/if}
		</header>
	{/if}

	<div
		class={immersive
			? 'game-enter absolute inset-0 flex flex-col overflow-hidden'
			: 'game-enter [container-type:size] flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto sm:gap-3'}
	>
		{@render children()}
	</div>
</main>
