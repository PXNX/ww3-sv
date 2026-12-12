<!--
	A cast-iron sugar shack stove: a kettle steaming on top, a fire glowing behind the door and
	warm light spilling onto the floor. Purely decorative: the parent SVG hides it from screen
	readers, and the fire, steam and glow stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="maple-stove {className}">
	<!-- warm pool of light on the floor -->
	<ellipse
		class="stove-glow"
		cx="44"
		cy="162"
		rx="46"
		ry="10"
		fill="var(--color-explosion-yellow)"
		opacity="0.28"
	/>

	<!-- the chimney -->
	<rect
		x="37"
		y="0"
		width="14"
		height="44"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="33"
		y="27"
		width="22"
		height="7"
		rx="2"
		fill="var(--color-ink)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<path d="M40 4 V26" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.35" />

	<!-- the kettle on the hot plate -->
	<g stroke="var(--color-ink)" stroke-width="2.5" stroke-linejoin="round">
		<path d="M28 48 Q26 34 44 34 Q62 34 60 48 Z" fill="var(--color-tie-red)" />
		<path d="M26 46 H62" />
		<path d="M38 34 Q44 28 50 34" fill="none" stroke-width="2" />
		<circle cx="44" cy="27" r="2.6" fill="var(--color-paper)" />
		<path d="M60 42 L70 34" fill="none" stroke-width="3" stroke-linecap="round" />
	</g>

	<!-- steam from the kettle and the chimney -->
	<g class="stove-steam">
		<circle
			cx="72"
			cy="28"
			r="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>
	<g class="stove-steam" style:animation-delay="-1.6s">
		<circle
			cx="44"
			cy="20"
			r="3.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>
	<g class="stove-steam" style:animation-delay="-3.1s">
		<circle
			cx="78"
			cy="20"
			r="2.6"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.1"
		/>
	</g>

	<!-- the iron body -->
	<rect
		x="9"
		y="46"
		width="70"
		height="104"
		rx="10"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<ellipse
		cx="44"
		cy="47"
		rx="35"
		ry="7"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path
		d="M17 54 Q17 62 20 66"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2"
		opacity="0.35"
	/>

	<!-- the fire door -->
	<rect
		x="21"
		y="70"
		width="46"
		height="48"
		rx="7"
		fill="var(--color-ink)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="26"
		y="75"
		width="36"
		height="32"
		rx="4"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<g class="stove-fire" stroke="none">
		<path d="M34 105 Q36 88 44 92 Q48 80 54 105 Z" fill="var(--color-tie-red)" />
		<path d="M40 105 Q41 95 45 97 Q47 90 50 105 Z" fill="var(--color-mustard)" />
		<path d="M43 105 Q44 100 46 101 Q47 98 48 105 Z" fill="var(--color-explosion-yellow)" />
	</g>
	<path d="M27 82 H40" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.5" />
	<circle
		cx="71"
		cy="94"
		r="4"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M67 94 H75" stroke="var(--color-ink)" stroke-width="1.2" />

	<!-- the ash drawer and the legs -->
	<rect
		x="21"
		y="126"
		width="46"
		height="14"
		rx="3"
		fill="var(--color-ink)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M31 133 H57" stroke="var(--color-paper)" stroke-width="1.6" opacity="0.4" />
	<path
		d="M19 150 L16 162 M69 150 L72 162 M28 150 L27 158 M60 150 L61 158"
		stroke="var(--color-ink)"
		stroke-width="3.5"
		stroke-linecap="round"
	/>
	<!-- a log waiting beside the stove -->
	<g transform="translate(78 158)">
		<rect
			x="-4"
			y="-3"
			width="14"
			height="7"
			rx="3.5"
			fill="#8a5a2b"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<ellipse
			cx="10"
			cy="0.5"
			rx="2.6"
			ry="3.3"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>
</g>

<style>
	.maple-stove {
		overflow: visible;
	}

	.stove-fire {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: stove-fire 1.1s ease-in-out infinite alternate;
	}

	.stove-glow {
		animation: stove-glow 2.4s ease-in-out infinite alternate;
	}

	.stove-steam {
		transform-box: fill-box;
		transform-origin: center;
		animation: stove-steam 3.6s ease-out infinite;
	}

	@keyframes stove-fire {
		from {
			transform: scale(1, 1) skewX(0deg);
		}
		to {
			transform: scale(0.92, 1.08) skewX(-4deg);
		}
	}

	@keyframes stove-glow {
		from {
			opacity: 0.18;
		}
		to {
			opacity: 0.34;
		}
	}

	@keyframes stove-steam {
		0% {
			transform: translateY(4px) scale(0.6);
			opacity: 0;
		}
		30% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-18px) scale(1.35);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stove-fire,
		.stove-glow,
		.stove-steam {
			animation: none;
		}
	}
</style>
