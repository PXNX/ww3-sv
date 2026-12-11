<!--
	The foundry floor: two GPU racks humming on the left, a coolant line with a valve, a gauge
	and a tank on the right, a guard drone overhead and the fenced research core in the middle,
	where the AGI's eye floats behind glass under a research meter. Purely decorative: hidden
	from screen readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import AgifoundryCoreEye from '#lib/components/AgifoundryCoreEye.svelte';
	import AgifoundryGpuRack from '#lib/components/AgifoundryGpuRack.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const meter = Array.from({ length: 12 }, (_, index) => index);
	const rotors = [
		{ x: -34, y: -12 },
		{ x: 34, y: -12 },
		{ x: -34, y: 14 },
		{ x: 34, y: 14 }
	];
</script>

<svg
	class="agifoundry-scene {className}"
	viewBox="0 0 420 210"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="206" rx="8" />
		</clipPath>
		<pattern id="{uid}-floor" width="42" height="24" patternUnits="userSpaceOnUse">
			<rect width="42" height="24" fill="var(--color-sand)" />
			<path
				d="M0 0 V24 M21 0 V24 M0 12 H42"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.2"
			/>
			<path d="M42 0 V24 M0 24 H42" stroke="var(--color-ink)" stroke-width="1" opacity="0.4" />
		</pattern>
		<pattern id="{uid}-hazard" width="14" height="8" patternUnits="userSpaceOnUse">
			<rect width="14" height="8" fill="var(--color-explosion-yellow)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="3" />
		</pattern>
		<pattern id="{uid}-mesh" width="12" height="12" patternUnits="userSpaceOnUse">
			<path
				d="M0 0 L12 12 M12 0 L0 12"
				stroke="var(--color-ink)"
				stroke-width="1.1"
				opacity="0.55"
			/>
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the clean-room wall and its tiled floor -->
		<rect width="420" height="160" fill="var(--color-paper)" />
		<rect y="160" width="420" height="50" fill="url(#{uid}-floor)" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.12">
			<path d="M0 44 H420 M0 118 H420" />
			{#each [40, 100, 160, 220, 280, 340, 400] as x (x)}
				<path d="M{x} 0 V160" />
			{/each}
		</g>
		<rect
			y="150"
			width="420"
			height="10"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect y="160" width="420" height="7" fill="url(#{uid}-hazard)" />
		<path d="M0 167 H420" stroke="var(--color-ink)" stroke-width="2" />

		<!-- the ceiling and the conduit running along the wall -->
		<rect
			width="420"
			height="16"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 9 H420" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />
		<path d="M0 26 H420" stroke="var(--color-ink)" stroke-width="4" opacity="0.8" />
		<path d="M0 26 H420" stroke="var(--color-banner-slate)" stroke-width="2" />
		{#each [50, 150, 250, 350] as x (x)}
			<rect
				x={x - 3}
				y="22"
				width="6"
				height="8"
				rx="1.5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		{/each}

		<!-- the guard drone, its searchlight falling over the racks -->
		<g transform="translate(88 46)">
			<path d="M-4 8 L-56 114 L60 114 L6 8 Z" fill="var(--color-explosion-yellow)" opacity="0.08" />
			<g class="scene-drone">
				<path
					d="M-10 -2 L-34 -12 M10 -2 L34 -12 M-10 4 L-34 14 M10 4 L34 14"
					stroke="var(--color-ink)"
					stroke-width="3"
					stroke-linecap="round"
				/>
				{#each rotors as rotor, index (index)}
					<g transform="translate({rotor.x} {rotor.y})">
						<ellipse
							rx="13"
							ry="3.5"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="2"
						/>
						<g class="scene-rotor" style:animation-delay="{-index * 0.13}s">
							<path d="M-11 0 H11" stroke="var(--color-ink)" stroke-width="1.5" />
							<path d="M0 -2.5 V2.5" stroke="var(--color-ink)" stroke-width="1.5" />
						</g>
					</g>
				{/each}
				<ellipse
					rx="15"
					ry="9"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<circle
					cx="0"
					cy="-2"
					r="5"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle cx="0" cy="-2" r="2" fill="var(--color-paper)" />
				<circle
					class="scene-beacon"
					cx="12"
					cy="2"
					r="2.6"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path d="M0 -9 V-16" stroke="var(--color-ink)" stroke-width="2" />
				<circle
					cx="0"
					cy="-18"
					r="2"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>
		</g>

		<!-- the research meter on the wall -->
		<g transform="translate(150 36)">
			<rect
				width="120"
				height="20"
				rx="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="12"
				cy="10"
				r="5"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle cx="12" cy="10" r="2" fill="var(--color-ink)" />
			{#each meter as segment (segment)}
				<rect
					class:scene-meter-live={segment === 8}
					x={24 + segment * 8}
					y="5"
					width="6"
					height="10"
					rx="1.5"
					fill={segment < 9 ? 'var(--color-flag-blue)' : 'var(--color-sand)'}
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
			{/each}
		</g>

		<!-- the coolant line: pipe, valve, gauge and tank -->
		<g>
			<path
				d="M318 16 V148 Q318 158 330 158 H350"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="10"
			/>
			<path
				d="M318 16 V148 Q318 158 330 158 H350"
				fill="none"
				stroke="var(--color-banner-slate)"
				stroke-width="6"
			/>
			<path
				d="M315 16 V148"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.2"
				opacity="0.4"
			/>
			<circle
				cx="318"
				cy="84"
				r="9"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M310 84 H326 M318 76 V92" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M318 108 H333" stroke="var(--color-ink)" stroke-width="4" />
			<circle
				cx="342"
				cy="108"
				r="9"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M342 108 L347 103" stroke="var(--color-tie-red)" stroke-width="2" />
			<circle cx="342" cy="108" r="1.8" fill="var(--color-ink)" />

			<!-- the tank: glass window, liquid and rising bubbles -->
			<g transform="translate(372 168)">
				<rect
					x="-22"
					y="-46"
					width="44"
					height="46"
					rx="7"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<rect
					x="-16"
					y="-38"
					width="32"
					height="32"
					rx="4"
					fill="var(--color-flag-blue)"
					opacity="0.25"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect
					x="-16"
					y="-24"
					width="32"
					height="18"
					rx="3"
					fill="var(--color-flag-blue)"
					opacity="0.7"
				/>
				<g transform="translate(0 -26)">
					<g class="scene-bubble"><circle r="2" fill="var(--color-paper)" /></g>
					<g class="scene-bubble" style:animation-delay="-1.4s">
						<circle cx="6" r="1.5" fill="var(--color-paper)" />
					</g>
				</g>
				<path
					d="M-10 -42 H10"
					stroke="var(--color-paper)"
					stroke-width="2"
					stroke-linecap="round"
				/>
				<rect
					x="-8"
					y="-6"
					width="16"
					height="4"
					rx="2"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>

			<!-- a wall vent puffing steam -->
			<g transform="translate(290 128)">
				<rect
					width="24"
					height="14"
					rx="2"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M4 4 H20 M4 7 H20 M4 10 H20"
					stroke="var(--color-ink)"
					stroke-width="1.2"
					opacity="0.6"
				/>
				<g transform="translate(12 0)">
					<g class="scene-steam"
						><circle
							r="4"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="1.2"
						/></g
					>
					<g class="scene-steam" style:animation-delay="-1.7s">
						<circle
							cx="4"
							cy="-2"
							r="3"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="1.2"
						/>
					</g>
				</g>
			</g>
		</g>

		<!-- the GPU racks -->
		<g transform="translate(52 178) scale(0.78)">
			<AgifoundryGpuRack index={0} />
		</g>
		<g transform="translate(104 184) scale(0.66)">
			<AgifoundryGpuRack index={1} />
		</g>

		<!-- the research core: platform, glass and the AGI eye -->
		<g>
			<ellipse cx="214" cy="176" rx="46" ry="8" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="174"
				y="148"
				width="72"
				height="26"
				rx="6"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="180"
				y="164"
				width="60"
				height="6"
				fill="url(#{uid}-hazard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			{#each [[180, 154], [240, 154], [180, 168], [240, 168]] as [bx, by] (bx + '-' + by)}
				<circle
					cx={bx}
					cy={by}
					r="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			{/each}

			<rect
				x="180"
				y="92"
				width="60"
				height="58"
				rx="18"
				fill="var(--color-flag-blue)"
				opacity="0.18"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M188 104 V136"
				stroke="var(--color-paper)"
				stroke-width="3"
				stroke-linecap="round"
				opacity="0.6"
			/>
			<circle cx="231" cy="112" r="2" fill="var(--color-paper)" opacity="0.7" />
			<circle cx="228" cy="132" r="1.4" fill="var(--color-paper)" opacity="0.5" />

			<g transform="translate(210 122) scale(0.44)">
				<AgifoundryCoreEye level={4} />
			</g>

			<ellipse
				cx="210"
				cy="92"
				rx="30"
				ry="7"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="196"
				y="80"
				width="28"
				height="12"
				rx="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M210 80 V70" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				class="scene-beacon"
				cx="210"
				cy="68"
				r="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- floor cables and a toolbox -->
		<path
			d="M78 186 C110 198 140 192 174 184"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M78 186 C110 198 140 192 174 184"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>
		<path
			d="M246 184 C280 194 314 188 350 174"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M246 184 C280 194 314 188 350 174"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>
		<g transform="translate(20 186)">
			<rect
				width="22"
				height="12"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M5 0 V-3 H17 V0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M0 5 H22" stroke="var(--color-ink)" stroke-width="1.5" />
		</g>

		<!-- the fence in the foreground, with its little gate sign -->
		<g>
			{#each [146, 178, 210, 242, 274] as x (x)}
				<rect
					x={x - 3}
					y="178"
					width="6"
					height="26"
					rx="2"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect
					x={x - 4}
					y="176"
					width="8"
					height="5"
					rx="2"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
			{/each}
			<rect
				x="146"
				y="184"
				width="128"
				height="18"
				fill="url(#{uid}-mesh)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g transform="translate(210 192)">
				<rect
					x="-15"
					y="-7"
					width="30"
					height="14"
					rx="3"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="-6"
					cy="0"
					r="3"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<circle cx="-6" cy="0" r="1.2" fill="var(--color-ink)" />
				<path d="M2 -2 H9 M2 2 H9" stroke="var(--color-ink)" stroke-width="1.5" />
			</g>
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="207"
			rx="9"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.scene-drone {
		animation: scene-bob 3.2s ease-in-out infinite;
	}

	.scene-rotor {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-spin 1.4s linear infinite;
	}

	.scene-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-puff 3.4s ease-out infinite;
	}

	.scene-bubble {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-rise 2.8s ease-in infinite;
	}

	.scene-beacon {
		animation: scene-blink 1.6s steps(1) infinite;
	}

	.scene-meter-live {
		animation: scene-meter 1.2s steps(2) infinite;
	}

	@keyframes scene-bob {
		50% {
			transform: translateY(-4px);
		}
	}

	@keyframes scene-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes scene-puff {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-14px) scale(1.2);
			opacity: 0;
		}
	}

	@keyframes scene-rise {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		30% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-14px);
			opacity: 0;
		}
	}

	@keyframes scene-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.25;
		}
	}

	@keyframes scene-meter {
		50% {
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-drone,
		.scene-rotor,
		.scene-steam,
		.scene-bubble,
		.scene-beacon,
		.scene-meter-live {
			animation: none;
		}
	}
</style>
