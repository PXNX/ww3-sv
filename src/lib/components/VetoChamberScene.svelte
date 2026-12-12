<!--
	The Security Council chamber, wide shot: the green panelled wall with the peace mural and its
	brass emblem, translator booths either side, pendant lights, the press row with popping
	cameras, the delegates in their rows and the horseshoe table with the five nameplates, its
	microphones and a raised veto card. Purely decorative: hidden from screen readers, no pointer
	events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import VetoBooth from '#lib/components/VetoBooth.svelte';
	import VetoChandelier from '#lib/components/VetoChandelier.svelte';
	import VetoDelegateRow from '#lib/components/VetoDelegateRow.svelte';
	import VetoMural from '#lib/components/VetoMural.svelte';
	import VetoPressCamera from '#lib/components/VetoPressCamera.svelte';
	import VetoRaisedHand from '#lib/components/VetoRaisedHand.svelte';
	import IconCn from '~icons/circle-flags/cn';
	import IconFr from '~icons/circle-flags/fr';
	import IconGb from '~icons/circle-flags/gb';
	import IconRu from '~icons/circle-flags/ru';
	import IconUs from '~icons/circle-flags/us';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const SEAMS = [40, 100, 160, 320, 380, 440];
	const PLATES = [
		{ x: 84, Icon: IconUs },
		{ x: 162, Icon: IconGb },
		{ x: 240, Icon: IconFr },
		{ x: 318, Icon: IconRu },
		{ x: 396, Icon: IconCn }
	];
	const MICS = [120, 200, 280, 360];
	const STARS = Array.from({ length: 8 }, (_, index) => ({
		x: Math.cos((index * Math.PI) / 4) * 5.4,
		y: Math.sin((index * Math.PI) / 4) * 5.4
	}));
</script>

