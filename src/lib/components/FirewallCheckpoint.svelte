<!--
	Great Firewall checkpoint: a Shenzhen-style border post drawn as a paper sticker. The watchtower
	flies lanterns and a camera, four tunnel mouths carry the GPU crates, and a quota board fills up
	as deliveries land. Purely decorative (aria-hidden), but it follows the round: a scanned tunnel
	gets a red-eyed censor drone and a scan beam, and a hot sensor tints the scene red.
-->
<script lang="ts">
	let {
		swept = [],
		suspicion = 0,
		delivered = 0,
		quota = 10,
		proxies = 0,
		class: className = ''
	}: {
		swept?: number[];
		suspicion?: number;
		delivered?: number;
		quota?: number;
		proxies?: number;
		class?: string;
	} = $props();

	/** Tunnel centres along the bottom of the scene, in lane order */
	const TUNNELS = [116, 206, 296, 386];
	const hot = $derived(suspicion >= 70);
	const slots = $derived(Array.from({ length: quota }, (_, index) => index));
	const links = [0, 1, 2];
</script>

<div
	data-playfield
	class="relative w-full overflow-hidden rounded-[18px_10px_20px_12px] border-3 border-ink bg-sand shadow-[4px_4px_0_var(--color-ink)] {className}"
>
	<svg
		viewBox="0 0 480 210"
		class="block h-auto w-full"
		aria-hidden="true"
		focusable="false"
		preserveAspectRatio="xMidYMid meet"
	>
		<defs>
			<pattern id="fw-dots" width="7" height="7" patternUnits="userSpaceOnUse">
				<circle cx="1.4" cy="1.4" r="0.7" fill="var(--color-ink)" opacity="0.09" />
			</pattern>
			<pattern id="fw-wire" width="24" height="12" patternUnits="userSpaceOnUse">
				<path
					d="M0 8 Q6 0 12 8 Q18 16 24 8"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<path d="M6 4 l4 8 M6 12 l4 -8" stroke="var(--color-ink)" stroke-width="1.2" />
			</pattern>
			<linearGradient id="fw-mouth" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="var(--color-stage)" />
				<stop offset="1" stop-color="var(--color-ink)" />
			</linearGradient>
			<linearGradient id="fw-scan" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="var(--color-tie-red)" stop-opacity="0.55" />
				<stop offset="1" stop-color="var(--color-tie-red)" stop-opacity="0.05" />
			</linearGradient>
			<radialGradient id="fw-heat" cx="50%" cy="100%" r="85%">
				<stop offset="55%" stop-color="var(--color-tie-red)" stop-opacity="0" />
				<stop offset="100%" stop-color="var(--color-tie-red)" stop-opacity="0.4" />
			</radialGradient>
		</defs>

		<!-- Warm paper sky with a printed dot grain -->
		<rect width="480" height="210" fill="var(--color-sand)" />
		<rect width="480" height="210" fill="url(#fw-dots)" />

		<!-- The red sun over the delta -->
		<g>
			<circle
				cx="248"
				cy="50"
				r="30"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<g stroke="var(--color-tie-red)" stroke-width="4" stroke-linecap="round">
				<path d="M248 10 V2 M248 90 V98 M208 50 H200 M296 50 H304" />
				<path d="M220 22 L214 16 M276 78 L282 84 M276 22 L282 16 M220 78 L214 84" />
			</g>
		</g>

		<!-- Distant city: low blocks and one pagoda roof, faded into the paper -->
		<g fill="var(--color-ink)" opacity="0.13">
			<rect x="6" y="94" width="22" height="26" />
			<rect x="32" y="102" width="16" height="18" />
			<rect x="54" y="88" width="20" height="32" />
			<rect x="300" y="98" width="24" height="22" />
			<rect x="330" y="90" width="18" height="30" />
			<rect x="354" y="104" width="26" height="16" />
			<rect x="404" y="92" width="20" height="28" />
			<rect x="430" y="100" width="28" height="20" />
			<path d="M138 96 L152 82 L166 96 Z" />
			<rect x="144" y="96" width="16" height="24" />
			<path d="M224 100 L236 88 L248 100 Z" />
			<rect x="230" y="100" width="12" height="20" />
		</g>

		<!-- Two paper clouds -->
		<g fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2">
			<path d="M64 32 q4 -10 14 -8 q4 -8 13 -4 q9 -2 10 7 q7 3 5 9 H64 q-8 -1 0 -4 Z" />
			<path d="M372 30 q4 -9 13 -7 q4 -7 12 -3 q8 -2 9 6 q6 3 4 8 H372 q-7 -1 0 -4 Z" />
		</g>

		<!-- The wall: brick courses with a coil of barbed wire on top -->
		<g>
			<rect
				x="0"
				y="116"
				width="480"
				height="38"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<g stroke="var(--color-ink)" stroke-width="1.5" opacity="0.45">
				<path d="M0 128 H480 M0 140 H480" />
				<path
					d="M22 116 V128 M70 128 V140 M118 116 V128 M166 128 V140 M214 116 V128 M262 128 V140 M310 116 V128 M358 128 V140 M406 116 V128 M454 128 V140"
				/>
			</g>
			<rect x="0" y="102" width="480" height="14" fill="url(#fw-wire)" />
		</g>

		<!-- Cables from the tower roof down to every tunnel -->
		{#each TUNNELS as cx, lane (cx)}
			<path
				d="M70 60 Q {(70 + cx) / 2} {92 + lane * 6} {cx} 148"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx={(70 + cx) / 2}
				cy={92 + lane * 6}
				r="2.2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}

		<!-- The watchtower -->
		<g>
			<!-- legs and cross-brace -->
			<path
				d="M32 188 L42 118 H62 L72 188 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M40 176 L64 148 M64 176 L40 148" stroke="var(--color-ink)" stroke-width="2" />
			<!-- body -->
			<rect
				x="30"
				y="72"
				width="40"
				height="50"
				rx="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<!-- window with a guard silhouette -->
			<rect
				x="38"
				y="82"
				width="24"
				height="18"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle cx="50" cy="90" r="4" fill="var(--color-skin)" />
			<path d="M43 99 Q50 92 57 99 Z" fill="var(--color-flag-blue)" />
			<rect x="44" y="86" width="12" height="3" rx="1.5" fill="var(--color-ink)" />
			<!-- door -->
			<path d="M43 122 V112 Q43 106 50 106 Q57 106 57 112 V122 Z" fill="var(--color-ink)" />
			<!-- lower roof -->
			<path
				d="M14 72 Q30 62 38 54 H62 Q70 62 86 72 L74 76 H26 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<!-- upper roof -->
			<path
				d="M24 54 Q34 46 40 40 H60 Q66 46 76 54 L66 57 H34 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<!-- antenna and star -->
			<path d="M50 34 V26" stroke="var(--color-ink)" stroke-width="2.5" />
			<polygon
				points="50,15 52.6,21.3 59.4,21.6 54.1,25.8 55.9,32.4 50,28.5 44.1,32.4 45.9,25.8 40.6,21.6 47.4,21.3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<circle cx="50" cy="24" r="1.8" fill="var(--color-tie-red)" class="fw-blink" />
		</g>

		<!-- Two lanterns, swaying -->
		<g transform="translate(30 72)">
			<g class="fw-lantern">
				<path d="M0 0 V9" stroke="var(--color-ink)" stroke-width="2" />
				<rect
					x="-5"
					y="9"
					width="10"
					height="3"
					rx="1"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<ellipse
					cx="0"
					cy="19"
					rx="8"
					ry="7"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<path
					d="M-6 19 Q0 15 6 19 M-6 19 Q0 23 6 19"
					fill="none"
					stroke="var(--color-explosion-yellow)"
					stroke-width="1.3"
				/>
				<path d="M0 26 V34" stroke="var(--color-explosion-yellow)" stroke-width="2" />
			</g>
		</g>
		<g transform="translate(70 72)">
			<g class="fw-lantern fw-lantern-b">
				<path d="M0 0 V9" stroke="var(--color-ink)" stroke-width="2" />
				<rect
					x="-5"
					y="9"
					width="10"
					height="3"
					rx="1"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<ellipse
					cx="0"
					cy="19"
					rx="8"
					ry="7"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<path
					d="M-6 19 Q0 15 6 19 M-6 19 Q0 23 6 19"
					fill="none"
					stroke="var(--color-explosion-yellow)"
					stroke-width="1.3"
				/>
				<path d="M0 26 V34" stroke="var(--color-explosion-yellow)" stroke-width="2" />
			</g>
		</g>

		<!-- Surveillance camera under the roof -->
		<g>
			<rect x="74" y="70" width="6" height="9" fill="var(--color-ink)" />
			<rect
				x="76"
				y="77"
				width="17"
				height="9"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="93"
				cy="81.5"
				r="3.4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				class="fw-eye"
			/>
		</g>

		<!-- Quota board: one slot per crate, then the proxy links -->
		<g transform="translate(330 8)">
			<path d="M24 -10 V0 M116 -10 V0" stroke="var(--color-ink)" stroke-width="2" />
			<rect
				x="0"
				y="0"
				width="140"
				height="46"
				rx="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M0 9 H140" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.18" />
			{#each slots as slot (slot)}
				<rect
					x={9 + slot * 12.4}
					y="13"
					width="9"
					height="9"
					rx="1.5"
					fill={slot < delivered ? 'var(--color-explosion-yellow)' : 'var(--color-sand)'}
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				{#if slot < delivered}
					<path
						d="M{10.5 + slot * 12.4} 17.5 l2 2 l3.5 -4"
						fill="none"
						stroke="var(--color-ink)"
						stroke-width="1.6"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				{/if}
			{/each}
			<g transform="translate(9 34)">
				{#each links as link (link)}
					<rect
						x={link * 12}
						y="0"
						width="9"
						height="6"
						rx="3"
						fill={link < proxies ? 'var(--color-flag-blue)' : 'none'}
						stroke="var(--color-ink)"
						stroke-width="1.8"
					/>
				{/each}
			</g>
			<!-- A tiny crate stamp at the board's right edge -->
			<g transform="translate(116 31)">
				<rect
					width="14"
					height="10"
					rx="1"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<path d="M0 4 H14 M5 0 V10" stroke="var(--color-ink)" stroke-width="1" />
			</g>
		</g>

		<!-- Ground and the crate belt, under the tunnel mouths -->
		<rect x="0" y="188" width="480" height="22" fill="var(--color-khaki)" />
		<path d="M0 188 H480" stroke="var(--color-ink)" stroke-width="3" />
		<g>
			<rect
				x="0"
				y="194"
				width="480"
				height="10"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				class="fw-belt"
				d="M0 199 H480"
				stroke="var(--color-paper)"
				stroke-width="2"
				stroke-dasharray="8 8"
				opacity="0.6"
			/>
		</g>

		<!-- The four tunnel mouths -->
		{#each TUNNELS as cx, lane (cx)}
			{@const scanned = swept.includes(lane)}
			<g transform="translate({cx} 202)">
				<!-- lane number plate -->
				<g transform="translate(0 -62)">
					<rect
						x="-11"
						y="-9"
						width="22"
						height="16"
						rx="3"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="2.5"
					/>
					<text
						x="0"
						y="4"
						text-anchor="middle"
						font-size="11"
						font-weight="700"
						fill="var(--color-ink)"
						class="fw-numeral">{lane + 1}</text
					>
				</g>
				<!-- outer rim -->
				<path
					d="M-34 0 V-32 Q-34 -56 0 -56 Q34 -56 34 -32 V0 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<!-- the mouth -->
				<path
					d="M-26 0 V-30 Q-26 -48 0 -48 Q26 -48 26 -30 V0 Z"
					fill="url(#fw-mouth)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<path
					d="M-22 0 V-30 Q-22 -45 0 -45 Q22 -45 22 -30 V0 Z"
					fill={scanned ? 'var(--color-tie-red)' : 'var(--color-explosion-yellow)'}
					opacity={scanned ? 0.3 : 0.12}
				/>
				<!-- gate bars -->
				<g stroke="var(--color-ink)" stroke-width="2" opacity="0.75">
					<path d="M-18 0 V-36 M-6 0 V-42 M6 0 V-42 M18 0 V-36" />
				</g>
				<!-- crate waiting on the belt -->
				<g transform="translate(-10 -13)">
					<rect
						width="20"
						height="13"
						rx="1"
						fill="var(--color-mustard)"
						stroke="var(--color-ink)"
						stroke-width="2"
					/>
					<path d="M0 4 H20 M0 9 H20 M7 0 V13" stroke="var(--color-ink)" stroke-width="1" />
				</g>
				<!-- gate lamp -->
				<circle
					cx="0"
					cy="-52"
					r="3.5"
					fill={scanned ? 'var(--color-tie-red)' : 'var(--color-explosion-yellow)'}
					stroke="var(--color-ink)"
					stroke-width="2"
					class={scanned ? 'fw-lamp' : ''}
				/>
			</g>
		{/each}

		<!-- Scan beams from the censor drones -->
		{#each TUNNELS as cx, lane (cx)}
			{#if swept.includes(lane)}
				<path
					class="fw-beam"
					d="M{cx - 5} 124 L{cx - 30} 200 L{cx + 30} 200 L{cx + 5} 124 Z"
					fill="url(#fw-scan)"
				/>
			{/if}
		{/each}

		<!-- Red-eyed censor drones over the swept tunnels -->
		{#each TUNNELS as cx, lane (cx)}
			{#if swept.includes(lane)}
				<g transform="translate({cx} 118)">
					<g class="fw-drone">
						<ellipse cx="-13" cy="-4" rx="9" ry="2.4" fill="var(--color-ink)" opacity="0.25" />
						<ellipse cx="13" cy="-4" rx="9" ry="2.4" fill="var(--color-ink)" opacity="0.25" />
						<path d="M-13 -4 H-4 M4 -4 H13" stroke="var(--color-ink)" stroke-width="2.5" />
						<rect
							x="-8"
							y="-7"
							width="16"
							height="9"
							rx="3"
							fill="var(--color-banner-slate)"
							stroke="var(--color-ink)"
							stroke-width="2.5"
						/>
						<circle
							cx="0"
							cy="-2"
							r="2.6"
							fill="var(--color-tie-red)"
							stroke="var(--color-ink)"
							stroke-width="1.5"
							class="fw-eye"
						/>
						<path d="M-4 -7 V-10 M4 -7 V-10" stroke="var(--color-ink)" stroke-width="1.5" />
					</g>
				</g>
			{/if}
		{/each}

		<!-- A hot sensor line bleeds red into the paper -->
		<rect
			width="480"
			height="210"
			fill="url(#fw-heat)"
			class="fw-heat"
			style:opacity={hot ? 0.7 : 0}
			pointer-events="none"
		/>
	</svg>
</div>

<style>
	.fw-numeral {
		font-family: var(--font-display);
	}
	.fw-lantern {
		transform-origin: 0 0;
		animation: fw-sway 3.6s ease-in-out infinite alternate;
	}
	.fw-lantern-b {
		animation-delay: -1.8s;
	}
	.fw-drone {
		animation: fw-bob 1.7s ease-in-out infinite alternate;
	}
	.fw-beam {
		animation: fw-scan 1.5s ease-in-out infinite;
	}
	.fw-eye,
	.fw-blink {
		animation: fw-blink 2.2s steps(1, end) infinite;
	}
	.fw-lamp {
		animation: fw-lamp 0.9s ease-in-out infinite alternate;
	}
	.fw-belt {
		animation: fw-belt 1.2s linear infinite;
	}
	.fw-heat {
		transition: opacity 600ms ease;
	}
	@keyframes fw-sway {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}
	@keyframes fw-bob {
		from {
			transform: translateY(0);
		}
		to {
			transform: translateY(-3px);
		}
	}
	@keyframes fw-scan {
		0%,
		100% {
			opacity: 0.45;
		}
		50% {
			opacity: 0.9;
		}
	}
	@keyframes fw-blink {
		0%,
		70% {
			opacity: 1;
		}
		71%,
		100% {
			opacity: 0.25;
		}
	}
	@keyframes fw-lamp {
		from {
			opacity: 0.45;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes fw-belt {
		to {
			stroke-dashoffset: -16;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fw-lantern,
		.fw-drone,
		.fw-beam,
		.fw-eye,
		.fw-blink,
		.fw-lamp,
		.fw-belt {
			animation: none;
		}
		.fw-heat {
			transition: none;
		}
	}
</style>
