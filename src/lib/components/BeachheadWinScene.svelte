<!--
	The victory beach: the flag planted in the sand, a palm leaning over it, a landing craft on
	the surf, a barrage balloon and gulls in a sunny sky, and the smoke of the fight drifting away
	on the horizon. Purely decorative: hidden from screen readers, and every loop stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="win-scene {className}"
	viewBox="0 0 360 100"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="3" y="3" width="354" height="94" rx="8" />
		</clipPath>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- sky, sun and clouds -->
		<rect
			width="360"
			height="100"
			fill="color-mix(in srgb, var(--color-flag-blue) 28%, var(--color-paper))"
		/>
		<g class="sun-rays" transform="translate(48 26)">
			{#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}
				<path
					d="M0 -17 L0 -22"
					transform="rotate({angle})"
					stroke="var(--color-mustard)"
					stroke-width="2.2"
					stroke-linecap="round"
				/>
			{/each}
		</g>
		<circle
			cx="48"
			cy="26"
			r="12"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>

		<g
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			stroke-linejoin="round"
		>
			<path d="M118 24 q0 -7 8 -7 q2 -6 9 -4 q7 -2 9 4 q8 0 8 7 q0 5 -7 5 h-20 q-7 0 -7 -5 Z" />
			<path
				d="M176 38 q0 -6 6 -6 q2 -5 7 -3 q5 -2 7 3 q6 0 6 6 q0 4 -5 4 h-16 q-5 0 -5 -4 Z"
				opacity="0.85"
			/>
		</g>

		<!-- barrage balloon on its cable -->
		<g transform="translate(302 22) scale(0.72)">
			<g class="balloon">
				<path
					d="M-30 0 C-30 -13 -15 -20 0 -20 C15 -20 30 -13 30 0 C30 12 15 18 0 18 C-15 18 -30 12 -30 0 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
				/>
				<path
					d="M-30 0 C-20 -5 -10 -6 0 -6 C12 -6 22 -5 30 0"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.3"
					opacity="0.4"
				/>
				<path
					d="M26 -8 L40 -16 L38 -2 L42 10 L26 6 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2.2"
					stroke-linejoin="round"
				/>
				<path
					d="M0 18 Q-4 32 4 44"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.2"
					stroke-dasharray="2 4"
					opacity="0.55"
				/>
			</g>
		</g>

		<!-- gulls -->
		<g class="gull" style:--delay="-0.4s">
			<path
				d="M156 30 Q160 25 164 30 Q168 25 172 30"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linecap="round"
			/>
		</g>
		<g class="gull" style:--delay="-1s">
			<path
				d="M192 20 Q195 16 198 20 Q201 16 204 20"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linecap="round"
			/>
		</g>

		<!-- the smoke of the fight drifting off the horizon -->
		<g class="smoke" transform="translate(20 58)">
			<circle cx="0" cy="-4" r="9" fill="var(--color-banner-slate)" opacity="0.3" />
			<circle cx="-4" cy="-14" r="7" fill="var(--color-banner-slate)" opacity="0.35" />
			<circle cx="2" cy="-23" r="5.5" fill="var(--color-banner-slate)" opacity="0.3" />
			<circle cx="-2" cy="-30" r="4" fill="var(--color-banner-slate)" opacity="0.22" />
		</g>
		<g class="smoke" transform="translate(52 58)" style:--delay="-2.2s">
			<circle cx="0" cy="-3" r="7" fill="var(--color-banner-slate)" opacity="0.25" />
			<circle cx="3" cy="-11" r="5.5" fill="var(--color-banner-slate)" opacity="0.28" />
			<circle cx="-1" cy="-19" r="4" fill="var(--color-banner-slate)" opacity="0.2" />
		</g>

		<!-- the sea -->
		<rect y="58" width="360" height="30" fill="var(--color-flag-blue)" />
		<path d="M0 58 H360" stroke="var(--color-ink)" stroke-width="2.4" />
		<g
			stroke="var(--color-paper)"
			stroke-width="1.7"
			fill="none"
			opacity="0.5"
			stroke-linecap="round"
		>
			<path d="M18 66 q8 -5 16 0" />
			<path d="M96 72 q8 -5 16 0" />
			<path d="M172 64 q8 -5 16 0" />
			<path d="M256 70 q8 -5 16 0" />
			<path d="M320 62 q8 -5 16 0" />
		</g>

		<!-- the landing craft on the surf -->
		<g transform="translate(70 70)">
			<g class="landing-craft">
				<path
					d="M-34 2 L-26 13 H28 L36 3 L26 -2 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
				<path
					d="M-20 2 L-16 -9 H18 L24 2 Z"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2.2"
					stroke-linejoin="round"
				/>
				<rect
					x="-6"
					y="-17"
					width="14"
					height="9"
					rx="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M28 3 L42 -4"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linecap="round"
				/>
				<path d="M10 -17 V-26" stroke="var(--color-ink)" stroke-width="1.8" />
				<path
					d="M10 -26 L22 -22 L10 -18 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<path
					d="M-38 13 q9 5 18 0"
					stroke="var(--color-paper)"
					stroke-width="2"
					fill="none"
					opacity="0.7"
				/>
			</g>
		</g>

		<!-- the sand, foam and footprints -->
		<path
			d="M0 84 Q52 80 108 83 T216 82 T324 85 T360 83 L360 100 L0 100 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<path
			d="M0 85 Q52 81 108 84 T216 83 T324 86 T360 84"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2.2"
			stroke-dasharray="11 8"
			opacity="0.85"
		/>
		{#each [126, 148, 170] as x, index (x)}
			<ellipse
				cx={x}
				cy={92 + index * 2.4}
				rx="3.4"
				ry="1.7"
				fill="var(--color-ink)"
				opacity="0.14"
				transform="rotate(-12 {x} {92 + index * 2.4})"
			/>
		{/each}

		<!-- the flag, planted -->
		<g transform="translate(236 86)">
			<path d="M0 0 V-52" stroke="var(--color-ink)" stroke-width="3.4" stroke-linecap="round" />
			<path d="M0 0 q-8 4 -14 0" stroke="var(--color-ink)" stroke-width="2.2" fill="none" />
			<g class="win-flag">
				<path
					d="M3 -50 C17 -56 31 -44 45 -48 L45 -32 C31 -28 17 -40 3 -34 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<circle
					cx="24"
					cy="-41"
					r="4.4"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>
		</g>

		<!-- a palm leaning over the beach -->
		<g transform="translate(322 90) scale(0.5)">
			<path
				d="M0 0 C-8 -26 -4 -50 12 -70"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="10"
				stroke-linecap="round"
			/>
			<path
				d="M0 0 C-8 -26 -4 -50 12 -70"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="5"
				stroke-linecap="round"
			/>
			<g class="palm-crown" transform="translate(12 -70)">
				<path
					d="M0 0 C-24 -14 -46 -10 -58 6 C-36 2 -18 4 -2 12 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C-12 -26 -6 -46 8 -56 C6 -34 8 -16 14 0 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C22 -16 44 -12 56 2 C36 0 18 4 2 12 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C-16 12 -30 24 -38 44 C-22 28 -8 18 4 10 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
				<circle
					cx="0"
					cy="0"
					r="5.5"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
			</g>
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="357"
			height="97"
			rx="10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.win-scene {
		display: block;
	}

	.sun-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: sun-turn 40s linear infinite;
	}

	.balloon {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: balloon-sway 6.4s ease-in-out infinite;
	}

	.gull {
		transform-box: fill-box;
		transform-origin: center;
		animation: gull-flap 1.5s ease-in-out var(--delay, 0s) infinite alternate;
	}

	.smoke {
		animation: smoke-drift 6s ease-in-out var(--delay, 0s) infinite alternate;
	}

	.landing-craft {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: craft-bob 3.6s ease-in-out infinite;
	}

	.win-flag {
		transform-box: fill-box;
		transform-origin: 0% 50%;
		animation: flag-wave 1.9s ease-in-out infinite alternate;
	}

	.palm-crown {
		transform-box: fill-box;
		transform-origin: 20% 80%;
		animation: palm-sway 4.6s ease-in-out infinite alternate;
	}

	@keyframes sun-turn {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes balloon-sway {
		0%,
		100% {
			transform: translateX(-3px) rotate(-1.5deg);
		}
		50% {
			transform: translateX(4px) rotate(2deg);
		}
	}

	@keyframes gull-flap {
		from {
			transform: scaleY(1);
		}
		to {
			transform: scaleY(0.5) translateY(1px);
		}
	}

	@keyframes smoke-drift {
		from {
			transform: translate(0, 0) skewX(-2deg);
		}
		to {
			transform: translate(-5px, -2px) skewX(3deg);
		}
	}

	@keyframes craft-bob {
		0%,
		100% {
			transform: translateY(0) rotate(-1deg);
		}
		50% {
			transform: translateY(-2.5px) rotate(1.4deg);
		}
	}

	@keyframes flag-wave {
		from {
			transform: skewY(-3deg) scaleX(0.93);
		}
		to {
			transform: skewY(3deg) scaleX(1);
		}
	}

	@keyframes palm-sway {
		from {
			transform: rotate(-2deg);
		}
		to {
			transform: rotate(2.5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sun-rays,
		.balloon,
		.gull,
		.smoke,
		.landing-craft,
		.win-flag,
		.palm-crown {
			animation: none;
		}
	}
</style>
