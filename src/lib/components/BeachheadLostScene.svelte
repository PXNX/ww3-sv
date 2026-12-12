<!--
	The defeat beach: a burning landing craft half sunk in a grey surf, a helmet resting on a
	rifle stuck in the sand, barbed wire, a red flare and a tall smoke column under the rain.
	Purely decorative: hidden from screen readers, and every loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** Rain streaks: where each falls and how far off its drop is */
	const RAIN = [
		{ x: 24, y: 6, delay: -0.2 },
		{ x: 62, y: 16, delay: -0.7 },
		{ x: 104, y: 2, delay: -1.1 },
		{ x: 146, y: 20, delay: -0.4 },
		{ x: 188, y: 8, delay: -0.9 },
		{ x: 228, y: 2, delay: -0.1 },
		{ x: 268, y: 16, delay: -1.3 },
		{ x: 304, y: 6, delay: -0.6 },
		{ x: 338, y: 22, delay: -1 },
		{ x: 82, y: 30, delay: -1.4 },
		{ x: 250, y: 32, delay: -0.3 }
	];
</script>

<svg
	class="lost-scene {className}"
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
		<!-- a low grey sky -->
		<rect
			width="360"
			height="100"
			fill="color-mix(in srgb, var(--color-banner-slate) 34%, var(--color-paper))"
		/>
		<g fill="var(--color-banner-slate)" opacity="0.35">
			<path d="M-20 22 q14 -11 30 -4 q10 -9 28 -2 q16 -4 22 7 q10 7 -2 11 h-78 q-12 -4 0 -12 Z" />
			<path d="M200 12 q12 -9 26 -2 q12 -7 26 0 q14 -2 16 9 q6 7 -4 9 h-60 q-10 -6 -4 -16 Z" />
		</g>

		<!-- rain -->
		{#each RAIN as drop, index (index)}
			<g class="rain" style:--delay="{drop.delay}s">
				<path
					d="M{drop.x} {drop.y} l-4 14"
					stroke="var(--color-paper)"
					stroke-width="1.5"
					stroke-linecap="round"
					opacity="0.5"
				/>
				<path
					d="M{drop.x + 3} {drop.y + 5} l-3 10"
					stroke="var(--color-paper)"
					stroke-width="1"
					stroke-linecap="round"
					opacity="0.35"
				/>
			</g>
		{/each}

		<!-- the flare, burning red over the water -->
		<g transform="translate(312 26)">
			<circle r="14" fill="var(--color-tie-red)" opacity="0.12" />
			<circle r="7" fill="var(--color-tie-red)" opacity="0.2" />
			<circle
				class="flare"
				r="3.2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M0 3 Q-3 12 -8 20"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="1.5"
				stroke-dasharray="3 4"
				opacity="0.6"
			/>
		</g>

		<!-- the sea, dark and choppy -->
		<rect y="58" width="360" height="30" fill="var(--color-banner-slate)" />
		<path d="M0 58 H360" stroke="var(--color-ink)" stroke-width="2.4" />
		<g
			stroke="var(--color-paper)"
			stroke-width="1.7"
			fill="none"
			opacity="0.35"
			stroke-linecap="round"
		>
			<path d="M10 66 q8 -5 16 0" />
			<path d="M120 71 q8 -5 16 0" />
			<path d="M196 64 q8 -5 16 0" />
			<path d="M282 69 q8 -5 16 0" />
			<path d="M330 64 q8 -5 16 0" />
		</g>

		<!-- the smoke column off the wreck -->
		<g class="smoke-column" transform="translate(92 58)">
			<circle cx="0" cy="-6" r="10" fill="var(--color-banner-slate)" opacity="0.55" />
			<circle cx="-4" cy="-17" r="8.5" fill="var(--color-banner-slate)" opacity="0.5" />
			<circle cx="3" cy="-28" r="7" fill="var(--color-banner-slate)" opacity="0.42" />
			<circle cx="-2" cy="-38" r="5.5" fill="var(--color-banner-slate)" opacity="0.32" />
			<circle cx="2" cy="-47" r="4" fill="var(--color-banner-slate)" opacity="0.22" />
		</g>

		<!-- the wrecked craft, listing into the surf -->
		<g transform="translate(90 74) rotate(-9)">
			<g class="wreck">
				<path
					d="M-32 3 L-25 13 H20 L32 5 L22 0 Z"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<path
					d="M-16 3 L-12 -6 H10 L17 3 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.1"
					stroke-linejoin="round"
				/>
				<path
					d="M32 5 L42 12"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<path d="M-8 -6 V-15" stroke="var(--color-ink)" stroke-width="1.7" />
				<path
					d="M-8 -15 L2 -12 L-8 -9 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.3"
				/>
				<path
					d="M-26 13 q8 5 16 0"
					stroke="var(--color-paper)"
					stroke-width="1.8"
					fill="none"
					opacity="0.6"
				/>
			</g>
			<g class="flame" transform="translate(16 -3)">
				<path
					d="M0 0 C-5 -7 2 -10 -2 -17 C5 -12 7 -7 5 -2 C3 2 -2 4 0 0 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
				<path
					d="M1 -2 C-1 -6 2 -8 1 -12"
					fill="none"
					stroke="var(--color-tie-red)"
					stroke-width="1.5"
				/>
			</g>
		</g>

		<!-- the sand, pocked and grey -->
		<path
			d="M0 84 Q52 80 108 83 T216 82 T324 85 T360 83 L360 100 L0 100 Z"
			fill="color-mix(in srgb, var(--color-sand) 68%, var(--color-khaki))"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<path
			d="M0 85 Q52 81 108 84 T216 83 T324 86 T360 84"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2.2"
			stroke-dasharray="11 8"
			opacity="0.6"
		/>
		<g fill="var(--color-ink)" opacity="0.16">
			<ellipse cx="42" cy="94" rx="8" ry="3" />
			<ellipse cx="78" cy="90" rx="4.4" ry="2" />
			<ellipse cx="286" cy="95" rx="10" ry="3.4" />
			<ellipse cx="322" cy="90" rx="4.4" ry="1.8" />
		</g>

		<!-- barbed wire along the sand -->
		<g stroke="var(--color-ink)" stroke-width="1.9" fill="none" opacity="0.75">
			<path d="M-10 87 Q40 93 92 88 T190 90" />
			{#each [16, 52, 88, 124, 160] as x (x)}
				<path
					d="M{x - 4} {88 + Math.sin(x / 18) * 3} l8 8 M{x + 4} {88 + Math.sin(x / 18) * 3} l-8 8"
				/>
			{/each}
		</g>

		<!-- a bunker still holding the bluff on the right -->
		<g transform="translate(302 84)">
			<path
				d="M-30 0 L-24 -18 H24 L30 0 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<rect x="-15" y="-12" width="30" height="5" rx="2.5" fill="var(--color-ink)" />
			<path d="M-30 0 H30" stroke="var(--color-ink)" stroke-width="2" />
			<g stroke="var(--color-ink)" stroke-width="1.6" fill="none" opacity="0.5">
				<path d="M-18 -18 V-24 M0 -18 V-27 M18 -18 V-23" />
			</g>
		</g>

		<!-- helmet on a rifle, stuck in the sand -->
		<g transform="translate(216 94)">
			<path d="M-5 0 L11 -38" stroke="var(--color-ink)" stroke-width="5.4" stroke-linecap="round" />
			<path
				d="M-5 0 L11 -38"
				stroke="var(--color-mustard)"
				stroke-width="2.6"
				stroke-linecap="round"
			/>
			<path d="M2 -3 L-7 5" stroke="var(--color-ink)" stroke-width="3.6" stroke-linecap="round" />
			<g transform="translate(11 -38)">
				<path
					d="M-14 1 C-14 -10 -7 -16 0 -16 C7 -16 14 -10 14 1 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<rect
					x="-17"
					y="0"
					width="34"
					height="4.5"
					rx="2.2"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M-6 -12 C-2 -14 2 -14 6 -12"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.3"
					opacity="0.5"
				/>
			</g>
			<g class="dog-tag" transform="translate(1 2)">
				<path d="M0 0 Q-6 7 -3 14" fill="none" stroke="var(--color-ink)" stroke-width="1.1" />
				<rect
					x="-5.5"
					y="13"
					width="5.5"
					height="8"
					rx="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.1"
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
	.lost-scene {
		display: block;
	}

	.rain {
		animation: rain-fall 1.1s linear var(--delay, 0s) infinite;
	}

	.flare {
		animation: flare-blink 1.4s steps(2) infinite;
	}

	.smoke-column {
		animation: smoke-drift 7s ease-in-out infinite alternate;
	}

	.wreck {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: wreck-rock 4.8s ease-in-out infinite;
	}

	.flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: flame-flicker 0.7s steps(3) infinite alternate;
	}

	.dog-tag {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: tag-sway 2.6s ease-in-out infinite alternate;
	}

	@keyframes rain-fall {
		from {
			transform: translate(0, -10px);
			opacity: 0.9;
		}
		to {
			transform: translate(-5px, 10px);
			opacity: 0.2;
		}
	}

	@keyframes flare-blink {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.35;
		}
	}

	@keyframes smoke-drift {
		from {
			transform: translate(0, 0) skewX(-2deg);
		}
		to {
			transform: translate(5px, -3px) skewX(3deg);
		}
	}

	@keyframes wreck-rock {
		0%,
		100% {
			transform: rotate(-1.2deg) translateY(0);
		}
		50% {
			transform: rotate(1.6deg) translateY(-2px);
		}
	}

	@keyframes flame-flicker {
		from {
			transform: scale(1, 1);
		}
		to {
			transform: scale(0.85, 1.12);
		}
	}

	@keyframes tag-sway {
		from {
			transform: rotate(-8deg);
		}
		to {
			transform: rotate(8deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rain,
		.flare,
		.smoke-column,
		.wreck,
		.flame,
		.dog-tag {
			animation: none;
		}
	}
</style>
