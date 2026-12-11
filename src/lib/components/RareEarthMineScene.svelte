<!--
	The rare-earth works in one panorama: an open-pit mine with its headframe and haul truck on
	the left, a conveyor climbing to the processing plant with its magnetic separator in the
	middle, and a container quay with a gantry crane on the right. The assay counter sits in the
	foreground. Purely decorative: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	import RareEarthAssayLab from '#lib/components/RareEarthAssayLab.svelte';
	import RareEarthHaulTruck from '#lib/components/RareEarthHaulTruck.svelte';
	import RareEarthMagnet from '#lib/components/RareEarthMagnet.svelte';
	import RareEarthPortCrane from '#lib/components/RareEarthPortCrane.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="rareearth-scene {className}"
	viewBox="0 0 420 180"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="176" rx="8" />
		</clipPath>
		<pattern id="{uid}-strata" width="26" height="12" patternUnits="userSpaceOnUse">
			<path d="M0 6 H26" stroke="var(--color-ink)" stroke-width="1" opacity="0.1" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the paper sky -->
		<rect width="420" height="180" fill="var(--color-paper)" />
		<g transform="translate(46 30)" aria-hidden="true">
			<circle
				r="12"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M0 -19 V-15 M0 15 V19 M-19 0 H-15 M15 0 H19 M-13 -13 L-10 -10 M13 13 L10 10 M13 -13 L10 -10 M-13 13 L-10 10"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linecap="round"
			/>
		</g>

		<!-- the horizon and the far hills -->
		<path
			d="M0 112 Q60 92 130 108 T280 104 Q350 92 420 110 V132 H0 Z"
			fill="var(--color-sand)"
			opacity="0.55"
		/>
		<path
			d="M0 112 Q60 92 130 108 T280 104 Q350 92 420 110"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.25"
		/>

		<!-- the ground the works stand on -->
		<rect y="132" width="420" height="48" fill="var(--color-sand)" />
		<rect y="132" width="420" height="48" fill="url(#{uid}-strata)" />
		<path d="M0 132 H420" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the open pit: terraces stepping down into the ground -->
		<g stroke="var(--color-ink)" stroke-width="1.6" stroke-linejoin="round">
			<path d="M4 132 H132 L118 142 H18 Z" fill="#d9cd9f" />
			<path d="M18 142 H118 L104 152 H32 Z" fill="#c8bb8c" />
			<path d="M32 152 H104 L90 162 H46 Z" fill="#b5a87a" />
			<path d="M46 162 H90 L78 172 H58 Z" fill="#a0936a" />
		</g>
		<path d="M58 172 H78 L74 177 H62 Z" fill="var(--color-flag-blue)" opacity="0.55" />
		<!-- the haul road switchbacking up the terraces -->
		<path
			d="M64 172 L86 161 L72 152 L98 141 L88 134 L112 132"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="5"
			stroke-linejoin="round"
			opacity="0.85"
		/>
		<path
			d="M64 172 L86 161 L72 152 L98 141 L88 134 L112 132"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			stroke-dasharray="2 3"
			opacity="0.5"
		/>
		<!-- ore glinting in the pit walls -->
		<polygon
			points="36,147 40,151 36,155 32,151"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<polygon
			points="86,156 90,160 86,164 82,160"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<polygon
			points="60,166 63,169 60,172 57,169"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>

		<!-- the headframe over the pit -->
		<g transform="translate(20 132)">
			<path
				d="M-11 0 L-4 -34 M11 0 L4 -34"
				stroke="var(--color-ink)"
				stroke-width="3.5"
				stroke-linecap="round"
			/>
			<path d="M-8 -12 H8 M-6 -24 H6" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cx="0"
				cy="-39"
				r="6.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M0 -45 V-33 M-6 -39 H6" stroke="var(--color-ink)" stroke-width="1.5" />
			<rect
				x="-15"
				y="-10"
				width="15"
				height="10"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect x="-13" y="-8" width="4" height="4" fill="var(--color-paper)" />
		</g>

		<!-- the haul truck at the mine entrance -->
		<g transform="translate(64 132) scale(0.55)">
			<RareEarthHaulTruck />
		</g>

		<!-- the conveyor climbing to the plant, ore dots running up it -->
		<g>
			<path
				d="M126 133 L162 111"
				stroke="var(--color-ink)"
				stroke-width="5"
				stroke-linecap="round"
			/>
			<path
				d="M126 133 L162 111"
				stroke="var(--color-mustard)"
				stroke-width="2.5"
				stroke-linecap="round"
			/>
			<path
				class="scene-belt"
				d="M126 133 L162 111"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-dasharray="1.5 7"
			/>
			<path d="M136 127 V132 M148 120 V132" stroke="var(--color-ink)" stroke-width="2" />
		</g>

		<!-- the processing plant -->
		<g>
			<!-- the chimney and its smoke -->
			<g transform="translate(170 94)">
				<rect
					x="-6"
					y="-38"
					width="11"
					height="38"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect
					x="-8"
					y="-42"
					width="15"
					height="5"
					rx="1.5"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M-6 -30 H5 M-6 -22 H5" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
				<g class="scene-smoke"
					><circle
						cy="-46"
						r="4"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1.2"
					/></g
				>
				<g class="scene-smoke" style:animation-delay="-1.3s">
					<circle
						cx="4"
						cy="-47"
						r="3"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1.2"
					/>
				</g>
				<g class="scene-smoke" style:animation-delay="-2.6s">
					<circle
						cx="-3"
						cy="-48"
						r="2.4"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1.2"
					/>
				</g>
			</g>

			<!-- the shed with its sawtooth roof -->
			<rect
				x="158"
				y="94"
				width="74"
				height="38"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M158 94 V82 L174 94 Z M174 94 V82 L190 94 Z M190 94 V82 L206 94 Z M206 94 V82 L222 94 Z M222 94 V82 L232 90 V94 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<rect
				x="164"
				y="102"
				width="11"
				height="9"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="181"
				y="102"
				width="11"
				height="9"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="198"
				y="102"
				width="11"
				height="9"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="216"
				y="112"
				width="10"
				height="20"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M228 94 V132" stroke="var(--color-ink)" stroke-width="2" opacity="0.4" />
		</g>

		<!-- the magnetic separator -->
		<g transform="translate(252 132) scale(0.6)">
			<RareEarthMagnet element="dysprosium" />
		</g>

		<!-- the quay: water, quay wall and waves -->
		<g>
			<rect x="268" y="146" width="152" height="34" fill="var(--color-flag-blue)" opacity="0.4" />
			<path d="M268 132 V180" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M268 146 H420" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />
			<path
				d="M270 136 H278 M270 141 H278 M270 146 H278"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.45"
			/>
			<g
				class="scene-waves"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				fill="none"
				opacity="0.35"
			>
				<path d="M280 156 q5 -3 10 0 t10 0 t10 0" />
				<path d="M310 166 q5 -3 10 0 t10 0 t10 0" />
				<path d="M286 174 q5 -3 10 0 t10 0" />
				<path d="M334 152 q5 -3 10 0 t10 0" />
			</g>
		</g>

		<!-- the container stacks -->
		<g stroke="var(--color-ink)" stroke-width="2">
			<rect x="276" y="121" width="26" height="11" fill="var(--color-tie-red)" />
			<rect x="302" y="121" width="26" height="11" fill="var(--color-mustard)" />
			<rect x="276" y="110" width="26" height="11" fill="var(--color-flag-blue)" />
			<rect x="302" y="110" width="26" height="11" fill="var(--color-khaki)" />
		</g>
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.35">
			<path d="M282 110 V121 M288 110 V121 M294 110 V121 M300 110 V121" />
			<path d="M308 110 V121 M314 110 V121 M320 110 V121 M326 110 V121" />
			<path d="M282 121 V132 M288 121 V132 M294 121 V132 M300 121 V132" />
			<path d="M308 121 V132 M314 121 V132 M320 121 V132 M326 121 V132" />
		</g>

		<!-- the gantry crane -->
		<g transform="translate(366 132) scale(0.85)">
			<RareEarthPortCrane />
		</g>

		<!-- the barge with a container -->
		<g>
			<path
				d="M330 160 H418 L408 172 H340 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<rect
				x="348"
				y="150"
				width="24"
				height="10"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M354 150 V160 M360 150 V160 M366 150 V160"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.4"
			/>
			<path d="M334 165 H414" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.4" />
		</g>

		<!-- the assay counter in the foreground -->
		<g transform="translate(180 180) scale(0.8)">
			<RareEarthAssayLab />
		</g>

		<!-- the sticker frame -->
		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="177"
			rx="9"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.scene-belt {
		animation: scene-belt 1.2s linear infinite;
	}

	.scene-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-smoke 3.6s ease-out infinite;
	}

	.scene-waves {
		animation: scene-waves 5s ease-in-out infinite;
	}

	@keyframes scene-belt {
		to {
			stroke-dashoffset: -8.5;
		}
	}

	@keyframes scene-smoke {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.85;
		}
		100% {
			transform: translateY(-16px) scale(1.25);
			opacity: 0;
		}
	}

	@keyframes scene-waves {
		50% {
			transform: translateX(3px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-belt,
		.scene-smoke,
		.scene-waves {
			animation: none;
		}
	}
</style>
