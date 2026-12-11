<!--
	The shopping cart at the bottom of the Pfand machine, seen from the front: a wire basket,
	a handle with its deposit lock and two castors. A little LED over the handle shows the
	deposit collected so far and bumps with every catch. Decorative only - the game knows just
	the cart's position along the bottom of the machine.
-->
<script lang="ts">
	let {
		score,
		reducedMotion = false
	}: {
		/** Deposit returned so far, in cents */
		score: number;
		reducedMotion?: boolean;
	} = $props();
</script>

<div class="relative w-full" class:calm={reducedMotion} aria-hidden="true">
	<span class="pfand-led">
		{#key score}
			<span class="pfand-led-digit">{score}¢</span>
		{/key}
	</span>

	<svg viewBox="0 0 64 58" class="w-full" focusable="false">
		<!-- Handle bar with the deposit lock -->
		<rect
			x="13"
			y="2"
			width="38"
			height="4"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M 18 6 L 10 13 M 46 6 L 54 13"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<circle
			cx="32"
			cy="8"
			r="2.8"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<circle cx="32" cy="7.4" r="0.8" fill="var(--color-ink)" />

		<!-- Basket rim and wire body -->
		<rect
			x="6"
			y="10"
			width="52"
			height="5.5"
			rx="2.2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path
			d="M 8.5 15.5 L 55.5 15.5 L 50.5 44 L 13.5 44 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path d="M 11 17 L 53 17 L 49 42 L 15 42 Z" fill="var(--color-stage)" opacity="0.28" />
		<g stroke="var(--color-ink)" stroke-width="1.3" opacity="0.55">
			<line x1="18" y1="17" x2="16.5" y2="42" />
			<line x1="26" y1="17" x2="25.2" y2="42" />
			<line x1="38" y1="17" x2="38.8" y2="42" />
			<line x1="46" y1="17" x2="47.5" y2="42" />
			<line x1="10" y1="29.5" x2="54" y2="29.5" />
		</g>
		<path
			d="M 13 18 L 18 18 L 15 40"
			fill="none"
			stroke="#fff"
			stroke-opacity="0.5"
			stroke-width="2"
			stroke-linecap="round"
		/>

		<!-- Castors -->
		<path d="M 20 44 L 19 47.5 M 44 44 L 45 47.5" stroke="var(--color-ink)" stroke-width="2.2" />
		<circle cx="18.5" cy="51" r="5" fill="var(--color-ink)" />
		<circle cx="18.5" cy="51" r="2" fill="var(--color-paper)" />
		<circle cx="45.5" cy="51" r="5" fill="var(--color-ink)" />
		<circle cx="45.5" cy="51" r="2" fill="var(--color-paper)" />
	</svg>
</div>

<style>
	.pfand-led {
		position: absolute;
		bottom: calc(100% - 1px);
		left: 50%;
		z-index: 2;
		translate: -50% 0;
		display: inline-flex;
		padding: 1px 5px 2px;
		border: 2px solid var(--color-ink);
		border-radius: 5px 3px 6px 3px;
		background: var(--color-stage);
		color: var(--color-explosion-yellow);
		font-family: var(--font-display);
		font-size: 0.65rem;
		font-weight: 800;
		line-height: 1;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
		box-shadow: 1px 1px 0 var(--color-ink);
	}

	.pfand-led-digit {
		animation: pfand-led-bump 320ms ease-out;
	}

	@keyframes pfand-led-bump {
		0% {
			scale: 1;
		}
		40% {
			scale: 1.22;
			color: #fff6c9;
		}
		100% {
			scale: 1;
		}
	}

	.calm .pfand-led-digit {
		animation: none;
	}
</style>
