<!--
	A wall-mounted alarm beacon for Centrifuge Spin: a brass bracket, a colored dome and a fan of
	light rays that sweeps across the studio wall while a siren scare is on. One red and one blue,
	placed at opposite corners. Held still with reduced motion.
-->
<script lang="ts">
	let {
		color = 'red',
		still = false,
		class: className = ''
	}: {
		color?: 'red' | 'blue';
		still?: boolean;
		class?: string;
	} = $props();

	const tint = $derived(color === 'red' ? '#e5484d' : '#4fa8d8');
	const light = $derived(color === 'red' ? '#ffb3b6' : '#b9e2f8');
</script>

<svg viewBox="0 0 60 90" aria-hidden="true" focusable="false" class={className} class:still>
	<!-- The sweeping rays -->
	<g class="beam">
		<path d="M30 24 L2 88 L18 88 Z" fill={tint} opacity="0.16" />
		<path d="M30 24 L24 88 L36 88 Z" fill={tint} opacity="0.22" />
		<path d="M30 24 L42 88 L58 88 Z" fill={tint} opacity="0.16" />
	</g>

	<!-- Bracket and housing -->
	<rect
		x="22"
		y="2"
		width="16"
		height="7"
		rx="2"
		fill="#1a2434"
		stroke="#0a0f18"
		stroke-width="2"
	/>
	<path d="M18 20 h24 l-3 -12 h-18 Z" fill="#2b3a52" stroke="#0a0f18" stroke-width="2" />
	<rect
		x="16"
		y="20"
		width="28"
		height="5"
		rx="2"
		fill="#3a4a64"
		stroke="#0a0f18"
		stroke-width="1.6"
	/>
	<circle cx="19" cy="22.5" r="1" fill="#0a0f18" />
	<circle cx="41" cy="22.5" r="1" fill="#0a0f18" />

	<!-- The dome -->
	<ellipse cx="30" cy="21" rx="13" ry="9" fill={tint} stroke="#0a0f18" stroke-width="2" />
	<ellipse cx="26" cy="18" rx="4" ry="2.5" fill={light} opacity="0.8" />
</svg>

<style>
	.beam {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: beacon-sweep 2.2s ease-in-out infinite alternate;
		animation-play-state: var(--play, running);
	}

	.still .beam {
		animation: none;
	}

	@keyframes beacon-sweep {
		from {
			transform: rotate(-14deg);
		}
		to {
			transform: rotate(14deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.beam {
			animation: none;
		}
	}
</style>
