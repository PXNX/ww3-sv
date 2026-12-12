<!--
	The plotting desk in the corner of the war room: a framed campaign map and a clock on the
	wall, a banker's lamp, the field radio, coffee and dispatches on the desk, cables on the
	floor. Purely decorative: hidden from screen readers, and every ambient loop stops under
	reduced motion.
-->
<script lang="ts">
	import WarRoomClock from '#lib/components/WarRoomClock.svelte';
	import WarRoomCoffee from '#lib/components/WarRoomCoffee.svelte';
	import WarRoomRadio from '#lib/components/WarRoomRadio.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const floorSeams = [40, 100, 160, 220, 280];
</script>

<svg
	class="warroom-desk {className}"
	viewBox="0 0 300 140"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="300" height="140" rx="4" />
		</clipPath>
		<pattern id="{uid}-wall" width="40" height="20" patternUnits="userSpaceOnUse">
			<rect width="40" height="20" fill="var(--color-paper)" />
			<path
				d="M0 0 H40 M0 10 H40 M0 20 H40"
				stroke="var(--color-ink)"
				stroke-width="0.6"
				opacity="0.09"
			/>
			<path
				d="M0 0 V20 M20 0 V10 M20 10 V20"
				stroke="var(--color-ink)"
				stroke-width="0.6"
				opacity="0.09"
			/>
		</pattern>
		<radialGradient id="{uid}-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.5" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the wall, wainscot and floor -->
		<rect width="300" height="96" fill="url(#{uid}-wall)" />
		<rect y="86" width="300" height="10" fill="var(--color-sand)" />
		<path d="M0 86 H300" stroke="var(--color-ink)" stroke-width="2" />
		<rect y="96" width="300" height="44" fill="var(--color-sand)" />
		<path d="M0 96 H300" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 112 H300 M0 128 H300" stroke="var(--color-ink)" stroke-width="1" opacity="0.18" />
		{#each floorSeams as x (x)}
			<path d="M{x} 112 V128" stroke="var(--color-ink)" stroke-width="1" opacity="0.14" />
		{/each}

		<!-- the lamp glow over the desk -->
		<ellipse class="wr-desk-glow" cx="58" cy="96" rx="64" ry="32" fill="url(#{uid}-glow)" />

		<!-- the framed campaign map -->
		<g transform="translate(16 14) rotate(-1)">
			<rect x="2" y="3" width="104" height="54" fill="var(--color-ink)" opacity="0.16" />
			<rect
				width="104"
				height="54"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="4"
				y="4"
				width="96"
				height="46"
				fill="#dfe8cf"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path
				d="M10 40 Q 30 30 44 36 Q 60 42 72 32 Q 84 24 96 30"
				fill="none"
				stroke="var(--color-banner-slate)"
				stroke-width="1"
				opacity="0.5"
			/>
			<path
				d="M8 28 Q 26 20 42 26 Q 58 32 70 22"
				fill="none"
				stroke="var(--color-banner-slate)"
				stroke-width="0.8"
				opacity="0.35"
			/>
			<path
				d="M18 42 Q 40 34 62 26"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="1.4"
				stroke-dasharray="3 2"
			/>
			<path
				d="M62 26 L56 25 M62 26 L58 30"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="1.4"
			/>
			<circle
				cx="18"
				cy="42"
				r="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
			/>
			<circle
				cx="62"
				cy="26"
				r="2"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
			/>
			<path d="M84 12 L90 12 L90 18" fill="none" stroke="var(--color-ink)" stroke-width="1" />
			<g transform="translate(82 40) rotate(-12)">
				<rect
					x="-8"
					y="-4"
					width="16"
					height="8"
					fill="none"
					stroke="var(--color-tie-red)"
					stroke-width="0.8"
					opacity="0.7"
				/>
				<path
					d="M0 -2 L0.8 0 L2.6 0 L1.2 1.2 L1.7 3 L0 1.8 L-1.7 3 L-1.2 1.2 L-2.6 0 L-0.8 0 Z"
					fill="var(--color-tie-red)"
					opacity="0.7"
				/>
			</g>
		</g>

		<g transform="translate(264 30) scale(0.8)">
			<WarRoomClock rotate={8} />
		</g>

		<!-- the desk -->
		<g transform="translate(150 100)">
			<ellipse cx="0" cy="38" rx="142" ry="6" fill="var(--color-ink)" opacity="0.14" />
			<rect
				x="-136"
				y="0"
				width="272"
				height="10"
				rx="2"
				fill="#b07a3f"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M-124 10 V36 M124 10 V36"
				stroke="var(--color-ink)"
				stroke-width="6"
				stroke-linecap="round"
			/>
			<rect
				x="-112"
				y="16"
				width="224"
				height="5"
				fill="#7a4e2a"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- the banker's lamp -->
		<g transform="translate(54 100)">
			<ellipse cx="0" cy="0" rx="14" ry="3" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="-9"
				y="-3"
				width="18"
				height="4"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M0 -3 V-15" stroke="var(--color-ink)" stroke-width="2" />
			<path
				d="M-13 -15 H13 L16 -22 H-16 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="0"
				cy="-14.5"
				rx="10"
				ry="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>

		<!-- the field radio -->
		<g transform="translate(150 100) scale(0.78)">
			<WarRoomRadio />
		</g>

		<!-- coffee and a dispatch -->
		<g transform="translate(238 100) scale(0.92)">
			<WarRoomCoffee />
		</g>
		<g transform="translate(196 102) rotate(-7)">
			<rect
				x="-14"
				y="-6"
				width="28"
				height="12"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path d="M-9 -2 H9 M-9 2 H6" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.5" />
		</g>

		<!-- the magnifier and the pencil -->
		<g transform="translate(104 101)">
			<circle r="6" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				r="4.2"
				fill="var(--color-paper)"
				fill-opacity="0.5"
				stroke="var(--color-flag-blue)"
				stroke-width="0.8"
			/>
			<path
				d="M4.5 4.5 L10 10"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linecap="round"
			/>
		</g>
		<g transform="translate(76 106) rotate(-14)">
			<rect
				width="24"
				height="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path
				d="M24 0 L29 1.5 L24 3 Z"
				fill="var(--color-skin)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path d="M0 0 V3" stroke="var(--color-tie-red)" stroke-width="1.5" />
		</g>

		<!-- cables on the floor -->
		<path
			d="M190 134 C 216 142 248 138 278 130"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3.5"
		/>
		<path
			d="M190 134 C 216 142 248 138 278 130"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.8"
		/>
		<path
			d="M110 132 C 86 140 62 138 34 130"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3.5"
		/>
		<path
			d="M110 132 C 86 140 62 138 34 130"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.8"
		/>
	</g>
</svg>

<style>
	.wr-desk-glow {
		animation: wr-desk-glow 4.8s ease-in-out infinite;
	}

	@keyframes wr-desk-glow {
		0%,
		100% {
			opacity: 0.65;
		}
		50% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-desk-glow {
			animation: none;
		}
	}
</style>
