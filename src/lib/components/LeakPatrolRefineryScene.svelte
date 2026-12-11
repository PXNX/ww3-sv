<!--
	The leak patrol's beat: a night refinery skyline with two burning flare stacks, a steel pipe
	run with flanges, a hand valve and a detector dial, a hissing plume at a joint, and the patrol
	truck sweeping its searchlight over a puddle. Purely decorative: hidden from screen readers,
	no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import LeakPatrolGauge from '#lib/components/LeakPatrolGauge.svelte';
	import LeakPatrolPatrolTruck from '#lib/components/LeakPatrolPatrolTruck.svelte';

	let {
		level = 0,
		class: className = ''
	}: {
		/** Leak pressure, 0 to 1: the dial needle and the plume answer to it */
		level?: number;
		class?: string;
	} = $props();

	const uid = $props.id();
	const stars = [
		{ x: 38, y: 12, r: 1.1 },
		{ x: 98, y: 22, r: 0.9 },
		{ x: 132, y: 8, r: 1.3 },
		{ x: 208, y: 14, r: 1 },
		{ x: 246, y: 24, r: 0.8 },
		{ x: 300, y: 10, r: 1.2 },
		{ x: 342, y: 20, r: 0.9 },
		{ x: 402, y: 30, r: 1 }
	];
	const flanges = [96, 214, 318];
</script>

