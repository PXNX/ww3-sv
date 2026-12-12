<!--
	The seaside headquarters of Magyar's Birds: a wooden pier over a choppy blue sea, a striped
	lighthouse on its rock, a snack stand, crates of fish and a sagging net - and in the middle a
	pelican pinning its master plan to a whiteboard. Purely decorative scenery: hidden from screen
	readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import FuryGull from './FuryGull.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const posts = [30, 92, 154, 216, 278, 340, 402];
	const planks = Array.from({ length: 16 }, (_, index) => 40 + index * 26);
	const awningStripes = [-2, 15, 32, 49, 66, 83];
	const scallops = [7, 22, 37, 52, 67, 82];
	const waves = [
		'M18 116 q9 -6 18 0 t18 0',
		'M76 124 q7 -5 14 0 t14 0',
		'M140 114 q8 -5 16 0 t16 0',
		'M214 122 q9 -6 18 0 t18 0',
		'M292 114 q8 -5 16 0 t16 0',
		'M354 124 q7 -5 14 0 t14 0',
		'M402 116 q8 -5 16 0 t16 0',
		'M40 140 q9 -6 18 0 t18 0',
		'M112 148 q7 -5 14 0 t14 0',
		'M240 142 q9 -6 18 0 t18 0',
		'M330 150 q7 -5 14 0 t14 0',
		'M390 140 q8 -5 16 0 t16 0'
	];
</script>

