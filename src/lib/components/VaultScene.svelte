<!--
	The bank interior: the great vault door in its stone arch, the teller's counter with the banker
	behind his brass grille, a wall of deposit boxes, the alarm, and gold and papers on the marble
	floor. Purely decorative sticker art; hidden from screen readers and all of its ambient loops
	stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const doorBolts = Array.from({ length: 12 }, (_, index) => {
		const angle = (index * Math.PI) / 6;
		return { x: 80 + 37 * Math.cos(angle), y: 86 + 37 * Math.sin(angle) };
	});
	const doorSpokes = Array.from({ length: 8 }, (_, index) => {
		const angle = (index * Math.PI) / 4;
		return { x: 80 + 26 * Math.cos(angle), y: 86 + 26 * Math.sin(angle) };
	});
	const doorKnobs = Array.from({ length: 4 }, (_, index) => {
		const angle = (index * Math.PI) / 2 + Math.PI / 4;
		return { x: 80 + 16 * Math.cos(angle), y: 86 + 16 * Math.sin(angle) };
	});
	const boxes = Array.from({ length: 12 }, (_, index) => ({
		index,
		x: 324 + (index % 3) * 26,
		y: 48 + Math.floor(index / 3) * 18,
		light: index % 4 === 1
	}));
	const grilleBars = [204, 216, 228, 240, 252, 264, 276, 288];
</script>

