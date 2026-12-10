<!--
	One drone of the plant's three contracts, drawn as a flat technical illustration. With a
	progress below 1 it is the drone half built on the assembly line: the finished silhouette
	shows as a dashed ghost and the parts appear one after another (hull, arms, rotors, canopy,
	livery). It renders a <g>, so it can sit inside another SVG or be wrapped in one.
-->
<script lang="ts">
	import type { DroneId } from '#lib/game/droneworks/config.js';
	import { DRONE_ACCENT } from '#lib/game/droneworks/visuals.js';

	let {
		drone,
		progress = 1,
		x = 0,
		y = 0,
		scale = 1,
		reducedMotion = false
	}: {
		drone: DroneId;
		/** 0 to 1: how much of the drone is built, 1 for a finished one */
		progress?: number;
		x?: number;
		y?: number;
		scale?: number;
		reducedMotion?: boolean;
	} = $props();

	const ink = 'var(--color-ink)';
	const accent = $derived(DRONE_ACCENT[drone]);
	const rotors = $derived(
		drone === 'freyja'
			? [
					[-15, -10],
					[15, -10],
					[-15, 10],
					[15, 10]
				]
			: drone === 'pelikan'
				? [
						[-16, -8],
						[16, -8],
						[-16, 8],
						[16, 8]
					]
				: [
						[-18, -7],
						[18, -7],
						[-18, 7],
						[18, 7]
					]
	);
</script>

<g
	transform="translate({x} {y}) scale({scale})"
	class="drone"
	class:drone-calm={reducedMotion}
	aria-hidden="true"
>
	<!-- the finished silhouette, as a dashed ghost while the drone is still being built -->
	{#if progress < 1}
		<g fill="none" stroke={ink} stroke-width="1" stroke-dasharray="2 2.4" opacity="0.3">
			<ellipse cx="0" cy="0" rx="9" ry="4.4" />
			{#each rotors as [rx, ry], index (index)}
				<circle cx={rx} cy={ry} r="5" />
				<path d="M{rx * 0.5} {ry * 0.5} L{rx} {ry}" />
			{/each}
		</g>
	{/if}

	<!-- arms out to the rotor pods -->
	{#if progress > 0.22}
		<g stroke={ink} stroke-width="2.4" stroke-linecap="round">
			{#each rotors as [rx, ry], index (index)}
				<path d="M{rx * 0.34} {ry * 0.3} L{rx * 0.86} {ry * 0.86}" />
			{/each}
		</g>
	{/if}

	<!-- rotor pods and blades -->
	{#if progress > 0.44}
		{#each rotors as [rx, ry], index (index)}
			<g transform="translate({rx} {ry})">
				<circle r="2.3" fill="#4a4f5a" stroke={ink} stroke-width="1.4" />
				<circle r="0.8" fill="#9aa3aa" />
				<g class="rotor" style:animation-delay="{-index * 0.09}s">
					<ellipse
						rx="7.2"
						ry="1.6"
						fill="#c8ced6"
						fill-opacity="0.85"
						stroke={ink}
						stroke-width="0.8"
					/>
					<ellipse
						rx="1.6"
						ry="7.2"
						fill="#c8ced6"
						fill-opacity="0.5"
						stroke={ink}
						stroke-width="0.8"
					/>
				</g>
			</g>
		{/each}
	{/if}

	<!-- the hull, different for every contract -->
	{#if progress > 0.06}
		{#if drone === 'flamingo'}
			<path
				d="M-6 -1 L-13 -5 L-15 -4 L-9 0 Z"
				fill="#f2ecda"
				stroke={ink}
				stroke-width="1.6"
				stroke-linejoin="round"
			/>
			<path
				d="M-9 0 Q-4 -3.6 8 -2.2 L12 0 L8 2.2 Q-4 3.6 -9 0 Z"
				fill="#f2ecda"
				stroke={ink}
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path
				d="M8 -2.2 Q10.4 -1.2 12 0 Q10.4 1.2 8 2.2 Z"
				fill="#4a4f5a"
				stroke={ink}
				stroke-width="1.2"
			/>
		{:else if drone === 'freyja'}
			<path
				d="M-7 -2 L-13 -6 L-14 0 L-13 6 L-7 2 Z"
				fill="#8a6a4a"
				stroke={ink}
				stroke-width="1.6"
				stroke-linejoin="round"
			/>
			<path
				d="M-10 0 Q-6 -5 7 -3.6 L11 0 L7 3.6 Q-6 5 -10 0 Z"
				fill="#ddb93c"
				stroke={ink}
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path d="M-3 -3.2 L5 -2.4 L5 2.4 L-3 3.2 Z" fill="#4a4f5a" stroke={ink} stroke-width="1.1" />
		{:else}
			<path
				d="M-9 -1 L-14 -5 L-14 4 Z"
				fill="#3a6f96"
				stroke={ink}
				stroke-width="1.6"
				stroke-linejoin="round"
			/>
			<path
				d="M-11 0 Q-8 -4 6 -4 L11 -1 L11 1 L6 4 Q-8 4 -11 0 Z"
				fill="#4fa8d8"
				stroke={ink}
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path d="M-4 4 H5 V7.4 H-4 Z" fill="#c8ced6" stroke={ink} stroke-width="1.4" />
		{/if}
	{/if}

	<!-- canopy -->
	{#if progress > 0.64}
		{#if drone === 'flamingo'}
			<path d="M1 -2 Q6 -1.8 8.4 0 Q6 1.4 1 1.2 Z" fill="#7dd3fc" stroke={ink} stroke-width="1.1" />
		{:else if drone === 'freyja'}
			<path
				d="M5 -2.6 Q8.6 -1.6 9.8 0 Q8.6 1.6 5 2.6 Z"
				fill="#7dd3fc"
				stroke={ink}
				stroke-width="1.1"
			/>
		{:else}
			<path
				d="M6 -2.6 Q9.2 -1.4 10.2 0 Q9.2 1.4 6 2.6 Z"
				fill="#7dd3fc"
				stroke={ink}
				stroke-width="1.1"
			/>
		{/if}
	{/if}

	<!-- livery: the contract colour on the nose and the tail -->
	{#if progress > 0.84}
		{#if drone === 'flamingo'}
			<path
				d="M-9 0 Q-6.4 -1.5 -3.4 -1 L-3.4 1 Q-6.4 1.5 -9 0 Z"
				fill={accent}
				stroke={ink}
				stroke-width="1"
			/>
			<path d="M-6 -1 L-12 -4.4" stroke={accent} stroke-width="1.6" stroke-linecap="round" />
		{:else if drone === 'freyja'}
			<path
				d="M-10 0 Q-7 -2 -4 -2 L-4 2 Q-7 2 -10 0 Z"
				fill={accent}
				stroke={ink}
				stroke-width="1"
			/>
			<path d="M-1 -3.2 L1 -3.2 L1 3.2 L-1 3.2 Z" fill={accent} opacity="0.85" />
		{:else}
			<path
				d="M-11 0 Q-8.4 -1.8 -5 -2 L-5 2 Q-8.4 1.8 -11 0 Z"
				fill={accent}
				stroke={ink}
				stroke-width="1"
			/>
			<rect x="-1" y="4" width="3" height="3.4" fill={accent} stroke={ink} stroke-width="0.8" />
		{/if}
	{/if}
</g>

<style>
	.rotor {
		transform-box: fill-box;
		transform-origin: center;
		animation: rotor-spin 0.5s linear infinite;
	}

	.drone-calm .rotor {
		animation: none;
	}

	@keyframes rotor-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rotor {
			animation: none;
		}
	}
</style>
