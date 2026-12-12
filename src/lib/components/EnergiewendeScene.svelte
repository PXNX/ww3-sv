<!--
	The Energiewende landscape in transition: wind turbines on the ridge in front of a fading coal
	plant, a village with a church spire, a solar field, power lines between pylons, and a river
	with a barge carrying turbine blades. Purely decorative: hidden from screen readers, no pointer
	events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import EnergiewendeBarge from '#lib/components/EnergiewendeBarge.svelte';
	import EnergiewendeCoalPlant from '#lib/components/EnergiewendeCoalPlant.svelte';
	import EnergiewendePylon from '#lib/components/EnergiewendePylon.svelte';
	import EnergiewendeTurbine from '#lib/components/EnergiewendeTurbine.svelte';
	import EnergiewendeVillage from '#lib/components/EnergiewendeVillage.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const rays = [0, 45, 90, 135, 180, 225, 270, 315];
	const solar = [
		{ y: 158, xs: [352, 370, 388, 406, 424] },
		{ y: 171, xs: [342, 360, 378, 396, 414] }
	];
	const sheep = [
		{ x: 66, y: 188 },
		{ x: 82, y: 191 }
	];
</script>

<svg
	class="block h-auto w-full {className}"
	viewBox="0 0 440 230"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="430" height="218" rx="14" />
		</clipPath>
		<path
			id="{uid}-cloud"
			d="M-26 8 C-33 8 -35 0 -28 -4 C-30 -13 -19 -17 -13 -10 C-9 -19 5 -19 9 -10 C18 -15 27 -7 23 1 C28 7 22 10 17 8 Z"
		/>
	</defs>

	<!-- the postcard: a hard ink shadow behind the paper frame -->
	<rect x="6" y="8" width="430" height="218" rx="14" fill="var(--color-ink)" />
	<rect
		x="2"
		y="2"
		width="430"
		height="218"
		rx="14"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>

	<g clip-path="url(#{uid}-frame)">
		<!-- the warm sky -->
		<rect width="440" height="230" fill="var(--color-paper)" />
		<rect width="440" height="134" fill="var(--color-sand)" opacity="0.32" />

		<!-- the sun with its rays -->
		<g>
			<circle cx="371" cy="43" r="16" fill="var(--color-ink)" />
			<circle
				cx="368"
				cy="40"
				r="16"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
			/>
			<circle cx="362" cy="34" r="4" fill="var(--color-paper)" opacity="0.55" />
			{#each rays as angle (angle)}
				<g transform="rotate({angle} 368 40)">
					<path
						d="M368 20 V14"
						stroke="var(--color-ink)"
						stroke-width="2.4"
						stroke-linecap="round"
					/>
				</g>
			{/each}
		</g>

		<!-- two clouds drifting -->
		<g class="ew-cloud">
			<use href="#{uid}-cloud" x="78" y="26" fill="var(--color-ink)" transform="translate(2 2)" />
			<use
				href="#{uid}-cloud"
				x="78"
				y="26"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				stroke-linejoin="round"
			/>
		</g>
		<g class="ew-cloud" style:animation-delay="-7s">
			<g transform="translate(258 20) scale(0.66)">
				<use href="#{uid}-cloud" fill="var(--color-ink)" transform="translate(2 2)" />
				<use
					href="#{uid}-cloud"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linejoin="round"
				/>
			</g>
		</g>

		<!-- birds -->
		<path
			d="M148 56 q5 -5 10 0 q5 -5 10 0 M176 44 q3.5 -3.5 7 0 q3.5 -3.5 7 0"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>

		<!-- the far hills with the old coal plant fading into the haze -->
		<path
			d="M0 126 Q 40 110 82 118 T 164 114 T 246 112 T 328 119 T 440 113 V 176 H0 Z"
			fill="var(--color-khaki)"
			opacity="0.28"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-opacity="0.35"
			stroke-linejoin="round"
		/>
		<EnergiewendeCoalPlant x={92} y={126} scale={0.78} faded />

		<!-- the ridge -->
		<path
			d="M0 150 Q 70 135 140 143 T 280 139 T 440 145 V 230 H0 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M0 158 Q 90 148 180 152 T 440 154"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.25"
		/>

		<!-- the wind turbines on the ridge -->
		<EnergiewendeTurbine x={96} y={147} scale={0.92} delay={0.4} />
		<EnergiewendeTurbine x={152} y={141} scale={0.6} delay={1.6} />
		<EnergiewendeTurbine x={50} y={143} scale={0.48} delay={2.4} />

		<!-- the power lines crossing the scene -->
		<g fill="none" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.85">
			<path d="M205 146 Q 100 162 0 136" />
			<path d="M239 146 Q 324 170 409 148" />
			<path d="M235 154 Q 324 176 411 153" />
			<path d="M232 162 Q 326 182 414 158" />
		</g>

		<!-- the meadow with hedges, sheep and furrows -->
		<path
			d="M0 178 Q 110 168 220 174 T 440 170 V 200 H0 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path
			d="M0 190 Q 120 182 240 188 T 440 184"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.6"
			opacity="0.7"
		/>
		<path
			d="M0 195 Q 120 187 240 193 T 440 189"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.2"
			opacity="0.5"
		/>
		<g fill="var(--color-khaki)" stroke="var(--color-ink)" stroke-width="1.6">
			<path d="M16 184 q5 -6 10 0 q5 -5 10 0 q5 -6 10 0 q-5 4 -10 0 q-5 5 -10 0 q-5 5 -10 0 Z" />
			<path d="M206 180 q4 -5 8 0 q4 -4 8 0 q4 -5 8 0 q-4 3 -8 0 q-4 4 -8 0 q-4 4 -8 0 Z" />
			<path d="M330 190 q4 -5 8 0 q4 -4 8 0 q-4 3 -8 0 q-4 4 -8 0 Z" />
		</g>
		{#each sheep as animal (animal.x)}
			<g transform="translate({animal.x} {animal.y})">
				<path d="M-3 3 V6 M3 3 V6" stroke="var(--color-ink)" stroke-width="1.4" />
				<ellipse
					rx="6"
					ry="3.6"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<circle cx="5" cy="-2" r="2" fill="var(--color-ink)" />
			</g>
		{/each}

		<!-- the village on the meadow -->
		<EnergiewendeVillage x={284} y={182} scale={0.92} />

		<!-- the solar field on the sunny slope -->
		{#each solar as row (row.y)}
			{#each row.xs as x (x)}
				<g transform="translate({x} {row.y})">
					<path
						d="M-7 0 L7 -4 L7 -12 L-7 -8 Z"
						fill="var(--color-banner-slate)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
						stroke-linejoin="round"
					/>
					<path d="M-7 -8 L7 -12" stroke="var(--color-flag-blue)" stroke-width="1.6" />
					<path
						d="M-3 -8 L-3 -1 M3 -9.5 L3 -2.5"
						stroke="var(--color-ink)"
						stroke-width="0.9"
						opacity="0.5"
					/>
					<path d="M0 -1 V3" stroke="var(--color-ink)" stroke-width="1.6" />
				</g>
			{/each}
		{/each}
		<path
			class="ew-glint"
			d="M349 150 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linejoin="round"
		/>

		<!-- the pylons -->
		<EnergiewendePylon x={222} y={196} scale={0.9} />
		<EnergiewendePylon x={420} y={180} scale={0.58} />

		<!-- the river -->
		<path
			d="M0 198 Q 110 192 220 198 T 440 194 V 230 H0 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M0 206 Q 110 200 220 206 T 440 202"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2"
			opacity="0.4"
		/>
		<g
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.3"
			opacity="0.45"
			stroke-linecap="round"
		>
			<path
				d="M30 210 q7 -3 14 0 M62 216 q7 -3 14 0 M200 208 q7 -3 14 0 M250 216 q7 -3 14 0 M330 210 q7 -3 14 0 M386 217 q7 -3 14 0"
			/>
		</g>

		<!-- the barge with its cargo -->
		<EnergiewendeBarge x={128} y={205} scale={0.95} delay={0.8} />

		<!-- reeds at the banks -->
		<g stroke="var(--color-khaki)" stroke-width="2" stroke-linecap="round" fill="none">
			<path
				d="M12 218 q2 -9 4 0 M20 218 q3 -13 5 0 M28 218 q2 -7 4 0 M404 218 q2 -9 4 0 M412 218 q3 -12 5 0 M420 218 q2 -7 4 0"
			/>
		</g>
	</g>
</svg>

<style>
	.ew-cloud {
		animation: ew-drift 14s ease-in-out infinite alternate;
	}

	.ew-glint {
		transform-box: fill-box;
		transform-origin: center;
		animation: ew-glint 3.2s ease-in-out infinite;
	}

	@keyframes ew-drift {
		from {
			translate: -6px 0;
		}
		to {
			translate: 8px 0;
		}
	}

	@keyframes ew-glint {
		0%,
		100% {
			opacity: 0.25;
			scale: 0.8;
		}
		50% {
			opacity: 1;
			scale: 1.1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ew-cloud,
		.ew-glint {
			animation: none;
		}
	}
</style>
