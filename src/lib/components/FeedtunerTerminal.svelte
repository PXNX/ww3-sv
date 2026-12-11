<!--
	The ranking terminal: a chunky monitor with a glowing engagement curve, a blinking cursor
	and a control strip of knobs. Drawn from its top-left corner, so the scene places it with a
	transform. Decorative: hidden from screen readers, and the cursor and live dot stop under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const knobs = [22, 36, 50];
</script>

<g class="feed-terminal {className}" aria-hidden="true">
	<defs>
		<pattern id="{uid}-scan" width="4" height="4" patternUnits="userSpaceOnUse">
			<path d="M0 3.5 H4" stroke="var(--color-paper)" stroke-width="0.5" opacity="0.1" />
		</pattern>
	</defs>

	<!-- the hard offset shadow and the case -->
	<rect x="4" y="5" width="132" height="70" rx="6" fill="var(--color-ink)" opacity="0.16" />
	<rect
		width="132"
		height="70"
		rx="6"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<!-- the screen -->
	<rect
		x="8"
		y="8"
		width="116"
		height="44"
		rx="3"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect x="10" y="10" width="112" height="40" fill="url(#{uid}-scan)" />
	<!-- the chart grid -->
	<path
		d="M14 24 H114 M14 32 H114 M14 40 H114"
		stroke="var(--color-paper)"
		stroke-width="0.6"
		opacity="0.12"
	/>
	<!-- the engagement curve and the outrage comparison -->
	<polygon
		points="14,44 24,36 34,39 44,30 54,33 64,25 74,28 84,21 94,24 104,17 114,20 114,46 14,46"
		fill="var(--color-khaki)"
		opacity="0.2"
	/>
	<polyline
		points="14,44 24,36 34,39 44,30 54,33 64,25 74,28 84,21 94,24 104,17 114,20"
		stroke="var(--color-khaki)"
		stroke-width="2"
	/>
	<polyline
		points="14,38 24,41 34,35 44,37 54,31 64,34 74,29 84,31 94,26 104,28 114,23"
		stroke="var(--color-tie-red)"
		stroke-width="1.4"
		stroke-dasharray="3 3"
		opacity="0.8"
	/>
	<!-- the latest reading, the cursor and the live dot -->
	<circle
		cx="114"
		cy="20"
		r="2.2"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		class="terminal-cursor"
		x="104"
		y="42"
		width="5"
		height="4"
		fill="var(--color-explosion-yellow)"
	/>
	<circle class="terminal-live" cx="118" cy="13" r="2" fill="var(--color-tie-red)" />
	<!-- the screen glare -->
	<path d="M12 10 H34 L18 50 H12 Z" fill="var(--color-paper)" opacity="0.06" />
	<!-- the control strip -->
	{#each knobs as x (x)}
		<circle
			cx={x}
			cy="61"
			r="3.4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M{x} 61 V58.5" stroke="var(--color-ink)" stroke-width="1.4" />
	{/each}
	<rect
		x="62"
		y="58"
		width="54"
		height="6"
		rx="2"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<path d="M66 61 H112" stroke="var(--color-khaki)" stroke-width="1.4" stroke-dasharray="3 3" />
	<circle cx="7" cy="64" r="1.5" fill="var(--color-ink)" opacity="0.5" />
	<circle cx="125" cy="64" r="1.5" fill="var(--color-ink)" opacity="0.5" />
</g>

<style>
	.terminal-cursor {
		animation: terminal-blink 1.1s steps(1) infinite;
	}

	.terminal-live {
		animation: terminal-live 2.4s ease-in-out infinite;
	}

	@keyframes terminal-blink {
		0%,
		49% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0;
		}
	}

	@keyframes terminal-live {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.terminal-cursor,
		.terminal-live {
			animation: none;
		}
	}
</style>
