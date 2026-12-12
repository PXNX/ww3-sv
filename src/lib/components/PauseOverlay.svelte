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

	let resumeButton: HTMLButtonElement | undefined = $state();
	let overlay: HTMLDivElement | undefined = $state();

	// Focus lands on Resume while paused, and goes back where it was once the game resumes
	$effect(() => {
		const previous = document.activeElement as HTMLElement | null;
		resumeButton?.focus();
		return () => previous?.focus?.();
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
		const focusables = [
			...overlay.querySelectorAll<HTMLElement>(
				'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
			)
		].filter((el) => el.getClientRects().length > 0);
		if (focusables.length === 0) return;
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	const shownHint = $derived(hint ?? m.game_paused_hint());
</script>

<div
	bind:this={overlay}
	class="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center rounded-[inherit] p-4 {terminal
		? 'hk-theme bg-black/90'
		: cover
			? 'bg-banner-slate'
			: 'bg-ink/40'}"
	role="dialog"
	aria-modal="true"
	aria-labelledby="pause-overlay-title"
	tabindex="-1"
	onkeydown={onKeyDown}
>
	<div
		class="sticker pop-in flex max-w-xs flex-col items-center gap-3 p-5 text-center"
		style:--tilt="-1.5deg"
	>
		<h2 id="pause-overlay-title" dir="auto" class="font-display text-3xl font-bold">
			{title ?? m.game_paused()}
		</h2>
		{#if shownHint}
			<p dir="auto" class="text-sm leading-snug">{shownHint}</p>
		{/if}
		<button
			bind:this={resumeButton}
			type="button"
			class="btn-chunky min-w-44 bg-explosion-yellow text-lg"
			onclick={onResume}
		>
			<IconPlay class="size-5" aria-hidden="true" />
			{resumeLabel ?? m.game_resume()}
		</button>
		{@render children?.()}
	</div>
</div>
