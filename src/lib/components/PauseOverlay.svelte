<!--
	Pause card shared by every mode. Place it inside the playfield wrapper (a `relative` element):
	it covers that wrapper with a dimmed layer and shows "Paused" with a Resume button, which gets
	focus so keyboard players can resume with Enter. Modes render it while paused, for example
	`{#if game.paused}<PauseOverlay onResume={() => game.resume()} />{/if}`, and can add their own
	buttons (restart, back to levels) through the children snippet. Modes where studying the board
	while paused would be an advantage pass `cover` to hide the playfield behind a solid layer.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import '#lib/styles/hackers.css';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';

	let {
		onResume,
		title,
		hint,
		resumeLabel,
		cover = false,
		terminal = false,
		children
	}: {
		onResume: () => void;
		/** Defaults to "Paused" */
		title?: string;
		/** Short line under the title; defaults to a generic hint, pass '' to hide it */
		hint?: string;
		/** Defaults to "Resume" */
		resumeLabel?: string;
		/** Hides the playfield behind a solid layer instead of dimming it */
		cover?: boolean;
		/** Green-on-black terminal look */
		terminal?: boolean;
		/** Extra buttons or controls shown under the Resume button */
		children?: Snippet;
	} = $props();

	const uid = $props.id();

	let resumeButton: HTMLButtonElement | undefined = $state();
	let overlay: HTMLDivElement | undefined = $state();

	const FOCUSABLE =
		'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	// Focus lands on Resume while paused, and goes back where it was once the game resumes.
	// Another dialog (the rotate hint) on top keeps focus until it closes.
	$effect(() => {
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		if (!document.querySelector('[role="alertdialog"][aria-modal="true"]')) {
			resumeButton?.focus();
		}
		return () => {
			if (previous?.isConnected) previous.focus();
		};
	});

	// The card behaves like a real dialog: Tab stays inside it, Escape resumes
	function onKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			onResume();
			return;
		}
		if (event.key !== 'Tab' || !overlay) return;
		const focusables = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
			(el) => el.getClientRects().length > 0 && el.tabIndex >= 0
		);
		if (focusables.length === 0) {
			event.preventDefault();
			overlay.focus();
			return;
		}
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		const active = document.activeElement;
		if (active === overlay || !active || !overlay.contains(active)) {
			event.preventDefault();
			(event.shiftKey ? last : first).focus();
			return;
		}
		if (event.shiftKey && active === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
	}

	const shownHint = $derived(hint ?? m.game_paused_hint());
</script>

<div
	bind:this={overlay}
	class="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center overflow-y-auto overscroll-contain rounded-[inherit] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pb-[max(1rem,env(safe-area-inset-bottom))] {terminal
		? 'hk-theme bg-black/90'
		: cover
			? 'bg-banner-slate'
			: 'bg-ink/40'}"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{uid}-title"
	tabindex="-1"
	onkeydown={onKeyDown}
>
	<div
		class="sticker pause-card my-auto flex max-h-full w-full max-w-xs flex-col items-center gap-3 overflow-y-auto overscroll-contain p-5 text-center sm:max-w-sm"
		style:--tilt="-1.5deg"
	>
		<span
			class="pause-badge grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-explosion-yellow shadow-(--shadow-hard-small)"
			aria-hidden="true"
		>
			<IconPause class="size-5" />
		</span>
		<h2
			id="{uid}-title"
			dir="auto"
			class="font-display text-2xl leading-tight font-bold sm:text-3xl"
		>
			{title ?? m.game_paused()}
		</h2>
		{#if shownHint}
			<p dir="auto" class="text-sm leading-snug opacity-90">{shownHint}</p>
		{/if}
		<button
			bind:this={resumeButton}
			type="button"
			class="btn-chunky min-h-10 w-full max-w-56 bg-explosion-yellow px-5 py-2 text-base sm:text-lg"
			onclick={onResume}
		>
			<IconPlay class="size-5 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
			{resumeLabel ?? m.game_resume()}
		</button>
		{#if children}
			<div
				class="flex w-full flex-col items-center gap-2 [&_.btn-chunky]:min-h-10 [&_.btn-chunky]:max-w-full"
			>
				{@render children()}
			</div>
		{/if}
	</div>
</div>

<style>
	.pause-card .pause-badge {
		color: #16213a;
	}

	.hk-theme .pause-card .pause-badge {
		color: var(--hk-green, var(--color-ink));
	}

	.pause-card {
		animation: pause-card-in 220ms ease-out both;
	}

	@keyframes pause-card-in {
		from {
			opacity: 0;
			translate: 0 8px;
		}
		to {
			opacity: 1;
			translate: 0 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pause-card {
			animation: none;
		}
	}
</style>
