<!--
	A contact mine bobbing on its chain. Drawn as an SVG group with the mine body at the origin
	and the chain hanging below it, so a parent <svg> places it at a waterline with <g transform>.
	Purely decorative: hidden from screen readers, and the bob stops under reduced motion.
-->
<script lang="ts">
	let {
		chain = 40,
		delay = 0,
		class: className = ''
	}: {
		/** How far the chain hangs below the body, in local units */
		chain?: number;
		/** Seconds of offset so neighbouring mines bob out of step */
		delay?: number;
		class?: string;
	} = $props();

	const spikes = Array.from({ length: 8 }, (_, index) => (index / 8) * Math.PI * 2);
	const links = $derived(
		Array.from({ length: Math.max(3, Math.round(chain / 6.5)) }, (_, index) => index)
	);
</script>

<g class="mine {className}" aria-hidden="true">
	<!-- the chain sinking into the water -->
	{#each links as link (link)}
		<ellipse
			cx={Math.sin(link * 0.8) * 1.8}
			cy={15 + link * 6.5}
			rx={link % 2 === 0 ? 2.2 : 3.2}
			ry={link % 2 === 0 ? 4 : 2.2}
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			opacity={Math.max(0.25, 0.9 - link * 0.08)}
		/>
	{/each}

	<g class="mine-body" style:animation-delay="{delay}s">
		<!-- the horn spikes, drawn before the body so only their tips show -->
		{#each spikes as angle (angle)}
			<path
				d="M{11 * Math.cos(angle)} {11 * Math.sin(angle)} L{19 * Math.cos(angle)} {19 *
					Math.sin(angle)}"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linecap="round"
			/>
		{/each}
		<circle r="13" fill="var(--color-tie-red)" stroke="var(--color-ink)" stroke-width="3" />
		<path
			d="M-8 -6 Q-2 -11 5 -9"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="3"
			stroke-linecap="round"
			opacity="0.8"
		/>
		<circle cx="5" cy="4" r="2" fill="var(--color-paper)" opacity="0.55" />
		<path
			d="M-11 2 Q0 7 11 2"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			opacity="0.45"
		/>
	</g>
</g>

<style>
	.mine-body {
		transform-box: fill-box;
		transform-origin: center;
		animation: mine-bob 3.4s ease-in-out infinite;
	}

	@keyframes mine-bob {
		50% {
			transform: translateY(-2px) rotate(2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mine-body {
			animation: none;
		}
	}
</style>
