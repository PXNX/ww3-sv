<!--
	The diner shelf: a wooden ledge with a syrup barrel, a pancake stack, a moose peeking over it,
	a hockey trophy and a coffee mug. Purely decorative: the parent SVG hides it from screen
	readers, and the steam stops under reduced motion.
-->
<script lang="ts">
	import MapleHockeyTrophy from './MapleHockeyTrophy.svelte';
	import MapleMooseDiner from './MapleMooseDiner.svelte';
	import MaplePancakeStack from './MaplePancakeStack.svelte';
	import MapleSyrupBarrel from './MapleSyrupBarrel.svelte';

	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	class="maple-shelf {className}"
	viewBox="0 0 480 72"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- the wall behind the shelf -->
	<rect width="480" height="72" fill="var(--color-sand)" opacity="0.45" />
	<g stroke="var(--color-ink)" stroke-width="1" opacity="0.12">
		<path d="M0 16 H480 M0 38 H480" />
		<path d="M80 0 V58 M190 0 V58 M300 0 V58 M410 0 V58" />
	</g>

	<!-- the shelf board -->
	<rect
		y="58"
		width="480"
		height="10"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M0 58 H480" stroke="var(--color-ink)" stroke-width="2.5" />
	<path d="M0 68 H480" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.5" />
	<g stroke="var(--color-ink)" stroke-width="1" opacity="0.3">
		<path d="M30 62 H120 M160 64 H270 M320 63 H430" />
	</g>

	<!-- the shelf's cast -->
	<g transform="translate(40 10) scale(0.82)">
		<MapleSyrupBarrel />
	</g>
	<g transform="translate(104 19) scale(0.68)">
		<MapleSyrupBarrel golden />
	</g>
	<g transform="translate(158 7) scale(0.95)">
		<MaplePancakeStack />
	</g>
	<g transform="translate(240 3) scale(0.5)">
		<MapleMooseDiner />
	</g>
	<g transform="translate(330 7) scale(0.65)">
		<MapleHockeyTrophy />
	</g>

	<!-- the coffee mug -->
	<g
		transform="translate(410 58)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	>
		<path d="M-10 -13 H8 V0 H-10 Z" fill="var(--color-paper)" />
		<path d="M8 -10 Q16 -10 16 -5 Q16 0 8 0" fill="none" />
		<ellipse cx="-1" cy="-13" rx="9" ry="2.4" fill="#8a5a2b" />
		<g
			class="shelf-steam"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
			opacity="0.3"
		>
			<path d="M-4 -17 Q-7 -21 -4 -25" fill="none" />
		</g>
		<g
			class="shelf-steam"
			style:animation-delay="-1.2s"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
			opacity="0.25"
		>
			<path d="M3 -17 Q6 -20 3 -24" fill="none" />
		</g>
	</g>

	<!-- a little leaf on the shelf end -->
	<g
		transform="translate(452 44) scale(0.6) rotate(12)"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	>
		<path
			d="M12 1.5 L13.7 6.3 L17.8 3.7 L16.5 8.6 L21.8 8.1 L17.9 11.5 L20.2 15.7 L15.1 14.5 L13.2 19.2 L12 15.6 L10.8 19.2 L8.9 14.5 L3.8 15.7 L6.1 11.5 L2.2 8.1 L7.5 8.6 L6.2 3.7 L10.3 6.3 Z"
		/>
	</g>
</svg>

<style>
	.maple-shelf {
		display: block;
	}

	.shelf-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: shelf-steam 3s ease-out infinite;
	}

	@keyframes shelf-steam {
		0% {
			transform: translateY(4px) scale(0.7);
			opacity: 0;
		}
		40% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-6px) scale(1.1);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shelf-steam {
			animation: none;
		}
	}
</style>