<svg
	viewBox="0 0 420 170"
	class="block {className}"
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="166" rx="8" />
		</clipPath>
		<pattern id="{uid}-floor" width="20" height="12" patternUnits="userSpaceOnUse">
			<rect width="20" height="12" fill="var(--color-paper)" />
			<rect width="10" height="6" fill="var(--color-sand)" />
			<rect x="10" y="6" width="10" height="6" fill="var(--color-sand)" />
			<path
				d="M0 0 H20 M0 6 H20 M10 0 V12 M0 0 V12"
				stroke="var(--color-ink)"
				stroke-width="0.5"
				opacity="0.28"
			/>
			<path
				d="M2 10 C4 8 6 4 8 3"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.3"
				opacity="0.16"
			/>
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the papered wall and its panel lines -->
		<rect width="420" height="170" fill="var(--color-paper)" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.09">
			{#each [70, 140, 210, 280, 350] as x (x)}
				<path d="M{x} 12 V140" />
			{/each}
			<path d="M0 118 H420" />
		</g>

		<!-- the ceiling molding -->
		<rect
			width="420"
			height="12"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 8 H420" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />

		<!-- the marble floor -->
		<rect y="140" width="420" height="30" fill="url(#{uid}-floor)" />
		<rect
			y="136"
			width="420"
			height="6"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 142 H420" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.5" />

		<!-- the vault door in its arch -->
		<g>
			<ellipse cx="80" cy="145" rx="54" ry="5" fill="var(--color-ink)" opacity="0.16" />
			<path
				d="M10 140 V72 Q10 22 80 22 Q150 22 150 72 V140 Z"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M20 140 V74 Q20 34 80 34 Q140 34 140 74 V140 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<!-- the hinge straps, tucked under the door -->
			<g fill="var(--color-sky)" stroke="var(--color-ink)" stroke-width="2.5">
				<rect x="26" y="62" width="20" height="10" rx="2" />
				<rect x="26" y="100" width="20" height="10" rx="2" />
			</g>
			<circle cx="31" cy="67" r="1.8" fill="var(--color-ink)" />
			<circle cx="31" cy="105" r="1.8" fill="var(--color-ink)" />

			<circle cx="84" cy="90" r="45" fill="var(--color-ink)" />
			<circle
				cx="80"
				cy="86"
				r="45"
				fill="var(--color-sky)"
				stroke="var(--color-ink)"
				stroke-width="4"
			/>
			{#each doorBolts as bolt, index (index)}
				<circle
					cx={bolt.x}
					cy={bolt.y}
					r="2.8"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			{/each}
			<circle
				cx="80"
				cy="86"
				r="33"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			{#each doorSpokes as spoke, index (index)}
				<line
					x1="80"
					y1="86"
					x2={spoke.x}
					y2={spoke.y}
					stroke="var(--color-ink)"
					stroke-width="6"
				/>
				<line
					x1="80"
					y1="86"
					x2={spoke.x}
					y2={spoke.y}
					stroke="var(--color-mustard)"
					stroke-width="2.5"
				/>
			{/each}
			<circle cx="80" cy="86" r="16" stroke="var(--color-ink)" stroke-width="4.5" />
			<circle cx="80" cy="86" r="16" stroke="var(--color-explosion-yellow)" stroke-width="2" />
			{#each doorKnobs as knob, index (index)}
				<circle
					cx={knob.x}
					cy={knob.y}
					r="3"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
			{/each}
			<circle
				cx="80"
				cy="86"
				r="7.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle cx="80" cy="86" r="2.4" fill="var(--color-ink)" />
			<path d="M54 72 Q60 57 75 52" stroke="var(--color-paper)" stroke-width="2.5" opacity="0.4" />
		</g>

		<!-- the alarm on the wall -->
		<g transform="translate(166 36)">
			<g class="scene-alarm">
				<path
					d="M-9 9 L-13 5 M9 9 L13 5 M-11 15 H-15 M11 15 H15"
					stroke="var(--color-explosion-yellow)"
					stroke-width="2"
				/>
				<path
					d="M-7 12 Q-7 0 0 -2 Q7 0 7 12 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="0"
					cy="-2"
					r="1.8"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
			<rect
				x="-8"
				y="12"
				width="16"
				height="4"
				rx="1.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- the teller's grille -->
		<g>
			<path
				d="M196 104 V64 Q196 38 246 38 Q296 38 296 64 V104 Z"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<!-- the banker behind the bars -->
			<g>
				<path
					d="M214 104 Q216 86 234 84 H258 Q276 86 278 104 Z"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M238 84 L246 94 L254 84 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M243 91 H249 L251 104 H241 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<circle
					cx="246"
					cy="66"
					r="14"
					fill="var(--color-skin)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<path
					d="M233 58 Q232 48 246 47 Q260 48 259 58 Q255 52 249 51 Q243 52 233 58 Z"
					fill="var(--color-sky)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M238 61 L243 63 M249 63 L254 61" stroke="var(--color-ink)" stroke-width="2.2" />
				<circle cx="241" cy="66" r="1.3" fill="var(--color-ink)" />
				<circle cx="251" cy="66" r="1.3" fill="var(--color-ink)" />
				<path d="M246 67 L244 71 H247" stroke="var(--color-ink)" stroke-width="1.5" />
				<path d="M241 76 H251" stroke="var(--color-ink)" stroke-width="1.8" />
			</g>
			<!-- the brass bars -->
			{#each grilleBars as x (x)}
				<path d="M{x} 44 V104" stroke="var(--color-ink)" stroke-width="4" />
				<path d="M{x} 44 V104" stroke="var(--color-mustard)" stroke-width="1.8" />
			{/each}
			<path d="M200 70 H292 M200 96 H292" stroke="var(--color-ink)" stroke-width="4" />
			<path d="M200 70 H292 M200 96 H292" stroke="var(--color-mustard)" stroke-width="1.8" />
			<!-- the arch frame and its plaque -->
			<path
				d="M192 104 V62 Q192 30 246 30 Q300 30 300 62 V104"
				stroke="var(--color-ink)"
				stroke-width="5"
			/>
			<path
				d="M197 104 V63 Q197 35 246 35 Q295 35 295 63 V104"
				stroke="var(--color-mustard)"
				stroke-width="1.8"
			/>
			<rect
				x="228"
				y="16"
				width="36"
				height="11"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx="246" cy="20" r="1.8" fill="var(--color-ink)" />
			<path d="M246 21 L244 26 H248 Z" fill="var(--color-ink)" />
		</g>

		<!-- the counter -->
		<g>
			<rect
				x="188"
				y="110"
				width="116"
				height="30"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			{#each [194, 230, 266] as x (x)}
				<rect
					{x}
					y="115"
					width="30"
					height="20"
					rx="2"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			{/each}
			<circle cx="246" cy="125" r="2" fill="var(--color-ink)" />
			<rect
				x="180"
				y="100"
				width="132"
				height="10"
				rx="3"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M184 109 H308" stroke="var(--color-ink)" stroke-width="2" opacity="0.18" />

			<!-- the ledger and the bell on the counter -->
			<g transform="translate(198 88) rotate(-3)">
				<path
					d="M0 12 Q10 8 18 12 V2 Q10 -2 0 2 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M18 12 Q26 8 34 12 V2 Q26 -2 18 2 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M4 6 H14 M4 9 H12 M22 6 H32 M22 9 H30"
					stroke="var(--color-ink)"
					stroke-width="1.2"
					opacity="0.6"
				/>
			</g>
			<g transform="translate(286 92)">
				<path
					d="M-7 8 Q-7 0 0 0 Q7 0 7 8 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M-9 8 H9" stroke="var(--color-ink)" stroke-width="2.5" />
				<circle
					cx="0"
					cy="-2"
					r="1.6"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
			<g transform="translate(272 93)">
				<path
					d="M-5 7 H5 L4 0 H-4 Z"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<path d="M-2 -1 V-6" stroke="var(--color-ink)" stroke-width="1.5" />
			</g>
		</g>

		<!-- the deposit-box wall -->
		<g>
			<rect
				x="318"
				y="42"
				width="90"
				height="82"
				rx="4"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			{#each boxes as box (box.index)}
				<g>
					<rect
						x={box.x}
						y={box.y}
						width="24"
						height="16"
						rx="2"
						fill={box.light ? 'var(--color-sky)' : 'var(--color-banner-slate)'}
						stroke="var(--color-ink)"
						stroke-width="1.8"
					/>
					<circle cx={box.x + 7} cy={box.y + 9} r="1.5" fill="var(--color-ink)" />
					<rect
						x={box.x + 13}
						y={box.y + 5}
						width="6"
						height="6"
						rx="1"
						fill="var(--color-mustard)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
				</g>
			{/each}
			<rect
				x="336"
				y="34"
				width="54"
				height="8"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx="344" cy="38" r="1.2" fill="var(--color-ink)" />
			<circle cx="382" cy="38" r="1.2" fill="var(--color-ink)" />
		</g>

		<!-- gold on the floor -->
		<g>
			<path
				d="M12 164 L18 152 H70 L78 164 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M20 152 L26 142 H62 L70 152 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M28 142 L33 134 H55 L61 142 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M24 158 H40 M30 148 H44 M36 138 H44"
				stroke="var(--color-paper)"
				stroke-width="1.5"
				opacity="0.55"
			/>
			<g class="scene-sparkle" transform="translate(74 128)">
				<path
					d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		</g>

		<!-- papers and a sealed deed on the floor -->
		<g transform="translate(328 152) rotate(4)">
			<rect
				width="48"
				height="16"
				rx="1.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M5 5 H38 M5 8 H32 M5 11 H36"
				stroke="var(--color-ink)"
				stroke-width="1.1"
				opacity="0.55"
			/>
		</g>
		<g transform="translate(340 146) rotate(-6)">
			<rect
				width="42"
				height="18"
				rx="1.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M5 5 H30 M5 8 H34 M5 11 H27"
				stroke="var(--color-ink)"
				stroke-width="1.1"
				opacity="0.55"
			/>
			<circle
				cx="32"
				cy="12"
				r="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M30 12 L32 10 L34 12 L32 14 Z" fill="var(--color-explosion-yellow)" />
		</g>
	</g>

	<!-- the frame -->
	<rect
		x="1.5"
		y="1.5"
		width="417"
		height="167"
		rx="9"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
</svg>

<style>
	.scene-alarm {
		animation: scene-alarm 1.6s steps(1) infinite;
	}

	.scene-sparkle {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-sparkle 2.8s ease-in-out infinite;
	}

	@keyframes scene-alarm {
		0%,
		54% {
			opacity: 1;
		}
		55%,
		100% {
			opacity: 0.3;
		}
	}

	@keyframes scene-sparkle {
		0%,
		100% {
			opacity: 0.25;
			transform: scale(0.7) rotate(0deg);
		}
		50% {
			opacity: 1;
			transform: scale(1.1) rotate(18deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-alarm,
		.scene-sparkle {
			animation: none;
		}
	}
</style>
