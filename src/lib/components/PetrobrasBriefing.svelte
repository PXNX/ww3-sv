<!--
	The Petrobras briefing: the boardroom with its long table, the share chart on the screen, the
	projector beam and the feed's eye on the wall monitor, with the offshore rig framed in the
	window behind. Purely decorative art for the pause and briefing cards, hidden from screen
	readers; the eye, beam, chart and dust stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const suits = [
		{ x: 150, coat: 'var(--color-banner-slate)', tie: 'var(--color-tie-red)' },
		{ x: 210, coat: 'var(--color-stage)', tie: 'var(--color-mustard)' },
		{ x: 270, coat: 'var(--color-banner-slate)', tie: 'var(--color-flag-blue)' }
	];
</script>

<svg
	class="pointer-events-none block w-full {className}"
	viewBox="0 0 420 170"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="166" rx="10" />
		</clipPath>
		<linearGradient id="{uid}-window" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-paper)" />
			<stop offset="58%" stop-color="var(--color-sand)" />
			<stop offset="100%" stop-color="var(--color-flag-blue)" stop-opacity="0.5" />
		</linearGradient>
		<linearGradient id="{uid}-screen" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-stage)" />
			<stop offset="100%" stop-color="var(--color-ink)" />
		</linearGradient>
		<linearGradient id="{uid}-beam" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.05" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.5" />
		</linearGradient>
		<linearGradient id="{uid}-table" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-mustard)" />
			<stop offset="100%" stop-color="var(--color-mustard)" stop-opacity="0.65" />
		</linearGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the panelled wall and its skirting -->
		<rect width="420" height="170" fill="var(--color-sand)" />
		{#each [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390] as x (x)}
			<line
				x1={x}
				y1="0"
				x2={x}
				y2="118"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.12"
			/>
		{/each}
		<rect y="112" width="420" height="6" fill="var(--color-mustard)" />
		<line x1="0" y1="112" x2="420" y2="112" stroke="var(--color-ink)" stroke-width="2" />
		<line
			x1="0"
			y1="118"
			x2="420"
			y2="118"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.4"
		/>

		<!-- the window on the Atlantic, with the rig out on the water -->
		<g>
			<rect
				x="158"
				y="12"
				width="110"
				height="52"
				fill="url(#{uid}-window)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<circle
				cx="238"
				cy="26"
				r="7"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M158 48 Q168 46 174 42 Q180 38 186 44 Q192 48 200 48 Q210 44 218 47 Q226 50 234 47 Q244 43 252 48 Q260 51 268 48 V64 H158 Z"
				fill="var(--color-flag-blue)"
				opacity="0.5"
			/>
			<g
				transform="translate(202 46)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				fill="none"
				opacity="0.8"
			>
				<path d="M-13 0 H13 M-8 0 V-4 M8 0 V-4 M-4 0 L0 -13 M4 0 L0 -13 M-4 -6 H4 M-2 -10 H2" />
				<path d="M-13 -2 L-18 -7 M11 -2 L15 -6" />
			</g>
			<path
				d="M158 52 Q174 49 190 52 T222 52 T254 52 T268 52"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.5"
				opacity="0.7"
			/>
			<line x1="213" y1="12" x2="213" y2="64" stroke="var(--color-ink)" stroke-width="2" />
			<line x1="158" y1="38" x2="268" y2="38" stroke="var(--color-ink)" stroke-width="1.5" />
			<rect
				x="152"
				y="62"
				width="122"
				height="5"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M152 8 Q138 34 148 66 H162 Q152 36 164 8 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M274 8 Q288 34 278 66 H264 Q274 36 262 8 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>

		<!-- the projector and the share-price slide -->
		<g>
			<rect
				x="126"
				y="6"
				width="22"
				height="9"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="145"
				cy="10.5"
				r="2.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M146 8 L118 22 V84 L146 13 Z" fill="url(#{uid}-beam)" class="brief-beam" />
			<rect
				x="14"
				y="16"
				width="106"
				height="64"
				rx="3"
				fill="url(#{uid}-screen)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="19"
				y="21"
				width="96"
				height="54"
				rx="2"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1"
				opacity="0.25"
			/>
			<rect x="24" y="26" width="34" height="3" rx="1.5" fill="var(--color-paper)" opacity="0.7" />
			<rect x="24" y="32" width="20" height="2" rx="1" fill="var(--color-paper)" opacity="0.35" />
			<path
				d="M24 68 V42 H96"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1"
				opacity="0.35"
			/>
			<path
				class="brief-chart"
				d="M26 46 L42 44 L54 50 L66 47 L78 58 L92 66"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<circle
				cx="92"
				cy="66"
				r="2.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-paper)"
				stroke-width="1"
			/>
			{#each [[28, 63, 7], [36, 59, 11], [44, 61, 9], [52, 55, 15], [60, 57, 13]] as [x, y, h] (x)}
				<rect {x} {y} width="4" height={h} fill="var(--color-flag-blue)" opacity="0.8" />
			{/each}
			<g transform="translate(82 38)">
				<circle
					r="8"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-paper)"
					stroke-width="1.2"
				/>
				<path d="M0 0 L0 -8 A8 8 0 0 1 7 4 Z" fill="var(--color-tie-red)" />
				<circle r="2.5" fill="var(--color-stage)" />
			</g>
			<line x1="67" y1="80" x2="67" y2="90" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M58 90 H76" stroke="var(--color-ink)" stroke-width="2" />
		</g>

		<!-- the feed's eye on the wall monitor -->
		<g>
			<rect
				x="304"
				y="14"
				width="100"
				height="66"
				rx="4"
				fill="url(#{uid}-screen)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="309"
				y="19"
				width="90"
				height="56"
				rx="2"
				fill="none"
				stroke="var(--color-flag-blue)"
				stroke-width="1"
				opacity="0.4"
			/>
			<rect x="314" y="23" width="22" height="3" rx="1.5" fill="var(--color-paper)" opacity="0.7" />
			<circle class="brief-live" cx="386" cy="25" r="2.5" fill="var(--color-tie-red)" />
			<rect x="380" y="28" width="12" height="2" rx="1" fill="var(--color-tie-red)" opacity="0.8" />
			<g transform="translate(354 47)">
				<g class="brief-blink">
					<path
						d="M-24 0 Q0 -19 24 0 Q0 19 -24 0 Z"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="2.5"
					/>
					<circle
						r="10"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<circle class="brief-pupil" r="4.5" fill="var(--color-ink)" />
					<circle cx="-1.5" cy="-1.5" r="1.3" fill="var(--color-paper)" />
					<path
						d="M-24 0 Q0 -19 24 0"
						fill="none"
						stroke="var(--color-ink)"
						stroke-width="1"
						opacity="0.4"
					/>
				</g>
			</g>
			{#each [[316, 62], [316, 68], [342, 65]] as [x, y] (x + '-' + y)}
				<rect
					{x}
					{y}
					width={x === 342 ? 40 : 20}
					height="2"
					rx="1"
					fill="var(--color-paper)"
					opacity="0.3"
				/>
			{/each}
			<line x1="354" y1="80" x2="354" y2="90" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M344 90 H364" stroke="var(--color-ink)" stroke-width="2.5" />
		</g>

		<!-- the chairs behind the table -->
		{#each suits as suit (suit.x)}
			<g transform="translate({suit.x} 92)">
				<path
					d="M-14 22 Q-14 2 0 0 Q14 2 14 22 Z"
					fill={suit.coat}
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="0"
					cy="-4"
					r="5"
					fill="var(--color-skin)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<path
					d="M-5 -6 Q-4 -11 0 -11 Q4 -11 5 -6 Q2 -9 0 -9 Q-2 -9 -5 -6 Z"
					fill="var(--color-ink)"
				/>
				<path
					d="M-4 3 L0 7 L4 3 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<path
					d="M0 6 L1.5 8 L0 14 L-1.5 8 Z"
					fill={suit.tie}
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
			</g>
		{/each}

		<!-- the long table, seen down its length -->
		<path
			d="M54 106 Q210 98 366 106 L420 170 H0 Z"
			fill="url(#{uid}-table)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M54 106 Q210 98 366 106"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2"
			opacity="0.5"
		/>
		<path
			d="M74 118 Q210 112 346 118"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.25"
		/>
		<path
			d="M30 146 Q210 138 390 146"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.2"
		/>

		<!-- papers, a chart, coffee, a phone and a shark in a glass -->
		<g>
			<g transform="translate(104 120) rotate(-4)">
				<rect
					width="46"
					height="30"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<rect x="5" y="5" width="22" height="2" rx="1" fill="var(--color-ink)" opacity="0.5" />
				<path
					d="M5 24 L13 20 L20 22 L28 15 L36 19 L41 12"
					fill="none"
					stroke="var(--color-tie-red)"
					stroke-width="1.8"
				/>
				<path
					d="M5 12 H20 M5 15 H16"
					stroke="var(--color-banner-slate)"
					stroke-width="1"
					opacity="0.6"
				/>
			</g>
			<g transform="translate(246 126) rotate(3)">
				<rect
					width="42"
					height="26"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<rect x="4" y="16" width="5" height="6" fill="var(--color-flag-blue)" />
				<rect x="12" y="12" width="5" height="10" fill="var(--color-flag-blue)" />
				<rect x="20" y="8" width="5" height="14" fill="var(--color-tie-red)" />
				<path d="M4 6 H28" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.5" />
				<path d="M4 9 H20" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
			</g>
			<g transform="translate(196 136)">
				<ellipse
					rx="7"
					ry="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path d="M-7 0 Q0 -5 7 0" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
				<path
					d="M-9 0 Q-12 0 -12 3 Q-12 6 -8 6"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M-3 -3 Q-5 -7 -1 -8 M3 -3 Q5 -7 1 -8"
					stroke="var(--color-paper)"
					stroke-width="1.2"
					fill="none"
					opacity="0.8"
				/>
			</g>
			<g transform="translate(300 132) rotate(2)">
				<rect width="12" height="22" rx="2" fill="var(--color-ink)" />
				<rect x="2" y="3" width="8" height="13" fill="var(--color-flag-blue)" opacity="0.7" />
				<circle cx="6" cy="19" r="1.2" fill="var(--color-paper)" />
			</g>
			<g transform="translate(348 122)">
				<path
					d="M-8 0 H8 L6 14 H-6 Z"
					fill="var(--color-flag-blue)"
					opacity="0.35"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path d="M-6 0 H6" stroke="var(--color-ink)" stroke-width="1.5" />
				<path
					d="M0 6 Q-3 2 0 -2 Q3 2 0 6 Z"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<path
					d="M-6 4 Q0 2 6 4"
					fill="none"
					stroke="var(--color-paper)"
					stroke-width="1"
					opacity="0.7"
				/>
			</g>
			<g transform="translate(158 150) rotate(-2)">
				<rect
					width="30"
					height="12"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<path d="M5 4 H25 M5 8 H18" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
			</g>
		</g>

		<!-- the backs of two chairs in the foreground -->
		<path
			d="M0 170 Q4 148 28 146 Q52 148 56 170 Z"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M364 170 Q368 148 392 146 Q416 148 420 170 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>

		<!-- dust in the projector light -->
		{#each [[70, 34], [92, 48], [58, 60], [84, 70], [104, 30]] as [x, y], index (x + '-' + y)}
			<circle
				class="brief-mote"
				cx={x}
				cy={y}
				r="1.1"
				fill="var(--color-paper)"
				style:animation-delay="{index * 0.5}s"
			/>
		{/each}

		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="167"
			rx="10.5"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.brief-beam {
		animation: brief-beam 3.6s ease-in-out infinite alternate;
	}

	.brief-chart {
		stroke-dasharray: 110;
		animation: brief-chart 5s ease-in-out infinite;
	}

	.brief-blink {
		transform-box: fill-box;
		transform-origin: center;
		animation: brief-blink 6s ease-in-out infinite;
	}

	.brief-pupil {
		animation: brief-pupil 5.5s ease-in-out infinite alternate;
	}

	.brief-live {
		animation: brief-live 1.2s steps(2) infinite;
	}

	.brief-mote {
		animation: brief-mote 3.4s ease-in-out infinite alternate;
	}

	@keyframes brief-beam {
		from {
			opacity: 0.55;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes brief-chart {
		0% {
			stroke-dashoffset: 110;
		}
		45%,
		100% {
			stroke-dashoffset: 0;
		}
	}

	@keyframes brief-blink {
		0%,
		91%,
		100% {
			transform: scaleY(1);
		}
		94% {
			transform: scaleY(0.1);
		}
		97% {
			transform: scaleY(1);
		}
	}

	@keyframes brief-pupil {
		from {
			translate: -1.5px 0;
		}
		to {
			translate: 1.8px 1px;
		}
	}

	@keyframes brief-live {
		50% {
			opacity: 0.25;
		}
	}

	@keyframes brief-mote {
		from {
			opacity: 0.1;
			translate: 0 2px;
		}
		to {
			opacity: 0.7;
			translate: 0 -2px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.brief-beam,
		.brief-chart,
		.brief-blink,
		.brief-pupil,
		.brief-live,
		.brief-mote {
			animation: none;
		}
	}
</style>
