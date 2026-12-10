<!--
	Three-star rating drawn as stamped stars: filled and inked for earned stars, a bare dashed
	outline for the ones not earned (never color alone). Earned stars slam in one by one, unless
	motion is reduced.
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
	const TILTS = [-7, 4, -2];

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
		{@const earned = index <= stars}
		<svg
			viewBox="0 0 24 24"
			class="{className} {earned && !reduced ? 'star-slam' : ''}"
			style:animation-delay="{LEAD + (index - 1) * STAGGER}ms"
			aria-hidden="true"
		>
			<circle
				cx="12"
				cy="12"
				r="10.6"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				stroke-opacity={earned ? 0.42 : 0.2}
				stroke-dasharray="1.8 1.4"
			/>
			<g transform="rotate({TILTS[index - 1]} 12 12)">
				<path
					d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
					fill={earned ? 'var(--color-explosion-yellow)' : 'var(--color-paper)'}
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
					stroke-dasharray={earned ? undefined : '3 2'}
				/>
				{#if earned}
					<!-- Ink speckles: a stamped star is never clean -->
					<circle cx="8.6" cy="13.4" r="0.5" fill="var(--color-ink)" opacity="0.25" />
					<circle cx="15.1" cy="9.4" r="0.36" fill="var(--color-ink)" opacity="0.2" />
					<circle cx="13.8" cy="14.9" r="0.3" fill="var(--color-ink)" opacity="0.18" />
				{/if}
			</g>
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
