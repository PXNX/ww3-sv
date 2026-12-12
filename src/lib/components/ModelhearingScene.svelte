<!--
	The hearing room: a panelled wall with a clock and a stern portrait, the pendant lamp over
	a raised committee bench with its seal, gavel and microphones, two flags, the public gallery
	on the left, the press cameras on the right and the witness table with the model exhibits
	in front. Purely decorative: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	import ModelhearingExhibits from '#lib/components/ModelhearingExhibits.svelte';
	import ModelhearingGallery from '#lib/components/ModelhearingGallery.svelte';
	import ModelhearingGavel from '#lib/components/ModelhearingGavel.svelte';
	import ModelhearingPressCamera from '#lib/components/ModelhearingPressCamera.svelte';
	import ModelhearingWallClock from '#lib/components/ModelhearingWallClock.svelte';
	import ModelhearingWitnessMic from '#lib/components/ModelhearingWitnessMic.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const panelSeams = [40, 80, 120, 160, 200, 240, 280, 320, 360, 400, 440];
	const floorSeams = [30, 90, 150, 210, 270, 330, 390, 450];
	const sealStars = Array.from({ length: 8 }, (_, index) => ({
		x: Math.cos((index * Math.PI) / 4) * 10.8,
		y: Math.sin((index * Math.PI) / 4) * 10.8
	}));
	const cantonStars = [
		[4, 8],
		[9, 8],
		[6.5, 11]
	];

	// A five-pointed star as a path, for the flag and the committee seal
	function star(cx: number, cy: number, outer: number, inner: number): string {
		const points = Array.from({ length: 10 }, (_, index) => {
			const radius = index % 2 === 0 ? outer : inner;
			const angle = (Math.PI / 5) * index - Math.PI / 2;
			return `${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius).toFixed(1)}`;
		});
		return `M${points.join(' L')} Z`;
	}
</script>

