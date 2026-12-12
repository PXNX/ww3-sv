<!--
	The strike siren over the shop floor: a red horn on a wall plate with a beacon on top and
	sound rings rolling off it. It sits quiet until a strike lands, then the alarm class shakes the
	horn and flashes the beacon for a moment. Purely decorative and hidden from screen readers;
	the shake and the rings stop under reduced motion, where the alert stays as a static red glow.
-->
<script lang="ts">
	let {
		alert = false,
		reducedMotion = false,
		class: className = ''
	}: {
		alert?: boolean;
		reducedMotion?: boolean;
		class?: string;
	} = $props();
</script>

<svg
	class="siren {className}"
	class:siren-alert={alert}
	class:siren-calm={reducedMotion}
	viewBox="0 0 84 48"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- the wall plate, with its bolts -->
	<rect
		x="5"
		y="20"
		width="14"
		height="20"
		rx="2.5"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.6"
	/>
	<circle cx="9" cy="24" r="1.4" fill="var(--color-ink)" />
	<circle cx="9" cy="35" r="1.4" fill="var(--color-ink)" />

	<!-- the horn -->
	<g class="siren-horn">
		<path
			d="M17 21 H38 L56 11 V37 L38 27 H17 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
			stroke-linejoin="round"
		/>
		<path d="M20 24 H37" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.35" />
		<ellipse
			cx="56"
			cy="24"
			rx="3.6"
			ry="13"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<ellipse cx="56" cy="24" rx="1.4" ry="7" fill="var(--color-ink)" opacity="0.3" />

		<!-- the beacon on the bracket -->
		<rect
			x="28"
			y="14"
			width="8"
			height="7"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<g class="siren-beacon">
			<path
				d="M27 14 Q27 4 32 4 Q37 4 37 14 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<circle cx="32" cy="12" r="1.6" fill="var(--color-tie-red)" />
		</g>
	</g>

	<!-- sound rings -->
	<g
		class="siren-waves"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="2.4"
		stroke-linecap="round"
	>
		<path d="M64 16 Q71 24 64 32" />
		<path d="M71 10 Q82 24 71 38" />
	</g>
</svg>

<style>
	.siren-beacon {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: siren-breathe 2.6s ease-in-out infinite;
	}

	.siren-waves {
		opacity: 0.25;
	}

	.siren-waves path {
		transform-box: fill-box;
		transform-origin: left center;
	}

	.siren-alert .siren-beacon {
		animation: siren-flash 0.42s steps(2) infinite;
	}

	.siren-alert .siren-waves {
		opacity: 0.9;
		animation: siren-ring 0.9s ease-out infinite;
	}

	.siren-alert .siren-horn {
		transform-box: fill-box;
		transform-origin: left center;
		animation: siren-shake 0.36s ease-in-out infinite;
	}

	.siren-calm.siren-alert .siren-beacon {
		animation: none;
		fill: var(--color-explosion-yellow);
	}

	.siren-calm.siren-alert .siren-waves {
		animation: none;
		opacity: 0.9;
	}

	.siren-calm.siren-alert .siren-horn {
		animation: none;
	}

	@keyframes siren-breathe {
		50% {
			opacity: 0.55;
		}
	}

	@keyframes siren-flash {
		0% {
			opacity: 1;
		}
		50% {
			opacity: 0.15;
		}
	}

	@keyframes siren-ring {
		0% {
			transform: scaleX(0.4);
			opacity: 0.9;
		}
		100% {
			transform: scaleX(1.15);
			opacity: 0;
		}
	}

	@keyframes siren-shake {
		0%,
		100% {
			transform: rotate(0deg);
		}
		25% {
			transform: rotate(-2.5deg);
		}
		75% {
			transform: rotate(2.5deg);
		}
	}

	/* The idle breathing is ambient; the alert flash is feedback and still plays */
	@media (prefers-reduced-motion: reduce) {
		.siren-beacon {
			animation: none;
		}
	}
</style>
