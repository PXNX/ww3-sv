<!--
	The parlour around the ritual: a heavy curtain and a rod, a night window, hanging stars, a
	chalk pentagram on the floor with the black cat on its cushion, dripping candles, a crystal
	ball on a little table and a fan of tarot cards. Purely decorative - hidden from screen
	readers, no pointer events - and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import PurrPentagramCandle from './PurrPentagramCandle.svelte';
	import PurrPentagramCrystalBall from './PurrPentagramCrystalBall.svelte';
	import PurrPentagramTarot from './PurrPentagramTarot.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** The chalk star on the floor, squashed into perspective */
	const CHALK = { x: 268, y: 137, rx: 66, ry: 15 };
	const pentPoints = Array.from({ length: 5 }, (_, corner) => {
		const angle = -Math.PI / 2 + (corner * 2 * Math.PI) / 5;
		return `${(CHALK.x + Math.cos(angle) * CHALK.rx).toFixed(1)},${(CHALK.y + Math.sin(angle) * CHALK.ry).toFixed(1)}`;
	});
	const pentagram = [0, 2, 4, 1, 3, 0].map((corner) => pentPoints[corner]).join(' ');

	/** A five-pointed star as a polygon, used for the hanging stars */
	function starPoints(cx: number, cy: number, radius: number): string {
		return Array.from({ length: 10 }, (_, corner) => {
			const r = corner % 2 === 0 ? radius : radius * 0.42;
			const angle = -Math.PI / 2 + (corner * Math.PI) / 5;
			return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
		}).join(' ');
	}

	const HANGING = [
		{ x: 126, y: 48, r: 8, delay: 0 },
		{ x: 236, y: 32, r: 6.5, delay: -1.6 },
		{ x: 350, y: 56, r: 9, delay: -3.1 }
	];
</script>

