<!--
	The colonial plaza for El Presidente's win panel: a bell tower and arcades around a fountain,
	bunting across the square, an arepa cart, palms, a parrot on the lamppost and a capybara by the
	water. Purely decorative: hidden from screen readers, no pointer events, and every ambient loop
	stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const bunting = [
		{ x: 58, y: 37, color: 'var(--color-explosion-yellow)' },
		{ x: 115, y: 45, color: 'var(--color-tie-red)' },
		{ x: 172, y: 49, color: 'var(--color-flag-blue)' },
		{ x: 229, y: 50, color: 'var(--color-explosion-yellow)' },
		{ x: 286, y: 48, color: 'var(--color-tie-red)' },
		{ x: 343, y: 43, color: 'var(--color-flag-blue)' },
		{ x: 381, y: 37, color: 'var(--color-explosion-yellow)' }
	];
	const confetti = [
		{ x: 30, y: 52, rotate: 20, color: 'var(--color-tie-red)' },
		{ x: 128, y: 24, rotate: -15, color: 'var(--color-flag-blue)' },
		{ x: 156, y: 62, rotate: 40, color: 'var(--color-explosion-yellow)' },
		{ x: 210, y: 22, rotate: -30, color: 'var(--color-tie-red)' },
		{ x: 262, y: 64, rotate: 10, color: 'var(--color-flag-blue)' },
		{ x: 306, y: 26, rotate: 35, color: 'var(--color-explosion-yellow)' },
		{ x: 392, y: 60, rotate: -20, color: 'var(--color-tie-red)' }
	];
</script>

