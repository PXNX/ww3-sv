<!--
	The Pfand bottle-return machine around the playing bottles, in two layers. Behind them: the
	supermarket aisle (stocked shelves, price tags, fluorescent tubes) seen through the tinted
	back glass, with a recycling watermark, the machine's bottle pictograms, the payout tray and
	the conveyor the cart rides on. In front of them: the intake chute with its rubber flaps,
	spinning rollers and the red scanner beam, the glass rails down the sides and the diagonal
	reflections of the front glass. A counter over the chute tallies the returned bottles with a
	coin dropping in on every catch. Purely decorative: it never takes pointer events, and the
	two layers leave the bottles in between.
-->
<script lang="ts">
	import { AISLE_TONES, TRAY_COINS, aisleDecor } from '#lib/game/pfand/decor.js';

	let {
		reducedMotion = false,
		caught = 0
	}: {
		reducedMotion?: boolean;
		/** Bottles returned so far, shown on the counter over the chute */
		caught?: number;
	} = $props();

	const aisle = aisleDecor();
	const counter = $derived(String(caught).padStart(2, '0'));
	const rivets = [22, 40, 58, 76, 94];
	const bumpers = [30, 66, 96];
	const conveyorRollers = [8, 20, 32, 44, 56, 68, 80, 92];
</script>