<svg
	class="veto-chamber-scene {className}"
	viewBox="0 0 480 124"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="480" height="124" rx="1" />
		</clipPath>
		<linearGradient id="{uid}-wall" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#6d9a7c" />
			<stop offset="52%" stop-color="#588566" />
			<stop offset="100%" stop-color="#3f6a50" />
		</linearGradient>
		<pattern id="{uid}-wood" width="26" height="9" patternUnits="userSpaceOnUse">
			<rect width="26" height="9" fill="#a06a38" />
			<path d="M0 2.5 H26 M0 6.5 H26" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.18" />
			<path d="M11 0 V9" stroke="var(--color-ink)" stroke-width="0.6" opacity="0.14" />
		</pattern>
		<radialGradient id="{uid}-spot" cx="50%" cy="0%" r="75%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.28" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the chamber wall -->
		<rect width="480" height="96" fill="url(#{uid}-wall)" />
		<rect width="480" height="96" fill="url(#{uid}-spot)" />
		{#each SEAMS as x (x)}
			<path d="M{x} 9 V72" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.16" />
		{/each}
		<path d="M0 30 H480 M0 52 H480" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.1" />

		<!-- the brass cornice -->
		<rect y="0" width="480" height="9" fill="#b07a3f" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 4.5 H480" stroke="#d9b45a" stroke-width="1.4" opacity="0.8" />
		<path d="M0 8 H480" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5" />

		<!-- the wainscot -->
		<rect y="72" width="480" height="24" fill="url(#{uid}-wood)" />
		<path d="M0 72 H480" stroke="var(--color-ink)" stroke-width="2.4" />
		<rect y="72" width="480" height="3" fill="#d9b45a" opacity="0.55" />
		<path d="M0 84 H480" stroke="var(--color-ink)" stroke-width="0.9" opacity="0.2" />

		<!-- the wall mural -->
		<g transform="translate(240 44)">
			<VetoMural />
		</g>

		<!-- the brass emblem over the mural -->
		<g transform="translate(240 13)">
			<circle r="8.2" fill="#c9a24a" stroke="var(--color-ink)" stroke-width="1.8" />
			<circle r="6" fill="#1d3b2e" stroke="var(--color-ink)" stroke-width="0.8" />
			<circle r="4.2" fill="none" stroke="#d9b45a" stroke-width="0.8" />
			{#each STARS as star, index (index)}
				<circle cx={star.x} cy={star.y} r="0.6" fill="#d9b45a" />
			{/each}
			<path
				d="M0 -3 L0.9 -0.9 L3 0 L0.9 0.9 L0 3 L-0.9 0.9 L-3 0 L-0.9 -0.9 Z"
				fill="#f5c83a"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
		</g>

		<!-- the translator booths -->
		<g transform="translate(22 24)">
			<VetoBooth />
		</g>
		<g transform="translate(458 24) scale(-1 1)">
			<VetoBooth />
		</g>

		<!-- the pendant lights -->
		<g transform="translate(122 9)">
			<VetoChandelier />
		</g>
		<g transform="translate(358 9)">
			<VetoChandelier />
		</g>

		<!-- the delegates in their rows -->
		<g transform="translate(240 92)">
			<VetoDelegateRow />
		</g>

		<!-- the raised veto card -->
		<g transform="translate(350 106) scale(0.78)">
			<VetoRaisedHand />
		</g>

		<!-- the horseshoe table -->
		<g>
			<path
				d="M24 98 Q240 84 456 98 L456 124 L24 124 Z"
				fill="#9a6a3a"
				stroke="var(--color-ink)"
				stroke-width="2.6"
			/>
			<path
				d="M24 98 Q240 84 456 98"
				fill="none"
				stroke="#d9b45a"
				stroke-width="1.6"
				opacity="0.8"
			/>
			<path
				d="M24 104 Q240 90 456 104"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.2"
			/>
			<path d="M24 118 H456" stroke="var(--color-ink)" stroke-width="1" opacity="0.18" />
			<rect y="120" width="480" height="4" fill="#7a4a22" />

			<!-- the five nameplates -->
			{#each PLATES as plate (plate.x)}
				{@const Flag = plate.Icon}
				<g transform="translate({plate.x} 109)">
					<rect
						x="-15"
						y="-5"
						width="30"
						height="10"
						rx="1.4"
						fill="#b07a3f"
						stroke="var(--color-ink)"
						stroke-width="1.6"
					/>
					<rect x="-13" y="-3.6" width="26" height="1.2" fill="#e8c48a" opacity="0.7" />
					<svg x="-5" y="-5" width="10" height="10" viewBox="0 0 19.2 19.2" style="font-size:16px">
						<Flag />
					</svg>
				</g>
			{/each}

			<!-- the microphones -->
			{#each MICS as x (x)}
				<g transform="translate({x} 97)">
					<path
						d="M0 0 C0 -5 4 -6 8 -6.5 C11 -7 12 -9 14 -9"
						fill="none"
						stroke="var(--color-ink)"
						stroke-width="1.8"
						stroke-linecap="round"
					/>
					<rect
						x="12.4"
						y="-11"
						width="5"
						height="3.6"
						rx="1.8"
						fill="#3b3f45"
						stroke="var(--color-ink)"
						stroke-width="0.9"
					/>
					<ellipse cx="0" cy="0.4" rx="3" ry="1" fill="var(--color-ink)" opacity="0.3" />
				</g>
			{/each}

			<!-- a little stack of drafts on the table -->
			<g transform="translate(210 100) rotate(-3)">
				<rect
					x="-9"
					y="-3"
					width="18"
					height="6"
					rx="0.8"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<path d="M-6 -1 H6 M-6 1 H3" stroke="var(--color-ink)" stroke-width="0.6" opacity="0.5" />
				<rect
					x="-8"
					y="-5"
					width="18"
					height="6"
					rx="0.8"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
					transform="rotate(4)"
				/>
			</g>

			<!-- the chair's gavel resting on the desk -->
			<g transform="translate(288 100) rotate(-14)">
				<rect
					x="-1.2"
					y="-1.4"
					width="16"
					height="2.8"
					rx="1.4"
					fill="#d9a45a"
					stroke="var(--color-ink)"
					stroke-width="1.1"
				/>
				<rect
					x="-6.5"
					y="-5"
					width="8"
					height="10"
					rx="2"
					fill="#c98f4a"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<rect x="-4.8" y="-3.2" width="2.4" height="6.4" rx="1" fill="#e8c48a" />
			</g>
		</g>

		<!-- the press row -->
		<g transform="translate(30 124) scale(0.92)">
			<VetoPressCamera />
		</g>
		<g transform="translate(450 124) scale(-0.92 0.92)" style:--flash-delay="2.6s">
			<VetoPressCamera />
		</g>
	</g>
</svg>
