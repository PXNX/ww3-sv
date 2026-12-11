<!--
	The general on the tribune: a small hand-inked figure whose face and arms follow the parade.
	He waves while his mood holds, salutes a clean cue, sighs at a bad one and panics when the
	last mood point is gone. Purely decorative, so the whole drawing is hidden from screen
	readers; the mood itself is announced by the lives bar and the toasts. The idle bob is
	ambient motion and stops under reduced motion.
-->
<script lang="ts">
	import type { GeneralPose } from '#lib/game/redsquare/scene.js';

	let { pose, reducedMotion = false }: { pose: GeneralPose; reducedMotion?: boolean } = $props();
</script>

<svg
	viewBox="0 0 48 60"
	class="general block h-11 w-9 sm:h-14 sm:w-11"
	class:calm={reducedMotion}
	class:saluting={pose === 'salute'}
	aria-hidden="true"
	focusable="false"
>
	<!-- boots -->
	<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
		<rect x="14" y="51" width="8" height="6" rx="1.5" fill="#2b2622" />
		<rect x="26" y="51" width="8" height="6" rx="1.5" fill="#2b2622" />
	</g>

	<!-- arms behind the coat -->
	<g stroke="var(--color-ink)" stroke-width="1.6" stroke-linecap="round" fill="none">
		{#if pose === 'wave'}
			<path d="M13 29 L10 43" />
			<path d="M35 29 L41 18" />
			<circle cx="42" cy="16" r="2.6" fill="var(--color-skin)" />
			<circle cx="10" cy="44" r="2.6" fill="var(--color-skin)" />
		{:else if pose === 'salute'}
			<path d="M13 29 L10 43" />
			<path d="M35 29 L39 23 L34 15" />
			<circle cx="33.5" cy="14" r="2.6" fill="var(--color-skin)" />
			<circle cx="10" cy="44" r="2.6" fill="var(--color-skin)" />
		{:else if pose === 'sigh'}
			<path d="M13 29 L11 44" />
			<path d="M35 29 L37 44" />
			<circle cx="11" cy="45" r="2.6" fill="var(--color-skin)" />
			<circle cx="37" cy="45" r="2.6" fill="var(--color-skin)" />
		{:else if pose === 'cross'}
			<path d="M13 31 L35 38" />
			<path d="M35 31 L13 38" />
			<circle cx="12" cy="38.5" r="2.6" fill="var(--color-skin)" />
			<circle cx="36" cy="38.5" r="2.6" fill="var(--color-skin)" />
		{:else if pose === 'frown'}
			<path d="M13 29 L9 37 L14 40" />
			<path d="M35 29 L39 37 L34 40" />
			<circle cx="14.5" cy="40.5" r="2.6" fill="var(--color-skin)" />
			<circle cx="33.5" cy="40.5" r="2.6" fill="var(--color-skin)" />
		{:else}
			<path d="M13 29 L12 15" />
			<path d="M35 29 L36 15" />
			<circle cx="12" cy="13.5" r="2.6" fill="var(--color-skin)" />
			<circle cx="36" cy="13.5" r="2.6" fill="var(--color-skin)" />
		{/if}
	</g>

	<!-- coat -->
	<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
		<path d="M13 27 L35 27 L38 52 L10 52 Z" fill="#3f4a33" />
		<!-- collar and lapels -->
		<path d="M18 27 L24 33 L30 27 Z" fill="var(--color-tie-red)" />
		<!-- belt -->
		<rect x="11" y="38" width="26" height="4" fill="#2b2622" />
		<rect x="22" y="37.5" width="4" height="5" rx="0.8" fill="var(--color-explosion-yellow)" />
		<!-- epaulettes -->
		<rect x="11" y="26" width="6" height="3" rx="1" fill="var(--color-explosion-yellow)" />
		<rect x="31" y="26" width="6" height="3" rx="1" fill="var(--color-explosion-yellow)" />
		<!-- medals -->
		<path
			d="M17 31 L19 35 M20 31 L22 35 M23 31 L25 35"
			fill="none"
			stroke-width="1.4"
			stroke="var(--color-tie-red)"
		/>
		<circle cx="18.5" cy="36" r="1.4" fill="var(--color-explosion-yellow)" stroke-width="1" />
		<circle cx="21.5" cy="36" r="1.4" fill="var(--color-explosion-yellow)" stroke-width="1" />
		<circle cx="24.5" cy="36" r="1.4" fill="var(--color-explosion-yellow)" stroke-width="1" />
		<!-- buttons -->
		<circle cx="29" cy="33" r="1" fill="var(--color-explosion-yellow)" stroke-width="0.8" />
		<circle cx="29" cy="44" r="1" fill="var(--color-explosion-yellow)" stroke-width="0.8" />
	</g>

	<!-- head -->
	<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
		<rect x="21" y="22" width="6" height="7" fill="var(--color-skin)" stroke-width="1.6" />
		<circle cx="24" cy="17" r="7.5" fill="var(--color-skin)" />
		<circle cx="16.5" cy="17.5" r="1.6" fill="var(--color-skin)" />
		<circle cx="31.5" cy="17.5" r="1.6" fill="var(--color-skin)" />
		<!-- nose -->
		<path d="M24 17 L23 20 L25.5 20" fill="none" stroke-width="1.6" stroke-linecap="round" />
		<!-- moustache -->
		<path
			d="M18.5 20.5 Q21.5 18.8 24 20.5 Q26.5 18.8 29.5 20.5 Q26.5 23 24 21.8 Q21.5 23 18.5 20.5 Z"
			fill="#4a3a2c"
			stroke-width="1.2"
		/>
	</g>

	<!-- eyes, brows and mouth -->
	<g stroke="var(--color-ink)" stroke-linecap="round" fill="none">
		{#if pose === 'sigh'}
			<g stroke-width="1.6">
				<path d="M18.5 15.5 Q20.5 17 22.5 15.5" />
				<path d="M25.5 15.5 Q27.5 17 29.5 15.5" />
				<path d="M18 12 L22.5 13.5" />
				<path d="M30 12 L25.5 13.5" />
				<path d="M21 22 Q24 19.5 27 22" />
			</g>
		{:else if pose === 'panic'}
			<g stroke-width="1.6">
				<circle cx="20.5" cy="16" r="2.1" fill="var(--color-paper)" />
				<circle cx="27.5" cy="16" r="2.1" fill="var(--color-paper)" />
				<circle cx="20.8" cy="16.2" r="0.9" fill="var(--color-ink)" stroke="none" />
				<circle cx="27.2" cy="16.2" r="0.9" fill="var(--color-ink)" stroke="none" />
				<path d="M17.5 12 Q20 10.5 22.5 12" />
				<path d="M30.5 12 Q28 10.5 25.5 12" />
				<ellipse cx="24" cy="22" rx="2.1" ry="2.7" fill="var(--color-ink)" stroke="none" />
			</g>
		{:else if pose === 'cross' || pose === 'frown'}
			<g stroke-width="1.6">
				<circle cx="20.5" cy="16" r="1" fill="var(--color-ink)" stroke="none" />
				<circle cx="27.5" cy="16" r="1" fill="var(--color-ink)" stroke="none" />
				<path d="M17.5 12.5 L22.5 14.5" />
				<path d="M30.5 12.5 L25.5 14.5" />
				{#if pose === 'cross'}
					<path d="M21 22 L27 22" />
				{:else}
					<path d="M21 23 Q24 20 27 23" />
				{/if}
			</g>
		{:else}
			<g stroke-width="1.6">
				<circle cx="20.5" cy="16" r="1" fill="var(--color-ink)" stroke="none" />
				<circle cx="27.5" cy="16" r="1" fill="var(--color-ink)" stroke="none" />
				<path d="M18 13 Q20.5 11.5 23 13" />
				<path d="M30 13 Q27.5 11.5 25 13" />
				<path d="M21 20.5 Q24 23.5 27 20.5" />
			</g>
		{/if}
	</g>

	<!-- the peaked cap -->
	<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
		<path d="M13.5 11 Q24 3 34.5 11 L34.5 13 L13.5 13 Z" fill="#3f4a33" />
		<rect x="13.5" y="11" width="21" height="3" fill="var(--color-tie-red)" />
		<path d="M13 13 Q24 14.8 35 13 L35 11.8 L13 11.8 Z" fill="var(--color-ink)" />
		<path
			d="M24 5 L25.2 8 L28.4 8 L25.8 10 L26.8 13 L24 11.2 L21.2 13 L22.2 10 L19.6 8 L22.8 8 Z"
			fill="var(--color-explosion-yellow)"
			stroke-width="0.8"
		/>
	</g>
</svg>

<style>
	.general {
		animation: general-bob 3.2s ease-in-out infinite;
		transform-origin: center bottom;
		overflow: visible;
	}

	/* A salute gets one proud hop instead of the idle bob */
	.saluting {
		animation: general-salute 520ms var(--ease-spring);
	}

	@keyframes general-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 -1.5px;
		}
	}

	@keyframes general-salute {
		0% {
			translate: 0 0;
		}
		40% {
			translate: 0 -4px;
		}
		100% {
			translate: 0 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.general,
		.saluting {
			animation: none;
		}
	}

	.calm {
		animation: none;
	}
</style>
