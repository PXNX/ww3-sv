<!--
	The coolant tank behind the flush button: a glass gauge whose liquid is the charges left,
	with bubbles, frost on the fittings and a small valve. Decorative: the button carries the label.
-->
<script lang="ts">
	let { share = 0, class: className = '' }: { share?: number; class?: string } = $props();

	const uid = $props.id();
	const liquid = $derived(Math.max(0, Math.min(90, (share / 100) * 90)));
</script>

<svg
	class="gpugrid-tank {className}"
	viewBox="0 0 100 40"
	preserveAspectRatio="none"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-glass">
			<rect x="5" y="9" width="90" height="22" rx="6" />
		</clipPath>
	</defs>

	<!-- the tank shell -->
	<rect
		x="2"
		y="6"
		width="96"
		height="28"
		rx="9"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="5"
		y="9"
		width="90"
		height="22"
		rx="6"
		fill="var(--color-flag-blue)"
		opacity="0.1"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the liquid: the charges left -->
	<g clip-path="url(#{uid}-glass)">
		<rect x="5" y="9" width={liquid} height="22" fill="var(--color-flag-blue)" opacity="0.5" />
		<rect
			x={5 + Math.max(0, liquid - 2)}
			y="9"
			width="2"
			height="22"
			fill="var(--color-paper)"
			opacity="0.4"
		/>
		{#if share > 12}
			<g class="tank-bubble">
				<circle cx="18" cy="26" r="1.8" fill="var(--color-paper)" opacity="0.8" />
			</g>
			<g class="tank-bubble" style="animation-delay: -1.2s">
				<circle cx="30" cy="22" r="1.3" fill="var(--color-paper)" opacity="0.8" />
			</g>
			<g class="tank-bubble" style="animation-delay: -2.1s">
				<circle cx="42" cy="28" r="1.5" fill="var(--color-paper)" opacity="0.8" />
			</g>
		{/if}
		<g stroke="var(--color-ink)" stroke-width="0.8" opacity="0.25">
			{#each Array.from({ length: 8 }, (_, index) => index + 1) as tick (tick)}
				<path d="M{5 + tick * 10} 31 V34" />
			{/each}
		</g>
	</g>

	<!-- glass highlight -->
	<path
		d="M11 13 H38"
		stroke="var(--color-paper)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.65"
	/>

	<!-- frost on the fittings -->
	<g class="tank-frost" transform="translate(9 10)">
		<path
			d="M0 -4 V4 M-4 -2 L4 2 M-4 2 L4 -2"
			stroke="var(--color-flag-blue)"
			stroke-width="1.4"
			stroke-linecap="round"
		/>
	</g>
	<g class="tank-frost" style="animation-delay: -1.3s" transform="translate(86 31)">
		<path
			d="M0 -3.5 V3.5 M-3.5 -1.7 L3.5 1.7 M-3.5 1.7 L3.5 -1.7"
			stroke="var(--color-flag-blue)"
			stroke-width="1.3"
			stroke-linecap="round"
		/>
	</g>

	<!-- the valve and the feed pipe -->
	<circle
		cx="94"
		cy="8"
		r="4"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path d="M90 8 H98 M94 4 V12" stroke="var(--color-ink)" stroke-width="1.4" />
	<rect
		x="96"
		y="18"
		width="4"
		height="8"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
</svg>

<style>
	.tank-bubble {
		transform-box: fill-box;
		transform-origin: center;
		animation: tank-rise 2.8s ease-in infinite;
	}

	.tank-frost {
		transform-box: fill-box;
		transform-origin: center;
		animation: tank-twinkle 2.6s ease-in-out infinite;
	}

	@keyframes tank-rise {
		0% {
			opacity: 0;
			transform: translateY(0) scale(0.6);
		}
		30% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: translateY(-12px) scale(1.1);
		}
	}

	@keyframes tank-twinkle {
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tank-bubble,
		.tank-frost {
			animation: none;
		}
	}
</style>