<svg
	class="refinery-scene {className}"
	viewBox="0 0 420 96"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="1.5" y="1.5" width="417" height="93" rx="9" />
		</clipPath>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="var(--color-mustard)" stop-opacity="0.18" />
			<stop offset="1" stop-color="var(--color-mustard)" stop-opacity="0" />
		</radialGradient>
		<pattern id="{uid}-hazard" width="14" height="9" patternUnits="userSpaceOnUse">
			<rect width="14" height="9" fill="var(--color-explosion-yellow)" />
			<path d="M-2 9 L7 0 M6 9 L15 0" stroke="var(--color-ink)" stroke-width="3.2" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the night sky over the refinery -->
		<rect width="420" height="96" fill="var(--color-stage)" />
		<ellipse cx="210" cy="78" rx="230" ry="50" fill="url(#{uid}-glow)" />
		{#each stars as star (star.x)}
			<circle cx={star.x} cy={star.y} r={star.r} fill="var(--color-paper)" opacity="0.8" />
		{/each}
		<path d="M150 5 V11 M147 8 H153" stroke="var(--color-paper)" stroke-width="1.1" opacity="0.7" />

		<!-- the moon, a paper sticker with a hard shadow -->
		<circle cx="388" cy="18" r="10" fill="var(--color-ink)" opacity="0.3" />
		<circle
			cx="386"
			cy="16"
			r="10"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle cx="382" cy="13" r="2" fill="var(--color-sand)" opacity="0.75" />
		<circle cx="390" cy="19" r="1.5" fill="var(--color-sand)" opacity="0.75" />
		<circle cx="384" cy="22" r="1.1" fill="var(--color-sand)" opacity="0.75" />

		<!-- the refinery skyline: columns, tanks and chimneys -->
		<g stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round">
			<!-- a fractioning column -->
			<path d="M18 60 V31 Q18 26 25 26 Q32 26 32 31 V60 Z" fill="var(--color-banner-slate)" />
			<path d="M18 38 H32 M18 48 H32" stroke-width="1" opacity="0.35" />
			<rect x="22" y="33" width="3" height="3" fill="var(--color-mustard)" stroke="none" />
			<rect x="27" y="43" width="3" height="3" fill="var(--color-mustard)" stroke="none" />
			<path d="M25 26 V20" stroke-width="1.6" />

			<!-- a sphere tank on legs -->
			<circle cx="48" cy="46" r="11" fill="var(--color-banner-slate)" />
			<path
				d="M41 39 A9 9 0 0 1 50 36"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.4"
				opacity="0.4"
			/>
			<path d="M41 55 L38 60 M55 55 L58 60" stroke-width="1.8" />

			<!-- a second column -->
			<path d="M62 60 V24 Q62 18 70 18 Q78 18 78 24 V60 Z" fill="var(--color-banner-slate)" />
			<path d="M62 36 H78 M62 48 H78" stroke-width="1" opacity="0.35" />
			<rect x="66" y="27" width="3" height="3" fill="var(--color-mustard)" stroke="none" />
			<path d="M70 18 V12" stroke-width="1.6" />

			<!-- a short chimney -->
			<rect x="86" y="34" width="7" height="26" fill="var(--color-banner-slate)" />
			<path d="M86 40 H93 M86 48 H93" stroke-width="1" opacity="0.35" />

			<!-- the cracking tower and its side pipe -->
			<path d="M296 60 V26 Q296 20 307 20 Q318 20 318 26 V60 Z" fill="var(--color-banner-slate)" />
			<path d="M296 34 H318 M296 46 H318" stroke-width="1" opacity="0.35" />
			<rect x="302" y="27" width="3" height="3" fill="var(--color-mustard)" stroke="none" />
			<path d="M318 32 H328 V44" fill="none" stroke-width="1.8" />

			<!-- a storage tank with a ladder -->
			<path d="M332 60 V48 Q332 42 344 42 Q356 42 356 48 V60 Z" fill="var(--color-banner-slate)" />
			<path d="M340 42 V60 M348 42 V60" stroke-width="1" opacity="0.5" />

			<!-- the far column and chimney -->
			<path d="M366 60 V35 Q366 30 373 30 Q380 30 380 35 V60 Z" fill="var(--color-banner-slate)" />
			<rect x="371" y="38" width="3" height="3" fill="var(--color-mustard)" stroke="none" />
			<rect x="392" y="38" width="7" height="22" fill="var(--color-banner-slate)" />
			<path d="M392 44 H399" stroke-width="1" opacity="0.35" />
		</g>

		<!-- the flare stacks, burning over the skyline -->
		<circle cx="151" cy="18" r="14" fill="var(--color-explosion-yellow)" opacity="0.1" />
		<g stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round">
			<path d="M146 60 V32 L151 28 L156 32 V60 Z" fill="var(--color-banner-slate)" />
			<path d="M146 44 H156 M146 52 H156" stroke-width="1" opacity="0.4" />
			<g class="flare-flame">
				<path d="M151 28 Q159 18 153 9 Q150 4 148 9 Q141 18 151 28 Z" fill="var(--color-mustard)" />
				<path
					d="M151 26 Q155 20 152 14 Q150 11 149 14 Q146 20 151 26 Z"
					fill="var(--color-tie-red)"
				/>
			</g>
		</g>
		<g stroke="var(--color-ink)" stroke-width="1.6" stroke-linejoin="round">
			<path d="M229 60 V42 L232 39 L235 42 V60 Z" fill="var(--color-banner-slate)" />
			<g class="flare-flame flare-flame-small">
				<path
					d="M232 39 Q237 33 233 27 Q231 24 230 27 Q226 33 232 39 Z"
					fill="var(--color-mustard)"
				/>
				<path
					d="M232 38 Q234 34 232 31 Q231 29 230 31 Q228 34 232 38 Z"
					fill="var(--color-tie-red)"
				/>
			</g>
		</g>

		<!-- the pipe run across the field -->
		<g fill="none" stroke-linecap="round">
			<path d="M36 58 V36 H12" stroke="var(--color-ink)" stroke-width="9" />
			<path d="M36 58 V36 H12" stroke="var(--color-khaki)" stroke-width="5.5" />
			<path d="M356 58 V74" stroke="var(--color-ink)" stroke-width="9" />
			<path d="M356 58 V74" stroke="var(--color-khaki)" stroke-width="5.5" />
			<path d="M-6 58 H426" stroke="var(--color-ink)" stroke-width="12" />
			<path d="M-6 58 H426" stroke="var(--color-khaki)" stroke-width="8" />
			<path d="M-6 55 H426" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.35" />
		</g>

		<!-- the pipe supports down to the ground -->
		{#each [70, 170, 290, 390] as x (x)}
			<rect
				x={x - 2.5}
				y="64"
				width="5"
				height="10"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x={x - 5}
				y="72"
				width="10"
				height="3"
				rx="1"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}

		<!-- the flange collars -->
		{#each flanges as x (x)}
			<rect
				x={x - 4.5}
				y="48"
				width="9"
				height="20"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx={x} cy="52" r="1.3" fill="var(--color-ink)" />
			<circle cx={x} cy="64" r="1.3" fill="var(--color-ink)" />
		{/each}

		<!-- a drip from the middle flange -->
		<path
			d="M214 66 q3 4 0 5 q-3 -1 0 -5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>

		<!-- the hand valve -->
		<rect
			x="265"
			y="40"
			width="6"
			height="12"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle cx="268" cy="36" r="10" fill="none" stroke="var(--color-ink)" stroke-width="4.5" />
		<circle cx="268" cy="36" r="10" fill="none" stroke="var(--color-mustard)" stroke-width="2.5" />
		<path d="M258 36 H278 M268 26 V46" stroke="var(--color-ink)" stroke-width="1.8" />
		<circle cx="268" cy="36" r="2.6" fill="var(--color-ink)" />

		<!-- the detector dial on the pipe -->
		<path d="M124 48 V52" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(124 38) scale(0.56)">
			<LeakPatrolGauge {level} />
		</g>

		<!-- the hissing plume at the joint -->
		<g class="plume" style:opacity={0.55 + level * 0.45}>
			<circle
				class="plume-puff"
				cx="182"
				cy="46"
				r="4.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				class="plume-puff"
				cx="186"
				cy="38"
				r="6"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				style:animation-delay="-0.9s"
			/>
			<circle
				class="plume-puff"
				cx="180"
				cy="30"
				r="7.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				style:animation-delay="-1.8s"
			/>
			<path
				d="M188 50 q5 -3 3 -8 M174 50 q-4 -4 -2 -9"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				opacity="0.7"
			/>
		</g>

		<!-- the ground and its hazard tape -->
		<rect y="74" width="420" height="22" fill="var(--color-sand)" />
		<path d="M0 74 H420" stroke="var(--color-ink)" stroke-width="2.5" />
		<rect y="85" width="420" height="11" fill="url(#{uid}-hazard)" />
		<path d="M0 85 H420" stroke="var(--color-ink)" stroke-width="2" />
		<ellipse cx="60" cy="80" rx="2.5" ry="1" fill="var(--color-ink)" opacity="0.18" />
		<ellipse cx="150" cy="82" rx="2" ry="0.9" fill="var(--color-ink)" opacity="0.18" />
		<ellipse cx="300" cy="79" rx="2.4" ry="1" fill="var(--color-ink)" opacity="0.18" />

		<!-- the puddle under the drip -->
		<ellipse
			cx="214"
			cy="80"
			rx="28"
			ry="5.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<ellipse cx="206" cy="78.5" rx="10" ry="1.8" fill="var(--color-paper)" opacity="0.5" />
		<path
			d="M198 81 q6 3 12 0"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.5"
		/>

		<!-- the patrol truck, its searchlight sweeping the field -->
		<g transform="translate(46 72)">
			<LeakPatrolPatrolTruck />
		</g>

		<!-- a hydrant by the fence line -->
		<g transform="translate(396 78)" stroke-linejoin="round">
			<rect
				x="-4"
				y="-12"
				width="8"
				height="12"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M-7 -8 H7" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cx="0"
				cy="-13"
				r="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
		</g>

		<!-- the frame -->
		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="93"
			rx="9"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.refinery-scene {
		display: block;
	}

	.flare-flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: flare-flicker 900ms ease-in-out infinite alternate;
	}

	.flare-flame-small {
		animation-duration: 700ms;
		animation-delay: -350ms;
	}

	.plume-puff {
		transform-box: fill-box;
		transform-origin: center;
		animation: plume-rise 2.7s ease-out infinite;
	}

	@keyframes flare-flicker {
		from {
			transform: scale(1, 0.86) translateY(1px);
			opacity: 0.85;
		}
		to {
			transform: scale(0.88, 1.1);
			opacity: 1;
		}
	}

	@keyframes plume-rise {
		0% {
			transform: translateY(4px) scale(0.7);
			opacity: 0;
		}
		25% {
			opacity: 0.85;
		}
		100% {
			transform: translateY(-14px) scale(1.15);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flare-flame,
		.plume-puff {
			animation: none;
		}
	}
</style>
