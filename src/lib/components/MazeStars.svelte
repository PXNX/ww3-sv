<!--
	Three-star rating drawn as shapes: filled stars earned, outlined stars not (never color
	alone). Earned stars slam in one by one with a sparkle, unless motion is reduced.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';

	let { stars, class: className = 'size-5' }: { stars: number; class?: string } = $props();

	const reduced = prefersReducedMotion();
	/** Milliseconds between two stars, and the lead-in before the first one */
	const STAGGER = 220;
	const LEAD = 260;

	// One sparkle per earned star, timed with its slam
	onMount(() => {
		if (reduced || stars <= 0) return;
		const sound = soundManager();
		const timers = Array.from({ length: Math.min(stars, 3) }, (_, index) =>
			setTimeout(() => sound.play('star-earn', 0.2 + index * 0.3), LEAD + index * STAGGER)
		);
		return () => timers.forEach(clearTimeout);
	});
</script>

<span class="inline-flex items-center gap-0.5" role="img" aria-label={m.maze_stars({ stars })}>
	{#each [1, 2, 3] as index (index)}
		<svg
			viewBox="0 0 24 24"
			class="{className} {index <= stars && !reduced ? 'star-slam' : ''}"
			style:animation-delay="{LEAD + (index - 1) * STAGGER}ms"
			aria-hidden="true"
		>
			<path
				d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
				fill={index <= stars ? 'var(--color-explosion-yellow)' : 'var(--color-paper)'}
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
				stroke-dasharray={index <= stars ? undefined : '3 2'}
			/>
		</svg>
	{/each}
</span>

<style>
	.star-slam {
		animation: star-slam 420ms cubic-bezier(0.2, 1.5, 0.4, 1) both;
		transform-origin: center;
	}
	@keyframes star-slam {
		0% {
			transform: scale(2.4) rotate(-35deg);
			opacity: 0;
		}
		55% {
			transform: scale(0.85) rotate(6deg);
			opacity: 1;
		}
		80% {
			transform: scale(1.08) rotate(-2deg);
		}
		100% {
			transform: scale(1) rotate(0);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.star-slam {
			animation: none;
		}
	}
</style>
