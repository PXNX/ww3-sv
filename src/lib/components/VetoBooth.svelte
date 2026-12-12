<!--
	A translator's booth on the chamber wall: a wooden box with a glass window, an interpreter
	on a headset behind it, a desk lamp and a microphone, and a little live light on top. Drawn as
	an SVG group with its top-left corner at the origin; purely decorative. A parent can mirror it
	with scale(-1 1). The live light blinks unless reduced motion is asked for.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="veto-booth {className}" aria-hidden="true">
	<!-- the booth's wooden body -->
	<rect
		x="0"
		y="0"
		width="62"
		height="40"
		rx="3"
		fill="#b07a3f"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	/>
	<rect
		x="3"
		y="3"
		width="56"
		height="34"
		rx="2"
		fill="#9a6a3a"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>

	<!-- the glass window -->
	<rect
		x="6"
		y="6"
		width="50"
		height="20"
		rx="1.5"
		fill="var(--color-flag-blue)"
		opacity="0.22"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path d="M9 8 L20 8 L9 17 Z" fill="var(--color-paper)" opacity="0.5" />

	<!-- the interpreter at the desk -->
	<g transform="translate(31 17)">
		<path
			d="M-12 9 C-12 2 -7 -1 0 -1 C7 -1 12 2 12 9 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle
			cx="0"
			cy="-5"
			r="4.4"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M-4.4 -5.4 C-4.4 -10 4.4 -10 4.4 -5.4 C2.6 -7.4 -2.6 -7.4 -4.4 -5.4 Z"
			fill="#3b2a20"
			stroke="var(--color-ink)"
			stroke-width="1.1"
		/>
		<!-- the headset: band, ear cups and the boom mic -->
		<path
			d="M-5.4 -6.4 C-5.4 -12 5.4 -12 5.4 -6.4"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<rect
			x="-7.2"
			y="-6.6"
			width="2.6"
			height="4.4"
			rx="1.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="4.6"
			y="-6.6"
			width="2.6"
			height="4.4"
			rx="1.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M6.4 -4.4 C8 -2 6 0.4 3.2 0.2"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linecap="round"
		/>
		<circle cx="2.8" cy="0.2" r="1.2" fill="var(--color-ink)" />
		<circle cx="-1.5" cy="-5" r="0.6" fill="var(--color-ink)" />
		<circle cx="1.5" cy="-5" r="0.6" fill="var(--color-ink)" />
	</g>

	<!-- the desk strip inside the booth -->
	<rect
		x="6"
		y="24"
		width="50"
		height="3"
		fill="#8a5a2b"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	<!-- a little lamp and the microphone on the desk -->
	<path d="M13 24 V19" stroke="var(--color-ink)" stroke-width="1.4" />
	<path
		d="M10 19 H16 L14.6 16 H11.4 Z"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.1"
	/>
	<path
		d="M46 24 C46 21 49 20 51 18"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.3"
		stroke-linecap="round"
	/>
	<rect
		x="49.6"
		y="16.6"
		width="3.6"
		height="2.4"
		rx="1.2"
		fill="#3b3f45"
		stroke="var(--color-ink)"
		stroke-width="0.9"
	/>

	<!-- the panel under the window: a headphone glyph and the live light -->
	<g transform="translate(12 33)" stroke="var(--color-paper)" fill="none" stroke-width="1.4">
		<path d="M-4 1 C-4 -5 4 -5 4 1" stroke-linecap="round" />
		<rect x="-5" y="0" width="2.2" height="3.4" rx="1" fill="var(--color-paper)" />
		<rect x="2.8" y="0" width="2.2" height="3.4" rx="1" fill="var(--color-paper)" />
	</g>
	<circle
		class="live-light"
		cx="51"
		cy="32.6"
		r="2.2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<circle cx="44" cy="32.6" r="0.9" fill="var(--color-paper)" opacity="0.8" />
	<circle cx="39.6" cy="32.6" r="0.9" fill="var(--color-paper)" opacity="0.8" />

	<!-- a little aerial on the roof -->
	<path d="M50 0 V-4" stroke="var(--color-ink)" stroke-width="1.6" />
	<circle
		cx="50"
		cy="-5.2"
		r="1.6"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
</g>

<style>
	.live-light {
		animation: live-blink 1.8s steps(1, end) infinite;
	}

	@keyframes live-blink {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.25;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.live-light {
			animation: none;
		}
	}
</style>