{#snippet roller(x: number)}
	<g transform="translate({x} 5.6)">
		<g class="pfand-roller">
			<circle r="3.1" fill="#cfd8e3" stroke="var(--color-ink)" stroke-width="0.7" />
			<line
				x1="-2.4"
				x2="2.4"
				y1="0"
				y2="0"
				stroke="var(--color-ink)"
				stroke-width="0.5"
				opacity="0.6"
			/>
			<line
				x1="0"
				x2="0"
				y1="-2.4"
				y2="2.4"
				stroke="var(--color-ink)"
				stroke-width="0.5"
				opacity="0.6"
			/>
			<circle
				r="0.9"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="0.4"
			/>
		</g>
	</g>
{/snippet}

<div class="pointer-events-none absolute inset-0" class:calm={reducedMotion} aria-hidden="true">
	<!-- Behind the bottles: the aisle and the back glass -->
	<svg
		class="absolute inset-0 z-0 size-full"
		viewBox="0 0 100 120"
		preserveAspectRatio="none"
		focusable="false"
	>
		<rect width="100" height="120" fill="var(--color-sand)" />
		<rect y="104" width="100" height="16" fill="var(--color-banner-slate)" opacity="0.22" />
		<line
			x1="0"
			x2="100"
			y1="104"
			y2="104"
			stroke="var(--color-ink)"
			stroke-width="0.5"
			opacity="0.25"
		/>
		<g stroke="#ffffff" stroke-width="0.25" opacity="0.1">
			{#each [10, 20, 30, 40, 50, 60, 70, 80, 90] as x (x)}
				<line x1={x} x2={x} y1="104" y2="120" />
			{/each}
		</g>

		{#each aisle.shelves as shelf, row (row)}
			<g opacity="0.55">
				{#each shelf.items as item, index (index)}
					{#if item.kind === 'bottle'}
						<rect
							x={item.x + item.width * 0.32}
							y={shelf.y + 9 - item.height - 1.6}
							width={item.width * 0.36}
							height="2"
							rx="0.5"
							fill={AISLE_TONES[item.tone]}
							stroke="var(--color-ink)"
							stroke-width="0.15"
							stroke-opacity="0.5"
						/>
						<rect
							x={item.x}
							y={shelf.y + 9 - item.height}
							width={item.width}
							height={item.height}
							rx={item.width * 0.25}
							fill={AISLE_TONES[item.tone]}
							stroke="var(--color-ink)"
							stroke-width="0.15"
							stroke-opacity="0.5"
						/>
						<rect
							x={item.x}
							y={shelf.y + 8 - item.height * 0.45}
							width={item.width}
							height={item.height * 0.3}
							fill="#ffffff"
							opacity="0.45"
						/>
					{:else if item.kind === 'box'}
						<rect
							x={item.x}
							y={shelf.y + 9 - item.height}
							width={item.width}
							height={item.height}
							rx="0.4"
							fill={AISLE_TONES[item.tone]}
							stroke="var(--color-ink)"
							stroke-width="0.15"
							stroke-opacity="0.5"
						/>
						<rect
							x={item.x + 0.4}
							y={shelf.y + 9 - item.height * 0.55}
							width={item.width - 0.8}
							height="0.8"
							fill="#ffffff"
							opacity="0.5"
						/>
					{:else}
						<rect
							x={item.x}
							y={shelf.y + 9 - item.height}
							width={item.width}
							height={item.height}
							rx={item.width * 0.4}
							fill={AISLE_TONES[item.tone]}
							stroke="var(--color-ink)"
							stroke-width="0.15"
							stroke-opacity="0.5"
						/>
						<ellipse
							cx={item.x + item.width / 2}
							cy={shelf.y + 9 - item.height}
							rx={item.width / 2}
							ry="0.6"
							fill="#d8dde2"
						/>
					{/if}
				{/each}
			</g>
			<rect x="0" y={shelf.y + 9} width="100" height="1.5" fill="var(--color-ink)" opacity="0.35" />
			<rect x="0" y={shelf.y + 10.5} width="100" height="0.7" fill="#ffffff" opacity="0.18" />
			<g transform="translate({shelf.tag.x} {shelf.y + 11.2})">
				<rect
					x="-2.2"
					y="0"
					width="4.4"
					height="2.6"
					rx="0.3"
					fill="#f4efe0"
					stroke="var(--color-ink)"
					stroke-width="0.2"
				/>
				<rect x="-1.6" y="0.7" width="3.2" height="0.5" fill={AISLE_TONES[shelf.tag.tone]} />
				<rect x="-1.6" y="1.6" width="2" height="0.4" fill="var(--color-ink)" opacity="0.5" />
			</g>
		{/each}

		<!-- The machine's tinted glass back panel -->
		<rect x="2.4" y="11" width="95.2" height="106" fill="#22384f" opacity="0.42" />

		<!-- Fluorescent tubes: the aisle's ceiling lights, seen through the glass -->
		{#each aisle.lamps as lamp, index (index)}
			<g class="pfand-lamp" style="animation-delay: {lamp.phase}s">
				<line
					x1={lamp.x + lamp.width / 2}
					x2={lamp.x + lamp.width / 2}
					y1="11"
					y2="13"
					stroke="var(--color-ink)"
					stroke-width="0.25"
					opacity="0.4"
				/>
				<rect x={lamp.x} y="13" width={lamp.width} height="1.4" rx="0.7" fill="#fff6c9" />
				<rect
					x={lamp.x - 1}
					y="14.4"
					width={lamp.width + 2}
					height="6"
					fill="#fff6c9"
					opacity="0.12"
				/>
			</g>
		{/each}

		<!-- A big recycling watermark on the back glass -->
		<g
			transform="translate(50 58)"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.1"
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity="0.1"
		>
			<path d="M 0 -18 A 18 18 0 0 1 15.6 9" />
			<path d="M 15.6 9 l -1.4 -6.2 M 15.6 9 l 6.2 -2.4" />
			<path d="M 15.6 9 A 18 18 0 0 1 -15.6 9" />
			<path d="M -15.6 9 l 6.2 -1.4 M -15.6 9 l -2.4 6.2" />
			<path d="M -15.6 9 A 18 18 0 0 1 0 -18" />
			<path d="M 0 -18 l 2.4 6.2 M 0 -18 l -6.2 1.4" />
		</g>

		<!-- Three bottle pictograms on a plate, the machine's own sign -->
		<g transform="translate(50 26)" opacity="0.4">
			<rect
				x="-15"
				y="-6"
				width="30"
				height="12"
				rx="2"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="0.6"
				stroke-dasharray="2 1.4"
			/>
			{#each [-8, 0, 8] as x (x)}
				<g transform="translate({x} 0)">
					<rect
						x="-2"
						y="-2.4"
						width="4"
						height="7"
						rx="1.4"
						fill="var(--color-paper)"
						opacity="0.65"
					/>
					<rect
						x="-1.1"
						y="-4.4"
						width="2.2"
						height="2.2"
						rx="0.6"
						fill="var(--color-paper)"
						opacity="0.65"
					/>
					<rect x="-1.6" y="-5.6" width="3.2" height="1.3" rx="0.5" fill="var(--color-mustard)" />
				</g>
			{/each}
		</g>

		<!-- Payout tray with the coins from earlier returns -->
		<g transform="translate(4 100.6)">
			<rect
				x="0"
				y="2.4"
				width="13"
				height="4.4"
				rx="1.6"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
			<rect x="0.8" y="2.9" width="11.4" height="1" rx="0.5" fill="#ffffff" opacity="0.25" />
			{#each TRAY_COINS as coin (coin.x)}
				<circle
					cx={coin.x}
					cy={coin.y}
					r={coin.r}
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="0.35"
				/>
				<circle cx={coin.x} cy={coin.y} r={coin.r * 0.45} fill="#ffffff" opacity="0.35" />
			{/each}
		</g>

		<!-- The conveyor along the bottom, under the cart -->
		<g>
			<rect x="0" y="106.6" width="100" height="13.4" fill="var(--color-stage)" />
			<rect
				x="0"
				y="106.6"
				width="100"
				height="1.6"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="0.5"
			/>
			<rect
				x="2"
				y="109"
				width="96"
				height="5"
				fill="#26364a"
				stroke="var(--color-ink)"
				stroke-width="0.5"
			/>
			<line
				class="pfand-belt"
				x1="3"
				x2="97"
				y1="111.5"
				y2="111.5"
				stroke="#5d7fa3"
				stroke-width="1"
				stroke-dasharray="3 3"
			/>
			{#each conveyorRollers as x (x)}
				<g class="pfand-roller" style="animation-duration: 1.9s">
					<circle
						cx={x}
						cy={116.6}
						r="1.45"
						fill="#cfd8e3"
						stroke="var(--color-ink)"
						stroke-width="0.4"
					/>
					<line
						x1={x - 1.1}
						x2={x + 1.1}
						y1="116.6"
						y2="116.6"
						stroke="var(--color-ink)"
						stroke-width="0.4"
					/>
				</g>
			{/each}
			<rect x="0" y="118.8" width="100" height="1.2" fill="var(--color-ink)" opacity="0.5" />
		</g>
	</svg>

	<!-- In front of the bottles: the chute, the rails, the conveyor and the front glass -->
	<svg
		class="absolute inset-0 z-20 size-full"
		viewBox="0 0 100 120"
		preserveAspectRatio="none"
		focusable="false"
	>
		<!-- The intake chute across the top: metal, rubber flaps, rollers and the scanner -->
		<g>
			<rect width="100" height="11" fill="var(--color-banner-slate)" />
			<rect y="0.5" width="100" height="0.9" fill="#ffffff" opacity="0.22" />
			<rect y="10.2" width="100" height="1.1" fill="var(--color-ink)" opacity="0.7" />
			<rect y="9.2" width="100" height="0.5" fill="#ffffff" opacity="0.12" />

			<!-- The mouth: a funnel with three rubber flaps -->
			<path
				d="M 33 0 L 67 0 L 61 9.8 L 39 9.8 Z"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path d="M 36 1 L 64 1 L 59 8.8 L 41 8.8 Z" fill="#0a111d" />
			<g fill="#33475c" stroke="var(--color-ink)" stroke-width="0.5">
				<rect x="41.4" y="0.8" width="4.6" height="7.8" rx="1" />
				<rect x="47.7" y="0.8" width="4.6" height="7.8" rx="1" />
				<rect x="54" y="0.8" width="4.6" height="7.8" rx="1" />
			</g>
			<g stroke="#ffffff" stroke-width="0.4" opacity="0.25">
				<line x1="43" x2="43" y1="2" y2="7.6" />
				<line x1="49.3" x2="49.3" y1="2" y2="7.6" />
				<line x1="55.6" x2="55.6" y1="2" y2="7.6" />
			</g>

			<!-- The scanner window over the mouth -->
			<rect
				x="44"
				y="2"
				width="12"
				height="2.2"
				rx="1"
				fill="#0b1220"
				stroke="var(--color-ink)"
				stroke-width="0.4"
			/>
			<circle cx="46" cy="3.1" r="0.5" fill="var(--color-tie-red)" class="pfand-lamp" />

			{@render roller(25)}
			{@render roller(75)}

			<!-- Hazard sticker and a barcode sticker -->
			<g transform="translate(8 4.6)">
				<path
					d="M 0 -3 L 3.6 2.6 L -3.6 2.6 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.5"
					stroke-linejoin="round"
				/>
				<line
					x1="0"
					x2="0"
					y1="-1.2"
					y2="0.8"
					stroke="var(--color-ink)"
					stroke-width="0.6"
					stroke-linecap="round"
				/>
				<circle cx="0" cy="1.8" r="0.35" fill="var(--color-ink)" />
			</g>
			<g transform="translate(12.5 2.6)">
				<rect
					width="9"
					height="5.2"
					rx="0.5"
					fill="#f4efe0"
					stroke="var(--color-ink)"
					stroke-width="0.3"
				/>
				<g stroke="#111111">
					{#each [0.9, 1.7, 2.6, 3.2, 4.1, 5.1, 5.8, 6.7, 7.5] as bar, index (bar)}
						<line x1={bar} x2={bar} y1="0.8" y2="4" stroke-width={index % 3 === 0 ? 0.45 : 0.25} />
					{/each}
				</g>
			</g>
			<circle cx="31.5" cy="5.5" r="0.45" fill="var(--color-ink)" opacity="0.5" />
			<circle cx="68.5" cy="5.5" r="0.45" fill="var(--color-ink)" opacity="0.5" />
		</g>

		<!-- Glass rails down both sides, with rivets and rubber bumpers -->
		{#each [0, 1] as side (side)}
			<g transform={side === 0 ? undefined : 'translate(100 0) scale(-1 1)'}>
				<rect x="0" y="11" width="2.2" height="96" fill="var(--color-banner-slate)" />
				<rect x="2.2" y="11" width="0.5" height="96" fill="#ffffff" opacity="0.4" />
				<line x1="0" x2="2.7" y1="11" y2="11" stroke="var(--color-ink)" stroke-width="0.7" />
				{#each rivets as y (y)}
					<circle cx="1.1" cy={y} r="0.45" fill="var(--color-ink)" opacity="0.6" />
				{/each}
				{#each bumpers as y (y)}
					<rect
						x="1.4"
						{y}
						width="1.7"
						height="9"
						rx="0.8"
						fill="#33475c"
						stroke="var(--color-ink)"
						stroke-width="0.3"
					/>
				{/each}
			</g>
		{/each}

		<!-- The glass front: diagonal reflections and a soft edge -->
		<g fill="#ffffff" opacity="0.06">
			<path d="M 9 11 L 20 11 L 6 107 L 3 107 Z" />
			<path d="M 23 11 L 27 11 L 13 107 L 9 107 Z" />
			<path d="M 91 11 L 95 11 L 83 107 L 79 107 Z" />
		</g>
		<rect
			x="2.4"
			y="11"
			width="95.2"
			height="106"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="0.4"
			opacity="0.25"
		/>
	</svg>

	<!-- The red scanner beam sweeping across the mouth -->
	<span class="pfand-scan-beam"></span>

	<!-- The counter over the chute: returned bottles and a coin dropping in -->
	<span class="pfand-counter">
		<span class="pfand-counter-coin"></span>
		<span class="pfand-counter-digits">{counter}</span>
		{#if caught > 0}
			{#key caught}
				<span class="pfand-coin-pop">€</span>
			{/key}
		{/if}
	</span>
</div>

<style>
	.pfand-roller {
		transform-box: fill-box;
		transform-origin: center;
		animation: pfand-roll 2.6s linear infinite;
	}

	@keyframes pfand-roll {
		to {
			transform: rotate(360deg);
		}
	}

	.pfand-belt {
		animation: pfand-belt 1.1s linear infinite;
	}

	@keyframes pfand-belt {
		to {
			stroke-dashoffset: -12;
		}
	}

	.pfand-lamp {
		animation: pfand-flicker 8s steps(1) infinite;
	}

	@keyframes pfand-flicker {
		0%,
		100% {
			opacity: 1;
		}
		3% {
			opacity: 0.45;
		}
		5% {
			opacity: 1;
		}
		7% {
			opacity: 0.6;
		}
		9% {
			opacity: 1;
		}
		56% {
			opacity: 1;
		}
		58% {
			opacity: 0.5;
		}
		60% {
			opacity: 1;
		}
	}

	.pfand-scan-beam {
		position: absolute;
		top: 3.2%;
		left: 33%;
		z-index: 20;
		width: 12%;
		height: 2.4%;
		background: linear-gradient(
			90deg,
			transparent,
			color-mix(in srgb, var(--color-tie-red) 70%, transparent) 45%,
			#ffd9dd 55%,
			transparent
		);
		opacity: 0.8;
		animation: pfand-scan 3.6s ease-in-out infinite;
	}

	@keyframes pfand-scan {
		0% {
			translate: -90% 0;
			opacity: 0;
		}
		12% {
			opacity: 0.85;
		}
		88% {
			opacity: 0.85;
		}
		100% {
			translate: 300% 0;
			opacity: 0;
		}
	}

	.pfand-counter {
		position: absolute;
		top: 1%;
		right: 1.6%;
		z-index: 20;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 1px 4px 2px;
		border: 2px solid var(--color-ink);
		border-radius: 4px 2px 5px 2px;
		background: var(--color-stage);
		color: var(--color-explosion-yellow);
		font-family: var(--font-display);
		font-size: 0.6rem;
		font-weight: 800;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		box-shadow: 1px 1px 0 var(--color-ink);
	}

	.pfand-counter-coin {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 999px;
		border: 1px solid var(--color-ink);
		background: var(--color-mustard);
	}

	.pfand-counter-digits {
		letter-spacing: 0.06em;
	}

	.pfand-coin-pop {
		position: absolute;
		top: -0.55rem;
		right: 0.25rem;
		color: var(--color-explosion-yellow);
		font-size: 0.55rem;
		text-shadow: 0 0 3px color-mix(in srgb, var(--color-explosion-yellow) 70%, transparent);
		animation: pfand-coin-drop 520ms ease-in forwards;
	}

	@keyframes pfand-coin-drop {
		0% {
			opacity: 0;
			translate: 0 -6px;
			scale: 0.5;
		}
		30% {
			opacity: 1;
			scale: 1.1;
		}
		100% {
			opacity: 0;
			translate: 0 8px;
			scale: 0.8;
		}
	}

	.calm .pfand-roller,
	.calm .pfand-belt,
	.calm .pfand-lamp,
	.calm .pfand-scan-beam,
	.calm .pfand-coin-pop {
		animation: none;
	}

	.calm .pfand-scan-beam {
		opacity: 0.25;
	}

	.calm .pfand-coin-pop {
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.pfand-roller,
		.pfand-belt,
		.pfand-lamp,
		.pfand-scan-beam,
		.pfand-coin-pop {
			animation: none;
		}

		.pfand-scan-beam {
			opacity: 0.25;
		}

		.pfand-coin-pop {
			opacity: 0;
		}
	}
</style>
