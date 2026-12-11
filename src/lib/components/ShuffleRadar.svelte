<!--
	A little sonar dial for the ping row: range rings, a sweeping beam and three contacts, the
	highlighted one lighting up after a satellite ping. Purely decorative: hidden from screen
	readers, no pointer events, and the sweep stops under reduced motion.
-->
<script lang="ts">
	let {
		class: className = '',
		sweeping = true,
		pinged = false
	}: { class?: string; sweeping?: boolean; pinged?: boolean } = $props();

	const ticks = Array.from({ length: 12 }, (_, index) => index);
</script>

<svg
	class="radar-dial {className}"
	viewBox="0 0 96 96"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<circle
		cx="48"
		cy="48"
		r="45"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	{#each ticks as tick (tick)}
		<path
			d="M48 5 V10"
			stroke="var(--color-ink)"
			stroke-width="2"
			transform="rotate({tick * 30} 48 48)"
		/>
	{/each}
	<circle
		cx="48"
		cy="48"
		r="37"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<g fill="none" stroke="var(--color-khaki)" stroke-width="0.9" opacity="0.55">
		<circle cx="48" cy="48" r="25" />
		<circle cx="48" cy="48" r="13" stroke-dasharray="3 4" />
		<path d="M48 11 V85 M11 48 H85" opacity="0.6" />
		<path d="M22 22 L74 74 M74 22 L22 74" opacity="0.3" />
	</g>
	<g transform="translate(48 48)">
		<g class="radar-sweep" class:radar-sweep-live={sweeping}>
			<path d="M0 0 L34 -13 A36 36 0 0 1 34 13 Z" fill="var(--color-khaki)" opacity="0.25" />
			<path d="M0 0 L34 -13" stroke="var(--color-khaki)" stroke-width="1.6" />
		</g>
	</g>
	<circle class="radar-contact" cx="62" cy="38" r="2.2" fill="var(--color-khaki)" />
	<circle
		class="radar-contact"
		cx="34"
		cy="60"
		r="1.8"
		fill="var(--color-khaki)"
		style:animation-delay="-1.2s"
	/>
	<circle
		class="radar-contact"
		cx="58"
		cy="63"
		r="1.5"
		fill="var(--color-khaki)"
		style:animation-delay="-2.3s"
	/>
	{#if pinged}
		<circle class="radar-ping" cx="40" cy="40" r="3" fill="var(--color-explosion-yellow)" />
		<circle
			class="radar-ping-ring"
			cx="40"
			cy="40"
			r="5"
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="1.5"
		/>
	{/if}
	<circle cx="48" cy="48" r="2" fill="var(--color-paper)" />
</svg>

<style>
	.radar-sweep {
		transform-box: fill-box;
		transform-origin: 0% 50%;
	}

	.radar-sweep-live {
		animation: radar-spin 3.6s linear infinite;
	}

	.radar-contact {
		animation: radar-contact 3.6s steps(1) infinite;
	}

	.radar-ping {
		animation: radar-ping 1.4s ease-in-out infinite;
	}

	.radar-ping-ring {
		transform-box: fill-box;
		transform-origin: center;
		animation: radar-ring 1.4s ease-out infinite;
	}

	@keyframes radar-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes radar-contact {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.2;
		}
	}

	@keyframes radar-ping {
		50% {
			opacity: 0.4;
		}
	}

	@keyframes radar-ring {
		from {
			transform: scale(0.5);
			opacity: 0.9;
		}
		to {
			transform: scale(1.6);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.radar-sweep-live,
		.radar-contact,
		.radar-ping,
		.radar-ping-ring {
			animation: none;
		}
	}
</style>
