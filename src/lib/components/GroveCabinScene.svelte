<!--
	Inside the grove's cabin: a pegboard of soldering tools over a wooden workbench, where a
	graphics card lies open on an anti-static mat next to a soldering station, a magnifier lamp,
	a multimeter and a spool of solder. Purely decorative: hidden from screen readers, no
	pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="grove-cabin-scene {className}"
	viewBox="0 0 320 150"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-pegs" width="12" height="10" patternUnits="userSpaceOnUse">
			<circle cx="3" cy="3" r="1" fill="var(--color-ink)" opacity="0.1" />
		</pattern>
		<pattern id="{uid}-wood" width="24" height="6" patternUnits="userSpaceOnUse">
			<path
				d="M0 3 Q6 1 12 3 T24 3"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				opacity="0.3"
			/>
		</pattern>
	</defs>

	<!-- the pegboard wall -->
	<rect width="320" height="150" fill="var(--color-paper)" />
	<rect width="320" height="112" fill="url(#{uid}-pegs)" />
	<rect y="86" width="320" height="26" fill="var(--color-sand)" opacity="0.45" />
	<path d="M0 86 H320" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />

	<!-- the window onto the grove -->
	<g transform="translate(232 14)">
		<rect
			width="72"
			height="64"
			rx="4"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<rect x="4" y="4" width="64" height="56" rx="2" fill="var(--color-paper)" />
		<circle
			cx="54"
			cy="16"
			r="7"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path
			d="M4 52 Q20 38 36 50 Q50 36 68 48 V60 H4 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<!-- a little silicon pine -->
		<g transform="translate(22 52)">
			<path
				d="M0 -22 L9 -6 L-9 -6 Z M0 -16 L12 2 L-12 2 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="-2"
				y="2"
				width="4"
				height="6"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<circle
				cx="5"
				cy="-4"
				r="2.4"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
		<path d="M36 4 V60 M4 32 H68" stroke="var(--color-ink)" stroke-width="2" />
	</g>

	<!-- a shelf of solder spools and parts bins -->
	<g transform="translate(24 56)">
		<rect
			x="0"
			y="8"
			width="86"
			height="5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle
			cx="14"
			cy="2"
			r="7"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle
			cx="14"
			cy="2"
			r="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="32"
			cy="2"
			r="7"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle
			cx="32"
			cy="2"
			r="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="48"
			y="-6"
			width="14"
			height="14"
			rx="2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<rect
			x="66"
			y="-4"
			width="12"
			height="12"
			rx="2"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>

	<!-- the pegboard tools: tweezers, screwdrivers and a soldering iron -->
	<g transform="translate(150 22)">
		<circle cx="0" cy="0" r="2" fill="var(--color-ink)" />
		<path d="M0 2 L-2 22 M0 2 L4 20" fill="none" stroke="var(--color-ink)" stroke-width="2" />
	</g>
	<g transform="translate(176 20)">
		<circle cx="0" cy="0" r="2" fill="var(--color-ink)" />
		<path d="M0 2 V10" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="-4"
			y="10"
			width="8"
			height="14"
			rx="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M0 24 V34" stroke="var(--color-sky)" stroke-width="2.5" />
	</g>
	<g transform="translate(202 20)">
		<circle cx="0" cy="0" r="2" fill="var(--color-ink)" />
		<path d="M0 2 V8" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="-4"
			y="8"
			width="8"
			height="16"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M0 24 V32" stroke="var(--color-sky)" stroke-width="2.5" />
	</g>

	<!-- a little framed circuit print -->
	<g transform="translate(118 46) rotate(-2)">
		<rect
			width="22"
			height="16"
			rx="1.5"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M4 11 H8 V6 H13 V10 H18 M5 5 H9"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="1.2"
		/>
		<circle cx="18" cy="10" r="1.2" fill="var(--color-tie-red)" />
	</g>

	<!-- the workbench top -->
	<rect y="108" width="320" height="15" fill="var(--color-mustard)" />
	<rect y="108" width="320" height="15" fill="url(#{uid}-wood)" />
	<path d="M0 108 H320" stroke="var(--color-ink)" stroke-width="2.5" />
	<rect y="122" width="320" height="9" fill="var(--color-sand)" />
	<path d="M0 122 H320 M0 130 H320" stroke="var(--color-ink)" stroke-width="1.6" />
	<path d="M0 146 H320" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />

	<!-- the anti-static mat with a card being repaired -->
	<g transform="translate(22 100)">
		<rect
			x="0"
			y="8"
			width="92"
			height="8"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<g transform="translate(10 -14) rotate(-2)">
			<rect
				x="0"
				y="0"
				width="62"
				height="26"
				rx="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<circle
				cx="17"
				cy="13"
				r="8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M17 5 V21 M9 13 H25" stroke="var(--color-ink)" stroke-width="1.2" />
			<circle cx="17" cy="13" r="2.4" fill="var(--color-ink)" />
			<circle
				cx="40"
				cy="13"
				r="8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M40 5 V21 M32 13 H48" stroke="var(--color-ink)" stroke-width="1.2" />
			<circle cx="40" cy="13" r="2.4" fill="var(--color-ink)" />
			<rect
				x="4"
				y="20"
				width="54"
				height="5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<circle
				class="scene-led"
				cx="56"
				cy="5"
				r="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
		<!-- a screwdriver and loose screws -->
		<g transform="translate(76 -10) rotate(18)">
			<rect
				x="0"
				y="0"
				width="5"
				height="14"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M2.5 14 V20" stroke="var(--color-sky)" stroke-width="2" />
		</g>
		<circle
			cx="84"
			cy="7"
			r="1.5"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="0.6"
		/>
	</g>

	<!-- the soldering station with its iron and smoke -->
	<g transform="translate(128 96)">
		<rect
			x="0"
			y="6"
			width="34"
			height="20"
			rx="3"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<rect
			x="4"
			y="10"
			width="16"
			height="8"
			rx="1.5"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<circle
			cx="27"
			cy="14"
			r="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path d="M27 14 L29.5 11.5" stroke="var(--color-tie-red)" stroke-width="1.4" />
		<circle
			class="scene-led"
			cx="27"
			cy="22"
			r="1.6"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="0.7"
		/>
		<!-- the iron in its stand -->
		<path d="M6 6 L2 -10 L-6 -18" fill="none" stroke="var(--color-ink)" stroke-width="3.4" />
		<path d="M6 6 L2 -10 L-6 -18" fill="none" stroke="var(--color-sky)" stroke-width="1.8" />
		<g class="scene-tip">
			<circle cx="-7" cy="-19" r="2.4" fill="var(--color-explosion-yellow)" />
			<circle cx="-7" cy="-19" r="6" fill="var(--color-explosion-yellow)" opacity="0.25" />
		</g>
		<g class="scene-smoke" style:transform-origin="center">
			<circle
				cx="-7"
				cy="-24"
				r="2.4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
		<g class="scene-smoke" style:animation-delay="-1.8s">
			<circle
				cx="-4"
				cy="-28"
				r="1.8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
	</g>

	<!-- the magnifier lamp -->
	<g transform="translate(196 100)">
		<ellipse cx="0" cy="16" rx="10" ry="3" fill="var(--color-ink)" opacity="0.16" />
		<path d="M0 16 L-6 -6 L8 -22" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<path
			d="M0 16 L-6 -6 L8 -22"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="1.6"
		/>
		<circle
			cx="10"
			cy="-24"
			r="10"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<circle cx="10" cy="-24" r="6.5" fill="var(--color-flag-blue)" opacity="0.35" />
		<circle class="scene-glow" cx="10" cy="-24" r="4" fill="var(--color-explosion-yellow)" />
		<path d="M10 -34 V-40" stroke="var(--color-ink)" stroke-width="2" />
		<path
			class="scene-glow"
			d="M4 -34 L-14 8 H30 L16 -34 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.1"
		/>
	</g>

	<!-- the multimeter -->
	<g transform="translate(226 100)">
		<rect
			x="0"
			y="0"
			width="26"
			height="18"
			rx="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="4"
			y="3"
			width="18"
			height="8"
			rx="1"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<text
			class="scene-readout"
			x="13"
			y="9.5"
			text-anchor="middle"
			font-size="6"
			font-family="ui-monospace, monospace"
			fill="var(--color-khaki)">3.3</text
		>
		<circle
			cx="7"
			cy="15"
			r="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="19"
			cy="15"
			r="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path d="M26 4 Q38 -2 44 8" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
		<path d="M26 12 Q40 18 48 10" fill="none" stroke="var(--color-tie-red)" stroke-width="1.6" />
	</g>

	<!-- the coffee mug -->
	<g transform="translate(282 100)">
		<rect
			x="0"
			y="2"
			width="18"
			height="15"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<ellipse
			cx="9"
			cy="2"
			rx="9"
			ry="3"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path d="M18 5 q7 3 0 8" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		<path
			class="scene-smoke"
			d="M6 -2 q2 -4 0 -7 M12 -1 q2 -4 0 -7"
			fill="none"
			stroke="var(--color-sky)"
			stroke-width="1.4"
		/>
	</g>

	<!-- the solder spool and a few loose parts -->
	<g transform="translate(160 126)">
		<circle
			cx="0"
			cy="0"
			r="7"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<circle
			cx="0"
			cy="0"
			r="2.6"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path d="M7 0 Q14 4 12 10" fill="none" stroke="var(--color-sky)" stroke-width="1.4" />
	</g>
	<g transform="translate(180 128)">
		<rect
			x="0"
			y="0"
			width="8"
			height="5"
			rx="1"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<rect
			x="11"
			y="1"
			width="6"
			height="4"
			rx="1"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>

	<!-- a drawer under the bench -->
	<g transform="translate(258 132)">
		<rect
			x="0"
			y="0"
			width="44"
			height="12"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="16"
			y="4"
			width="12"
			height="4"
			rx="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>
</svg>

<style>
	.grove-cabin-scene {
		display: block;
		/* Never squashed by a scrolling flex panel around it */
		flex: none;
	}

	.scene-led {
		animation: led-blink 1.8s steps(1) infinite;
	}

	.scene-tip {
		animation: tip-glow 1.4s ease-in-out infinite alternate;
	}

	.scene-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: smoke-puff 3.2s ease-out infinite;
	}

	.scene-glow {
		animation: lamp-glow 2.6s ease-in-out infinite alternate;
	}

	.scene-readout {
		animation: readout-flicker 2.4s steps(2) infinite;
	}

	@keyframes led-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.3;
		}
	}

	@keyframes tip-glow {
		from {
			opacity: 0.55;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes smoke-puff {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.7;
		}
		100% {
			transform: translateY(-12px) scale(1.15);
			opacity: 0;
		}
	}

	@keyframes lamp-glow {
		from {
			opacity: 0.45;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes readout-flicker {
		0%,
		70% {
			opacity: 1;
		}
		71%,
		100% {
			opacity: 0.55;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-led,
		.scene-tip,
		.scene-smoke,
		.scene-glow,
		.scene-readout {
			animation: none;
		}
	}
</style>