<svg
	class="parlour {className}"
	viewBox="0 0 480 160"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="476" height="156" rx="10" />
		</clipPath>
		<pattern id="{uid}-wall" width="38" height="32" patternUnits="userSpaceOnUse">
			<path
				d="M9 8 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5 z"
				fill="var(--color-ink)"
				opacity="0.07"
			/>
			<circle cx="28" cy="24" r="1.2" fill="var(--color-ink)" opacity="0.08" />
		</pattern>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.35" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- The wallpapered wall and the floor -->
		<rect width="480" height="160" fill="var(--color-sand)" />
		<rect width="480" height="128" fill="url(#{uid}-wall)" />
		<rect y="126" width="480" height="34" fill="var(--color-mustard)" opacity="0.22" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.22">
			<path d="M0 137 H480 M0 148 H480" />
			{#each [40, 132, 224, 316, 408] as x (x)}
				<path d="M{x} 126 V137 M{x + 46} 137 V148 M{x} 148 V160" />
			{/each}
		</g>
		<rect
			y="122"
			width="480"
			height="6"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>

		<!-- The glow of the candles around the ritual -->
		<ellipse cx="268" cy="136" rx="120" ry="34" fill="url(#{uid}-glow)" />

		<!-- The night window -->
		<g transform="translate(88 26)">
			<path
				d="M0 78 V30 Q0 0 30 0 H66 Q96 0 96 30 V78 Z"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="4"
			/>
			<path d="M48 0 V78 M0 34 H96" stroke="var(--color-mustard)" stroke-width="3" opacity="0.45" />
			<circle cx="62" cy="20" r="10" fill="var(--color-explosion-yellow)" />
			<circle cx="58" cy="17" r="2" fill="var(--color-sand)" opacity="0.5" />
			<circle cx="65" cy="24" r="1.4" fill="var(--color-sand)" opacity="0.5" />
			<path
				d="M18 16 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2 z"
				fill="var(--color-paper)"
				opacity="0.9"
			/>
			<circle cx="24" cy="52" r="1.5" fill="var(--color-paper)" opacity="0.8" />
			<circle cx="78" cy="58" r="1.2" fill="var(--color-paper)" opacity="0.7" />
			<rect
				x="-8"
				y="78"
				width="112"
				height="8"
				rx="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
		</g>

		<!-- A little moon picture on the wall -->
		<g transform="translate(214 60)">
			<ellipse
				rx="19"
				ry="24"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<ellipse rx="14" ry="19" fill="var(--color-stage)" />
			<path d="M4 -8 a8 8 0 1 0 0 16 a7 7 0 1 1 0 -16" fill="var(--color-explosion-yellow)" />
			<circle cx="-5" cy="7" r="1.6" fill="var(--color-paper)" opacity="0.85" />
			<circle cx="5" cy="10" r="1" fill="var(--color-paper)" opacity="0.6" />
		</g>

		<!-- The heavy curtains -->
		<path
			class="curtain curtain-left"
			d="M0 8 H58 Q48 58 56 96 Q62 122 54 158 H0 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M16 8 Q12 58 20 96 Q24 124 18 158 M34 8 Q30 58 36 96 Q40 124 34 158"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			opacity="0.35"
		/>
		<path
			class="curtain curtain-right"
			d="M480 8 H422 Q432 58 424 96 Q418 122 426 158 H480 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M464 8 Q468 58 460 96 Q456 124 462 158 M446 8 Q450 58 444 96 Q440 124 446 158"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			opacity="0.35"
		/>
		<path
			d="M0 88 Q22 82 46 90 M480 88 Q458 82 434 90"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="6"
			stroke-linecap="round"
		/>

		<!-- The rod the stars and the curtains hang from -->
		<path d="M0 8 H480" stroke="var(--color-ink)" stroke-width="4" />
		<circle
			cx="4"
			cy="8"
			r="5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="476"
			cy="8"
			r="5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>

		<!-- Hanging stars -->
		{#each HANGING as star (star.x)}
			<g class="hanging" style="animation-delay: {star.delay}s; transform-origin: {star.x}px 8px;">
				<path d="M{star.x} 8 V{star.y - star.r}" stroke="var(--color-ink)" stroke-width="1.5" />
				<polygon
					points={starPoints(star.x, star.y, star.r)}
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
			</g>
		{/each}

		<!-- The chalk pentagram on the floor -->
		<g class="chalk">
			<ellipse
				cx={CHALK.x}
				cy={CHALK.y}
				rx={CHALK.rx}
				ry={CHALK.ry}
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="3"
				stroke-dasharray="7 3"
				opacity="0.9"
			/>
			<ellipse
				cx={CHALK.x}
				cy={CHALK.y}
				rx={CHALK.rx - 4}
				ry={CHALK.ry - 2}
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.5"
				opacity="0.5"
			/>
			<polygon
				points={pentagram}
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2.6"
				stroke-linejoin="round"
				opacity="0.9"
			/>
			<polygon
				points={pentagram}
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1"
				stroke-linejoin="round"
				opacity="0.5"
				transform="translate(1 1)"
			/>
		</g>

		<!-- The black cat on its cushion, right in the middle of the star -->
		<g transform="translate(268 128)">
			<ellipse
				cx="0"
				cy="8"
				rx="30"
				ry="10"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-24 8 q24 8 48 0"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.35"
			/>
			<circle
				cx="-30"
				cy="8"
				r="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				cx="30"
				cy="8"
				r="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>

			<path
				class="tail"
				d="M10 6 C30 4 32 -10 20 -16"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="7"
				stroke-linecap="round"
			/>
			<ellipse cx="0" cy="-8" rx="15" ry="16" fill="var(--color-ink)" />
			<ellipse cx="0" cy="-34" rx="13" ry="12" fill="var(--color-ink)" />
			<polygon points="-11,-40 -14,-52 -3,-44" fill="var(--color-ink)" />
			<polygon points="11,-40 14,-52 3,-44" fill="var(--color-ink)" />
			<polygon points="-9,-42 -11,-48 -5,-44" fill="var(--color-tie-red)" opacity="0.7" />
			<polygon points="9,-42 11,-48 5,-44" fill="var(--color-tie-red)" opacity="0.7" />

			<ellipse cx="-5" cy="-35" rx="3.2" ry="4" fill="var(--color-explosion-yellow)" />
			<ellipse cx="5" cy="-35" rx="3.2" ry="4" fill="var(--color-explosion-yellow)" />
			<ellipse cx="-5" cy="-35" rx="1" ry="3.4" fill="var(--color-ink)" />
			<ellipse cx="5" cy="-35" rx="1" ry="3.4" fill="var(--color-ink)" />
			<path d="M-2 -29 h4 l-2 2.5 z" fill="var(--color-tie-red)" />
			<path
				d="M-6 -26 q-6 1 -9 -1 M-6 -24 q-6 3 -10 2 M6 -26 q6 1 9 -1 M6 -24 q6 3 10 2"
				stroke="var(--color-paper)"
				stroke-width="1"
				opacity="0.7"
				fill="none"
			/>

			<path d="M-10 -22 q10 5 20 0" fill="none" stroke="var(--color-tie-red)" stroke-width="2.5" />
			<circle
				cx="0"
				cy="-21"
				r="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>

		<!-- The candles -->
		<PurrPentagramCandle x={50} y={148} scale={1.05} />
		<PurrPentagramCandle x={440} y={148} scale={0.95} delay={-0.8} />
		<PurrPentagramCandle x={178} y={104} scale={0.5} delay={-1.3} />

		<!-- The little table with the crystal ball -->
		<g transform="translate(372 0)">
			<ellipse cx="0" cy="150" rx="34" ry="4" fill="var(--color-ink)" opacity="0.15" />
			<rect
				x="-30"
				y="124"
				width="60"
				height="7"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-22 131 V150 M22 131 V150"
				stroke="var(--color-ink)"
				stroke-width="4"
				stroke-linecap="round"
			/>
			<path
				d="M-22 131 V150 M22 131 V150"
				stroke="var(--color-sand)"
				stroke-width="1.5"
				stroke-linecap="round"
				opacity="0.5"
			/>
		</g>
		<PurrPentagramCrystalBall x={372} y={124} />

		<!-- The tarot cards fanned out on the floor -->
		<g transform="translate(112 136) scale(1 0.72) rotate(-4)">
			<PurrPentagramTarot />
		</g>
	</g>

	<rect
		x="1.5"
		y="1.5"
		width="477"
		height="157"
		rx="10"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
</svg>

<style>
	.parlour {
		filter: drop-shadow(3px 3px 0 var(--color-ink));
	}

	.curtain {
		transform-box: view-box;
		animation: curtain-breathe 7s ease-in-out infinite alternate;
	}

	.curtain-left {
		transform-origin: 30px 8px;
	}

	.curtain-right {
		transform-origin: 450px 8px;
		animation-delay: -3s;
	}

	.hanging {
		transform-box: view-box;
		animation: star-sway 5s ease-in-out infinite alternate;
	}

	.tail {
		transform-box: fill-box;
		transform-origin: left bottom;
		animation: tail-swish 3s ease-in-out infinite alternate;
	}

	@keyframes curtain-breathe {
		from {
			transform: rotate(-0.3deg);
		}
		to {
			transform: rotate(0.35deg);
		}
	}

	@keyframes star-sway {
		from {
			transform: rotate(-2deg);
		}
		to {
			transform: rotate(2deg);
		}
	}

	@keyframes tail-swish {
		from {
			transform: rotate(-4deg);
		}
		to {
			transform: rotate(8deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.curtain,
		.hanging,
		.tail {
			animation: none;
		}
	}
</style>
