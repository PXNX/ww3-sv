<!--
	The post's mood for the Border Shift HUD: a guard's face that turns from steady to wary,
	rattled and finally alarmed as reputation drops and the radio's campaign grows. Decorative,
	because the lives bar beside it already announces the reputation.
-->
<script lang="ts">
	import { moodFor } from '#lib/game/bordershift/visuals.js';

	let {
		reputation,
		max,
		destabilisation,
		reducedMotion = false
	}: {
		reputation: number;
		max: number;
		destabilisation: number;
		reducedMotion?: boolean;
	} = $props();

	const mood = $derived(moodFor(reputation, max, destabilisation));
	const ring = $derived(
		mood === 'alarm'
			? 'var(--color-tie-red)'
			: mood === 'rattled'
				? 'var(--color-explosion-yellow)'
				: mood === 'wary'
					? 'var(--color-mustard)'
					: 'var(--color-khaki)'
	);
</script>

<svg
	viewBox="0 0 40 40"
	class="bs-mood size-6 shrink-0 sm:size-7"
	class:calm={reducedMotion}
	class:alarm={mood === 'alarm'}
	aria-hidden="true"
	focusable="false"
>
	<circle cx="20" cy="20" r="18" fill={ring} opacity="0.22" />
	<circle
		cx="20"
		cy="20"
		r="18"
		fill="none"
		stroke={ring}
		stroke-width="2"
		stroke-dasharray={mood === 'alarm' ? '4 3' : undefined}
	/>
	<path
		d="M7 37 q13 -11 26 0"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path
		d="M10 15 q10 -8 20 0 l2 3 q-12 -3 -24 0 z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle
		cx="20"
		cy="21"
		r="9"
		fill="var(--color-skin)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	{#if mood === 'steady'}
		<circle cx="17" cy="20" r="1" fill="var(--color-ink)" />
		<circle cx="23" cy="20" r="1" fill="var(--color-ink)" />
		<path
			d="M17 25 q3 2.5 6 0"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
	{:else if mood === 'wary'}
		<path
			d="M15.5 18 l3 1 M24.5 18 l-3 1"
			stroke="var(--color-ink)"
			stroke-width="1.3"
			stroke-linecap="round"
		/>
		<circle cx="17" cy="21" r="1" fill="var(--color-ink)" />
		<circle cx="23" cy="21" r="1" fill="var(--color-ink)" />
		<path d="M17 25.5 h6" stroke="var(--color-ink)" stroke-width="1.4" stroke-linecap="round" />
	{:else if mood === 'rattled'}
		<path
			d="M15.5 17 l3 -0.5 M24.5 17 l-3 -0.5"
			stroke="var(--color-ink)"
			stroke-width="1.3"
			stroke-linecap="round"
		/>
		<circle
			cx="17"
			cy="21"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<circle
			cx="23"
			cy="21"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<circle cx="17" cy="21" r="0.9" fill="var(--color-ink)" />
		<circle cx="23" cy="21" r="0.9" fill="var(--color-ink)" />
		<path
			d="M17 26 q1.5 -1.5 3 0 q1.5 1.5 3 0"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
		/>
		<path
			class="bs-sweat"
			d="M28 17 q2 3 0 4 q-2 -1 0 -4"
			fill="#8ed0ec"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	{:else}
		<path
			d="M15.5 19 l3 3 M18.5 19 l-3 3 M21.5 19 l3 3 M24.5 19 l-3 3"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
		/>
		<ellipse cx="20" cy="27" rx="2.6" ry="2" fill="var(--color-ink)" />
		<path
			class="bs-sweat"
			d="M28 16 q2 3 0 4 q-2 -1 0 -4"
			fill="#8ed0ec"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	{/if}
</svg>

<style>
	.bs-sweat {
		animation: bs-sweat 2.4s ease-in-out infinite;
	}

	.bs-mood.alarm {
		animation: bs-mood-shake 0.9s ease-in-out infinite;
	}

	@keyframes bs-sweat {
		0%,
		100% {
			transform: translateY(0);
			opacity: 0.9;
		}
		60% {
			transform: translateY(2px);
			opacity: 0.4;
		}
	}

	@keyframes bs-mood-shake {
		0%,
		100% {
			transform: rotate(0deg);
		}
		25% {
			transform: rotate(-2deg);
		}
		75% {
			transform: rotate(2deg);
		}
	}

	.calm .bs-sweat,
	.calm.bs-mood.alarm {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.bs-sweat,
		.bs-mood.alarm {
			animation: none;
		}
	}
</style>