<svg
	class="pointer-events-none block w-full {className}"
	viewBox="0 0 420 130"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="126" rx="10" />
		</clipPath>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-paper)" />
			<stop offset="60%" stop-color="var(--color-sand)" />
			<stop offset="100%" stop-color="var(--color-mustard)" stop-opacity="0.5" />
		</linearGradient>
		<pattern id="{uid}-tiles" width="28" height="16" patternUnits="userSpaceOnUse">
			<rect width="28" height="16" fill="var(--color-sand)" />
			<rect width="14" height="8" fill="var(--color-paper)" opacity="0.45" />
			<rect x="14" y="8" width="14" height="8" fill="var(--color-paper)" opacity="0.45" />
		</pattern>
		<pattern id="{uid}-awning" width="10" height="10" patternUnits="userSpaceOnUse">
			<rect width="10" height="10" fill="var(--color-paper)" />
			<rect width="5" height="10" fill="var(--color-tie-red)" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<rect width="420" height="130" fill="url(#{uid}-sky)" />

		<!-- sun and a cloud -->
		<g class="vz-sun-rays" transform="translate(32 26)">
			{#each [-150, -120, -90, -60, -30, 0, 30] as angle (angle)}
				<line
					x1={Math.cos((angle * Math.PI) / 180) * 13}
					y1={Math.sin((angle * Math.PI) / 180) * 13}
					x2={Math.cos((angle * Math.PI) / 180) * 17}
					y2={Math.sin((angle * Math.PI) / 180) * 17}
					stroke="var(--color-ink)"
					stroke-width="1.8"
					stroke-linecap="round"
					opacity="0.5"
				/>
			{/each}
		</g>
		<circle
			cx="32"
			cy="26"
			r="9"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<g transform="translate(270 22) scale(0.7)">
			<path
				d="M-28 8 Q-34 -2 -22 -4 Q-22 -16 -10 -12 Q-4 -22 8 -14 Q20 -16 20 -4 Q30 -2 24 8 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the far colonial skyline -->
		<g fill="var(--color-banner-slate)" opacity="0.22">
			<rect x="0" y="64" width="46" height="40" />
			<rect x="52" y="72" width="30" height="32" />
			<rect x="150" y="68" width="42" height="36" />
			<rect x="200" y="76" width="26" height="28" />
			<rect x="290" y="66" width="38" height="38" />
			<rect x="334" y="74" width="30" height="30" />
			<rect x="376" y="62" width="44" height="42" />
		</g>

		<!-- bunting across the square -->
		<path d="M20 30 Q210 68 400 34" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
		{#each bunting as flag (flag.x)}
			<g class="vz-flag" style:animation-delay="{-(flag.x % 7) * 0.3}s">
				<path
					d="M{flag.x} {flag.y} l7 -1 l-3.5 9 Z"
					fill={flag.color}
					stroke="var(--color-ink)"
					stroke-width="1.2"
					stroke-linejoin="round"
				/>
			</g>
		{/each}
		{#each confetti as bit (bit.x)}
			<rect
				x={bit.x}
				y={bit.y}
				width="5"
				height="3"
				rx="1"
				fill={bit.color}
				stroke="var(--color-ink)"
				stroke-width="0.8"
				transform="rotate({bit.rotate} {bit.x + 2.5} {bit.y + 1.5})"
			/>
		{/each}

		<!-- the plaza floor -->
		<rect y="104" width="420" height="26" fill="url(#{uid}-tiles)" />
		<path d="M0 104 H420" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the bell tower -->
		<g transform="translate(76 104)">
			<g transform="translate(3 4)" fill="var(--color-ink)">
				<rect x="-13" y="-38" width="26" height="38" />
				<rect x="-10" y="-58" width="20" height="20" />
				<rect x="-14" y="-62" width="28" height="5" />
				<path d="M-14 -62 L0 -78 L14 -62 Z" />
			</g>
			<rect
				x="-13"
				y="-38"
				width="26"
				height="38"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="-10"
				y="-58"
				width="20"
				height="20"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-5 -40 V-52 Q0 -57 5 -52 V-40 Z"
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M0 -54 q-4 4 0 7 q4 -3 0 -7" fill="var(--color-explosion-yellow)" />
			<rect
				x="-14"
				y="-62"
				width="28"
				height="5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-14 -62 L0 -78 L14 -62 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path
				d="M0 -78 V-88 M-4.5 -83.5 H4.5"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				stroke-linecap="round"
			/>
			<path
				d="M-6 -12 V-26 Q0 -32 6 -26 V-12 Z"
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#each [0, 1] as band (band)}
				<rect
					x="-15"
					y={-30 + band * 8}
					width="30"
					height="3"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
			{/each}
		</g>

		<!-- the arcades on either side of the tower -->
		{#each [{ x: 8, y: 72, w: 54 }, { x: 94, y: 70, w: 62 }] as building (building.x)}
			<g transform="translate(0 0)">
				<rect
					x={building.x + 3}
					y={building.y + 4}
					width={building.w}
					height={104 - building.y}
					fill="var(--color-ink)"
				/>
				<rect
					x={building.x}
					y={building.y}
					width={building.w}
					height={104 - building.y}
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<rect
					x={building.x - 3}
					y={building.y - 7}
					width={building.w + 6}
					height="8"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				{#each [0, 1, 2] as arch (arch)}
					<path
						d="M{building.x + 7 + arch * 17} 104 V{building.y + 14} Q{building.x +
							13 +
							arch * 17} {building.y + 6} {building.x + 19 + arch * 17} {building.y + 14} V104 Z"
						fill="var(--color-ink)"
					/>
				{/each}
			</g>
		{/each}

		<!-- the fountain -->
		<g transform="translate(226 104)">
			<ellipse cx="0" cy="2" rx="34" ry="6" fill="var(--color-ink)" opacity="0.16" />
			<ellipse
				cx="0"
				cy="0"
				rx="33"
				ry="6"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-28 0 Q-24 -8 0 -8 Q24 -8 28 0"
				fill="var(--color-flag-blue)"
				fill-opacity="0.65"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-4"
				y="-26"
				width="8"
				height="26"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<ellipse
				cx="0"
				cy="-26"
				rx="16"
				ry="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M0 -26 V-36" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle
				cx="0"
				cy="-38"
				r="4"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g class="vz-water" fill="none" stroke="var(--color-flag-blue)" stroke-width="2.4">
				<path d="M-13 -24 Q-11 -14 0 -9" />
				<path d="M13 -24 Q11 -14 0 -9" />
				<path d="M-6 -35 Q-4 -30 0 -27" />
				<path d="M6 -35 Q4 -30 0 -27" />
			</g>
		</g>

		<!-- the lamppost with its parrot -->
		<g transform="translate(176 104)">
			<path d="M0 0 V-46" stroke="var(--color-ink)" stroke-width="3" />
			<path d="M-6 -46 H6" stroke="var(--color-ink)" stroke-width="3" />
			<rect
				x="-6"
				y="-58"
				width="12"
				height="12"
				rx="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<path d="M0 -46 V-52" stroke="var(--color-ink)" stroke-width="2" />
			<g class="vz-parrot" transform="translate(9 -52)">
				<path
					d="M-1 0 Q-6 8 -3 14 Q2 9 1 2 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<ellipse
					cx="0"
					cy="-3"
					rx="5"
					ry="6"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<circle
					cx="2"
					cy="-9"
					r="4"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<circle cx="3.4" cy="-10" r="1.3" fill="var(--color-paper)" />
				<circle cx="3.8" cy="-10" r="0.6" fill="var(--color-ink)" />
				<path
					d="M5 -8 Q8 -7 6 -4.5 Q4 -5.5 4 -7 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		</g>

		<!-- the arepa cart -->
		<g transform="translate(330 104)">
			<g transform="translate(3 4)" fill="var(--color-ink)">
				<rect x="-24" y="-16" width="48" height="16" />
				<rect x="-28" y="-38" width="56" height="8" />
			</g>
			<rect
				x="-24"
				y="-16"
				width="48"
				height="16"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-28 -38 H28 L22 -30 H-22 Z"
				fill="url(#{uid}-awning)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M-20 -38 V-16 M20 -38 V-16" stroke="var(--color-ink)" stroke-width="2.6" />
			<circle
				cx="-14"
				cy="0"
				r="5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="14"
				cy="0"
				r="5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<ellipse
				cx="0"
				cy="-19"
				rx="9"
				ry="3.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			{#each [0, 1] as curl (curl)}
				<path
					class="vz-steam"
					d="M{-4 + curl * 9} -24 Q{-9 + curl * 9} -31 {-4 + curl * 9} -38"
					fill="none"
					stroke="var(--color-paper)"
					stroke-width="2.2"
					stroke-linecap="round"
					style:animation-delay="{-curl * 1.6}s"
				/>
			{/each}
		</g>

		<!-- palms at the edges -->
		<g class="vz-sway" style="color: var(--color-khaki)">
			<path
				d="M14 104 Q16 88 14 74"
				fill="none"
				stroke="currentColor"
				stroke-width="3.6"
				stroke-linecap="round"
			/>
			<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
				<path d="M14 74 Q2 68 -8 72" />
				<path d="M14 74 Q0 78 -8 88" />
				<path d="M14 74 Q26 68 36 72" />
				<path d="M14 74 Q28 78 36 88" />
				<path d="M14 74 Q14 62 18 60" />
			</g>
		</g>
		<g class="vz-sway" style="color: var(--color-khaki); animation-delay: -3s">
			<path
				d="M402 104 Q400 90 402 78"
				fill="none"
				stroke="currentColor"
				stroke-width="3.6"
				stroke-linecap="round"
			/>
			<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
				<path d="M402 78 Q390 72 382 76" />
				<path d="M402 78 Q390 82 382 90" />
				<path d="M402 78 Q414 72 422 76" />
				<path d="M402 78 Q414 82 422 90" />
				<path d="M402 78 Q402 66 406 64" />
			</g>
		</g>

		<!-- the capybara, watching the fountain -->
		<g transform="translate(282 106)">
			<ellipse cx="0" cy="1" rx="18" ry="3" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="-14"
				y="-8"
				width="28"
				height="12"
				rx="6"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="8"
				y="-16"
				width="14"
				height="13"
				rx="6"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="10"
				cy="-17"
				r="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<circle cx="11" cy="-14" r="1" fill="var(--color-ink)" />
			<circle cx="19" cy="-10" r="1.1" fill="var(--color-ink)" />
			<path d="M-9 4 v3 M0 4 v3 M8 4 v3" stroke="var(--color-ink)" stroke-width="2" />
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="127"
			rx="11"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.vz-sun-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: vz-spin 90s linear infinite;
	}

	.vz-flag {
		transform-box: fill-box;
		transform-origin: top center;
		animation: vz-flag 3.6s ease-in-out infinite;
	}

	.vz-water {
		animation: vz-water 2.4s ease-in-out infinite;
	}

	.vz-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-steam 3.8s ease-out infinite;
	}

	.vz-parrot {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-parrot 3s ease-in-out infinite;
	}

	.vz-sway {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-sway 6.4s ease-in-out infinite;
	}

	@keyframes vz-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes vz-flag {
		50% {
			transform: rotate(4deg);
		}
	}

	@keyframes vz-water {
		50% {
			opacity: 0.6;
		}
	}

	@keyframes vz-steam {
		0% {
			opacity: 0;
			transform: translateY(2px) scale(0.7);
		}
		30% {
			opacity: 0.85;
		}
		100% {
			opacity: 0;
			transform: translateY(-10px) scale(1.1);
		}
	}

	@keyframes vz-parrot {
		50% {
			transform: translateY(-1.5px) rotate(-3deg);
		}
	}

	@keyframes vz-sway {
		50% {
			transform: rotate(2.5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.vz-sun-rays,
		.vz-flag,
		.vz-water,
		.vz-steam,
		.vz-parrot,
		.vz-sway {
			animation: none;
		}
	}
</style>