<svg
	class="hearing-scene {className}"
	viewBox="0 0 480 140"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="480" height="140" />
		</clipPath>
		<pattern id="{uid}-wall" width="28" height="32" patternUnits="userSpaceOnUse">
			<rect width="28" height="32" fill="var(--color-paper)" />
			<rect width="9" height="32" fill="var(--color-sand)" opacity="0.6" />
			<path d="M18 12 l3 3 -3 3 -3 -3 Z" fill="var(--color-mustard)" opacity="0.35" />
		</pattern>
		<pattern id="{uid}-wood" width="24" height="8" patternUnits="userSpaceOnUse">
			<rect width="24" height="8" fill="#b07a3f" />
			<path d="M0 2 H24 M0 6 H24" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.16" />
			<path d="M9 0 V8" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.12" />
		</pattern>
		<radialGradient id="{uid}-lamplight" cx="50%" cy="0%" r="80%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.55" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the panelled wall -->
		<rect width="480" height="82" fill="url(#{uid}-wall)" />

		<!-- the chair rail -->
		<rect y="82" width="480" height="7" fill="var(--color-mustard)" />
		<path d="M0 82 H480 M0 89 H480" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the wainscot -->
		<rect y="89" width="480" height="17" fill="url(#{uid}-wood)" />
		{#each panelSeams as x (x)}
			<path d="M{x} 89 V106" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.5" />
		{/each}

		<!-- the floor -->
		<rect y="106" width="480" height="34" fill="var(--color-sand)" />
		<path d="M0 106 H480" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M0 118 H480 M0 130 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
		{#each floorSeams as x (x)}
			<path d="M{x} 118 V130" stroke="var(--color-ink)" stroke-width="1" opacity="0.2" />
		{/each}

		<!-- the rug under the witness table -->
		<rect
			x="156"
			y="129"
			width="168"
			height="10"
			rx="5"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="163"
			y="132"
			width="154"
			height="4"
			rx="2"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.8"
		/>

		<!-- the wall clock -->
		<g transform="translate(64 36)">
			<ModelhearingWallClock />
		</g>

		<!-- a stern portrait in a frame -->
		<g transform="translate(412 24) rotate(1.5)">
			<rect x="3" y="4" width="46" height="54" rx="2" fill="var(--color-ink)" opacity="0.18" />
			<rect
				width="46"
				height="54"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect x="5" y="5" width="36" height="44" fill="var(--color-flag-blue)" opacity="0.15" />
			<circle
				cx="23"
				cy="22"
				r="8"
				fill="var(--color-skin)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M11 46 C11 34 16 31 23 31 C30 31 35 34 35 46 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M18 45 L23 40 L28 45 L23 48 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M15 14 C17 8 29 8 31 14" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<circle cx="20" cy="21" r="2.4" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
			<circle cx="27" cy="21" r="2.4" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
			<path d="M22.4 21 H24.6" stroke="var(--color-ink)" stroke-width="1.2" />
		</g>

		<!-- the pendant lamp, its light falling over the bench -->
		<g transform="translate(240 0)">
			<path d="M0 0 V11" stroke="var(--color-ink)" stroke-width="2.5" />
			<ellipse
				cx="0"
				cy="48"
				rx="60"
				ry="36"
				fill="url(#{uid}-lamplight)"
				class="lamp-glow"
				opacity="0.6"
			/>
			<path
				d="M-12 11 H12 L18 22 H-18 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="0"
				cy="23"
				rx="7"
				ry="2.2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- the flags flanking the bench -->
		<g transform="translate(142 30)">
			<path d="M0 0 V76" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle
				cx="0"
				cy="-2"
				r="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<rect
				x="0"
				y="4"
				width="34"
				height="24"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#each [7, 13, 19] as y (y)}
				<path d="M0 {y} H34" stroke="var(--color-tie-red)" stroke-width="3" />
			{/each}
			<rect
				x="0"
				y="4"
				width="15"
				height="13"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			{#each cantonStars as [cx, cy], index (index)}
				<circle {cx} {cy} r="1" fill="var(--color-paper)" />
			{/each}
		</g>
		<g transform="translate(338 30)">
			<path d="M0 0 V76" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle
				cx="0"
				cy="-2"
				r="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<rect
				x="0"
				y="4"
				width="34"
				height="24"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d={star(17, 16, 8, 3.4)}
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the public gallery -->
		<g transform="translate(8 106)">
			<ModelhearingGallery />
		</g>

		<!-- the press row -->
		<g transform="translate(398 138)">
			<ModelhearingPressCamera />
		</g>
		<g transform="translate(446 132) scale(0.8)" style:--flash-delay="2.2s">
			<ModelhearingPressCamera />
		</g>

		<!-- the committee bench -->
		<g transform="translate(240 54)">
			<rect
				x="-94"
				y="0"
				width="188"
				height="9"
				rx="2"
				fill="#b07a3f"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M-86 4.5 H86" stroke="#d9b45a" stroke-width="1.4" opacity="0.8" />
			<rect
				x="-88"
				y="9"
				width="176"
				height="37"
				fill="#9a6a3a"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="-76"
				y="15"
				width="46"
				height="25"
				rx="2"
				fill="#8a5a2b"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<rect
				x="30"
				y="15"
				width="46"
				height="25"
				rx="2"
				fill="#8a5a2b"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<rect
				x="-98"
				y="46"
				width="196"
				height="8"
				rx="2"
				fill="#6a4a2a"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>

			<!-- the committee seal -->
			<g transform="translate(0 30)">
				<circle r="13" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="2.5" />
				<circle r="9.5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.6" />
				{#each sealStars as dot (dot.x)}
					<circle cx={dot.x} cy={dot.y} r="1.1" fill="var(--color-ink)" />
				{/each}
				<path
					d={star(0, 0, 5.5, 2.3)}
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1"
					stroke-linejoin="round"
				/>
			</g>

			<!-- the gavel and the microphones on the counter -->
			<g transform="translate(58 -1) scale(0.8)">
				<ModelhearingGavel />
			</g>
			<g transform="translate(-58 0) scale(0.9)">
				<ModelhearingWitnessMic />
			</g>
		</g>

		<!-- the witness table -->
		<g transform="translate(240 112)">
			<rect
				x="-47"
				y="19"
				width="8"
				height="9"
				fill="#8a5a2b"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="39"
				y="19"
				width="8"
				height="9"
				fill="#8a5a2b"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="-53"
				y="7"
				width="106"
				height="13"
				rx="1.5"
				fill="#9a6a3a"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="-16"
				y="10"
				width="32"
				height="4"
				rx="1"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<rect
				x="-59"
				y="0"
				width="118"
				height="8"
				rx="2"
				fill="#b07a3f"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M-51 4 H51" stroke="#d9b45a" stroke-width="1.3" opacity="0.8" />

			<!-- the exhibits and the microphone -->
			<g transform="translate(-34 0)">
				<ModelhearingExhibits />
			</g>
			<g transform="translate(30 0) scale(0.9)">
				<ModelhearingWitnessMic />
			</g>
		</g>
	</g>
</svg>

<style>
	.lamp-glow {
		animation: lamp-breathe 5s ease-in-out infinite;
	}

	@keyframes lamp-breathe {
		0%,
		100% {
			opacity: 0.45;
		}
		50% {
			opacity: 0.7;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp-glow {
			animation: none;
		}
	}
</style>