<svg
	class="fury-harbor {className}"
	viewBox="0 0 440 200"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-scene">
			<rect x="1.5" y="1.5" width="437" height="197" rx="10" />
		</clipPath>
		<clipPath id="{uid}-tower">
			<path d="M34 162 L41 86 H57 L64 162 Z" />
		</clipPath>
		<clipPath id="{uid}-awning">
			<path d="M-4 112 H94 L88 132 H2 Z" />
		</clipPath>
		<pattern id="{uid}-mesh" width="9" height="9" patternUnits="userSpaceOnUse">
			<path d="M0 0 L9 9 M9 0 L0 9" stroke="var(--color-ink)" stroke-width="1" opacity="0.55" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-scene)">
		<!-- the warm sky over the water -->
		<rect width="440" height="200" fill="var(--color-sand)" />
		<rect
			width="440"
			height="104"
			fill="color-mix(in srgb, var(--color-sand) 58%, var(--color-paper))"
		/>
		<rect y="102" width="440" height="98" fill="var(--color-flag-blue)" />
		<rect
			y="102"
			width="440"
			height="7"
			fill="color-mix(in srgb, var(--color-flag-blue) 55%, var(--color-paper))"
		/>
		<path d="M0 102 H440" stroke="var(--color-ink)" stroke-width="3" />

		<!-- the sun and a few paper clouds -->
		<g class="harbor-sun">
			<circle
				cx="392"
				cy="34"
				r="17"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M385 28 Q392 22 399 28"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				stroke-linecap="round"
				opacity="0.7"
			/>
		</g>
		<g class="harbor-cloud" transform="translate(18 26)">
			<path
				d="M0 0 C-2 -8 6 -12 12 -9 C14 -16 24 -16 27 -8 C35 -10 40 -3 36 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>
		<g class="harbor-cloud harbor-cloud-slow" transform="translate(196 16) scale(0.8)">
			<path
				d="M0 0 C-2 -8 6 -12 12 -9 C14 -16 24 -16 27 -8 C35 -10 40 -3 36 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>
		<g class="harbor-cloud" transform="translate(298 32) scale(0.66)">
			<path
				d="M0 0 C-2 -8 6 -12 12 -9 C14 -16 24 -16 27 -8 C35 -10 40 -3 36 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>

		<!-- gulls going about their business -->
		<g
			class="harbor-gull"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linecap="round"
		>
			<path d="M0 0 q5 -5 10 0 q5 -5 10 0" transform="translate(118 44)" />
			<path d="M0 0 q5 -5 10 0 q5 -5 10 0" transform="translate(158 30) scale(0.8)" />
			<path
				d="M0 0 q5 -5 10 0 q5 -5 10 0"
				transform="translate(252 52) scale(0.9)"
				style="animation-delay: -1.2s"
			/>
		</g>

		<!-- the sea, its waves and a bobbing buoy -->
		<g
			class="harbor-waves"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2.5"
			stroke-linecap="round"
			opacity="0.85"
		>
			{#each waves as wave, index (index)}
				<path d={wave} style="animation-delay: {-index * 0.7}s" />
			{/each}
		</g>
		<g class="harbor-buoy" transform="translate(170 124)">
			<ellipse
				rx="8"
				ry="5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M0 -5 V-12" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle
				cx="0"
				cy="-13"
				r="2.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M-10 3 q10 6 20 0"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				stroke-linecap="round"
			/>
		</g>

		<!-- the lighthouse on its rock, beam sweeping faintly -->
		<g class="harbor-lighthouse">
			<path
				class="harbor-beam"
				d="M51 76 L0 52 L0 102 Z"
				fill="var(--color-explosion-yellow)"
				opacity="0.16"
			/>
			<path
				class="harbor-beam harbor-beam-right"
				d="M51 76 L104 52 L104 102 Z"
				fill="var(--color-explosion-yellow)"
				opacity="0.12"
			/>
			<path
				d="M8 168 Q6 152 24 146 Q32 138 48 140 Q64 138 72 148 Q88 154 86 168 Q68 176 47 176 Q26 176 8 168 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M22 158 q7 -7 16 -7"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				opacity="0.45"
				stroke-linecap="round"
			/>
			<path
				d="M34 162 L41 86 H57 L64 162 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<g clip-path="url(#{uid}-tower)">
				<rect x="30" y="100" width="40" height="11" fill="var(--color-tie-red)" />
				<rect x="30" y="124" width="40" height="11" fill="var(--color-tie-red)" />
				<rect x="30" y="148" width="40" height="11" fill="var(--color-tie-red)" />
			</g>
			<path
				d="M34 162 L41 86 H57 L64 162 Z"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M43 162 Q43 152 50 152 Q57 152 57 162 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="50"
				cy="118"
				r="3.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="36"
				y="80"
				width="30"
				height="7"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M39 80 V75 M45 80 V75 M51 80 V75 M57 80 V75 M63 80 V75"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="42"
				y="64"
				width="18"
				height="16"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M48 64 V80 M54 64 V80" stroke="var(--color-ink)" stroke-width="1.5" />
			<path
				d="M38 64 H64 L51 46 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<circle
				cx="51"
				cy="43"
				r="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g transform="translate(38 27) scale(0.4)"><FuryGull /></g>
		</g>

		<!-- the pier across the water -->
		<g class="harbor-pier">
			<rect
				x="14"
				y="184"
				width="424"
				height="8"
				fill="color-mix(in srgb, var(--color-mustard) 62%, var(--color-ink))"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="14"
				y="170"
				width="424"
				height="16"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			{#each planks as x (x)}
				<path d="M{x} 172 V184" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.45" />
			{/each}
			{#each posts as x (x)}
				<rect
					x={x - 5}
					y="188"
					width="10"
					height="12"
					fill="color-mix(in srgb, var(--color-mustard) 62%, var(--color-ink))"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
			{/each}
			<g transform="translate(268 177)">
				<ellipse rx="9" ry="4" fill="none" stroke="var(--color-ink)" stroke-width="4" />
				<ellipse rx="9" ry="4" fill="none" stroke="var(--color-mustard)" stroke-width="2" />
				<ellipse rx="5" ry="2" fill="none" stroke="var(--color-ink)" stroke-width="2" />
				<path d="M-9 0 Q-14 5 -5 6" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			</g>
			<g transform="translate(388 177)">
				<path
					d="M0 -6 L1.8 -1.8 L6 -1.4 L2.8 1.4 L3.8 5.6 L0 3.2 L-3.8 5.6 L-2.8 1.4 L-6 -1.4 L-1.8 -1.8 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			</g>
		</g>

		<!-- the fishing net hung between two posts -->
		<g class="harbor-net">
			<rect
				x="97"
				y="128"
				width="6"
				height="42"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="157"
				y="128"
				width="6"
				height="42"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="100"
				cy="126"
				r="3.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="160"
				cy="126"
				r="3.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M100 134 Q130 156 160 134 L160 146 Q130 168 100 146 Z"
				fill="url(#{uid}-mesh)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			{#each [108, 122, 140, 152] as x, index (x)}
				<circle
					cx={x}
					cy={140 + index * 2.4}
					r="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			{/each}
			<g transform="translate(124 152) rotate(-12)">
				<ellipse
					rx="8"
					ry="3.5"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M-8 0 L-14 -4 L-14 4 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<circle cx="4" cy="-1" r="1" fill="var(--color-ink)" />
			</g>
		</g>

		<!-- the pelican and its plan -->
		<g class="harbor-plan" transform="translate(175 92)">
			<path
				d="M20 62 L12 78 M66 62 L74 78"
				stroke="var(--color-ink)"
				stroke-width="7"
				stroke-linecap="round"
			/>
			<path
				d="M20 62 L12 78 M66 62 L74 78"
				stroke="var(--color-mustard)"
				stroke-width="4"
				stroke-linecap="round"
			/>
			<path d="M16 70 H70" stroke="var(--color-ink)" stroke-width="4" />
			<path d="M16 70 H70" stroke="var(--color-mustard)" stroke-width="2" />

			<rect
				x="4"
				y="2"
				width="72"
				height="60"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="-3"
				y="-2"
				width="16"
				height="7"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				transform="rotate(-8 5 1.5)"
			/>
			<rect
				x="67"
				y="-1"
				width="14"
				height="7"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				transform="rotate(6 74 2.5)"
			/>

			<!-- the doodled plan: a dome, its flight path, a fish and a big X -->
			<path
				d="M11 46 Q11 40 15 37 Q13 28 20 22 Q27 28 25 37 Q29 40 29 46 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path d="M9 46 H31" stroke="var(--color-ink)" stroke-width="1.8" />
			<path
				class="harbor-plan-line"
				d="M12 52 Q32 10 55 20"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2"
				stroke-dasharray="4 3"
				stroke-linecap="round"
			/>
			<path
				d="M51 14 L56 20 L49 22"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
			<g transform="translate(40 55)">
				<ellipse
					rx="6"
					ry="2.5"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M-6 0 L-11 -3.5 L-11 3.5 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			</g>
			<path
				d="M64 50 L72 58 M72 50 L64 58"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linecap="round"
			/>

			<!-- the pelican, marker in wing -->
			<g class="harbor-pelican">
				<path
					d="M96 58 L94 76 M106 58 L108 76"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<path
					d="M89 77 H99 M103 77 H113"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<path
					d="M116 44 L126 40 L122 50 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<ellipse
					cx="101"
					cy="48"
					rx="17"
					ry="12"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<path
					d="M89 44 Q99 35 112 45 Q102 54 90 50 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<path
					d="M92 43 Q84 36 86 27"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="9"
					stroke-linecap="round"
				/>
				<path
					d="M92 43 Q84 36 86 27"
					fill="none"
					stroke="var(--color-paper)"
					stroke-width="5"
					stroke-linecap="round"
				/>
				<g class="harbor-pelican-head">
					<circle
						cx="86"
						cy="25"
						r="8.5"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="3"
					/>
					<path
						d="M79 24 L59 30 Q73 42 82 32 Z"
						fill="var(--color-mustard)"
						stroke="var(--color-ink)"
						stroke-width="2.5"
						stroke-linejoin="round"
					/>
					<path
						d="M79 26 Q70 31 62 30"
						fill="none"
						stroke="var(--color-ink)"
						stroke-width="1.5"
						opacity="0.7"
					/>
					<circle cx="84" cy="22" r="1.8" fill="var(--color-ink)" />
					<path
						d="M77 18 H95 L93 11 H79 Z"
						fill="var(--color-banner-slate)"
						stroke="var(--color-ink)"
						stroke-width="2"
						stroke-linejoin="round"
					/>
					<path d="M76 18 H96" stroke="var(--color-ink)" stroke-width="2.5" />
				</g>
				<path
					d="M92 42 Q81 39 75 35"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<path
					d="M75 35 L69 32"
					stroke="var(--color-tie-red)"
					stroke-width="3"
					stroke-linecap="round"
				/>
			</g>
		</g>

		<!-- fish crates stacked on the boards -->
		<g class="harbor-crates">
			<rect
				x="304"
				y="140"
				width="32"
				height="30"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M304 150 H336 M304 160 H336 M315 140 V170 M326 140 V170"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.55"
			/>
			<rect
				x="311"
				y="116"
				width="26"
				height="24"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M311 124 H337 M311 133 H337 M320 116 V140"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.55"
			/>
			<path
				d="M318 116 Q316 106 310 103 Q314 111 313 117 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<path
				d="M330 116 Q335 108 338 102 Q335 110 337 117 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<g transform="translate(324 139) rotate(-6)">
				<ellipse
					rx="10"
					ry="4"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M-10 0 L-17 -5 L-17 5 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<circle cx="5" cy="-1" r="1.2" fill="var(--color-paper)" />
			</g>
		</g>

		<!-- the snack stand -->
		<g class="harbor-stand" transform="translate(342 0)">
			<rect
				x="0"
				y="146"
				width="92"
				height="24"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M16 146 V170 M32 146 V170 M48 146 V170 M64 146 V170 M80 146 V170"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.45"
			/>
			<rect
				x="-4"
				y="140"
				width="98"
				height="8"
				rx="1"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-4 112 H94 L88 132 H2 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<g clip-path="url(#{uid}-awning)">
				{#each awningStripes as x (x)}
					<rect {x} y="110" width="8.5" height="24" fill="var(--color-tie-red)" />
				{/each}
			</g>
			<path
				d="M-4 112 H94 L88 132 H2 Z"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			{#each scallops as x, index (x)}
				<circle
					cx={x}
					cy="132"
					r="6"
					fill={index % 2 === 0 ? 'var(--color-tie-red)' : 'var(--color-paper)'}
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
			{/each}

			<!-- the hanging sign over the awning -->
			<path d="M58 110 V94 M82 110 V94" stroke="var(--color-ink)" stroke-width="2.5" />
			<rect
				x="52"
				y="80"
				width="36"
				height="16"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<g transform="translate(70 88)">
				<ellipse
					rx="7"
					ry="3"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M-7 0 L-12 -4 L-12 4 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			</g>
			<path d="M8 112 V90" stroke="var(--color-ink)" stroke-width="2.5" />
			<path
				d="M8 90 L26 96 L8 102 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>

			<!-- the counter: a window with today's fish, a cup and a snack -->
			<rect
				x="12"
				y="150"
				width="32"
				height="16"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g transform="translate(28 158)">
				<ellipse
					rx="8"
					ry="3.5"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M-8 0 L-13 -4 L-13 4 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
				<circle cx="4" cy="-1" r="1" fill="var(--color-paper)" />
			</g>
			<g transform="translate(58 139)">
				<ellipse
					rx="8"
					ry="3.5"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M-8 0 L-13 -4 L-13 4 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<circle cx="4" cy="-1" r="1" fill="var(--color-paper)" />
			</g>
			<path
				d="M74 132 H84 L82 140 H76 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the bucket by the net -->
		<g transform="translate(140 158)">
			<path
				d="M-7 0 H7 L5 12 H-5 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M-5 0 Q0 -7 5 0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M-5 5 H5" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.5" />
		</g>

		<!-- the frame -->
		<rect
			x="1.5"
			y="1.5"
			width="437"
			height="197"
			rx="10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.fury-harbor {
		display: block;
		overflow: hidden;
	}

	.harbor-cloud {
		animation: harbor-drift 9s ease-in-out infinite alternate;
	}
	.harbor-cloud-slow {
		animation-duration: 13s;
		animation-delay: -4s;
	}
	@keyframes harbor-drift {
		from {
			translate: -4px 0;
		}
		to {
			translate: 6px 0;
		}
	}

	.harbor-gull {
		animation: harbor-gull-bob 4.4s ease-in-out infinite;
	}
	.harbor-gull path {
		animation: harbor-gull-wing 4.4s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	@keyframes harbor-gull-bob {
		50% {
			translate: 0 -4px;
		}
	}
	@keyframes harbor-gull-wing {
		0%,
		100% {
			scale: 1;
		}
		50% {
			scale: 1 0.85;
		}
	}

	.harbor-waves path {
		animation: harbor-wave 7s ease-in-out infinite alternate;
	}
	@keyframes harbor-wave {
		from {
			translate: -5px 0;
		}
		to {
			translate: 5px 0;
		}
	}

	.harbor-buoy {
		animation: harbor-bob 3.8s ease-in-out infinite;
	}
	@keyframes harbor-bob {
		50% {
			translate: 0 -3px;
		}
	}

	.harbor-beam {
		animation: harbor-beam 5.4s ease-in-out infinite;
	}
	.harbor-beam-right {
		animation-delay: -2.7s;
	}
	@keyframes harbor-beam {
		0%,
		100% {
			opacity: 0.08;
		}
		50% {
			opacity: 0.24;
		}
	}

	.harbor-net {
		transform-box: fill-box;
		transform-origin: top center;
		animation: harbor-net-sway 6.5s ease-in-out infinite alternate;
	}
	@keyframes harbor-net-sway {
		from {
			rotate: -0.6deg;
		}
		to {
			rotate: 0.6deg;
		}
	}

	.harbor-pelican {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: harbor-pelican-sway 4.8s ease-in-out infinite;
	}
	@keyframes harbor-pelican-sway {
		0%,
		100% {
			rotate: -1.2deg;
		}
		50% {
			rotate: 1.2deg;
		}
	}
	.harbor-pelican-head {
		transform-box: fill-box;
		transform-origin: bottom right;
		animation: harbor-pelican-nod 3.2s ease-in-out infinite;
	}
	@keyframes harbor-pelican-nod {
		0%,
		100% {
			rotate: 0deg;
		}
		50% {
			rotate: -4deg;
		}
	}
	.harbor-plan-line {
		animation: harbor-plan-march 2.6s linear infinite;
	}
	@keyframes harbor-plan-march {
		to {
			stroke-dashoffset: -14;
		}
	}

	.harbor-sun {
		transform-box: fill-box;
		transform-origin: center;
		animation: harbor-sun 6s ease-in-out infinite;
	}
	@keyframes harbor-sun {
		50% {
			rotate: 6deg;
			scale: 1.03;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.harbor-cloud,
		.harbor-gull,
		.harbor-gull path,
		.harbor-waves path,
		.harbor-buoy,
		.harbor-beam,
		.harbor-net,
		.harbor-pelican,
		.harbor-pelican-head,
		.harbor-plan-line,
		.harbor-sun {
			animation: none;
		}
	}
</style>
