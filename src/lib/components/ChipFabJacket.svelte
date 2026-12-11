<!--
	Jensen Huang of Novideo as a HUD reaction: a satirical tech-boss cartoon in a black leather jacket
	with three poses (cheers, neutral, sulks). All three images are in the page at once, so changing the
	pose never waits for a download; only the current one is shown. Around the portrait sit purely
	decorative accents that follow the pose: sparks when he cheers, a little rain when he sulks.
-->
<script lang="ts">
	import { JACKET_POSES, jacketFile, type JacketPose } from '#lib/game/chipfab/jacket.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cameoAsset } from '#lib/theme/cameos.js';

	let { pose, class: className = '' }: { pose: JacketPose; class?: string } = $props();

	const alt: Record<JacketPose, () => string> = {
		cheers: m.chipfab_jacket_alt_cheers,
		neutral: m.chipfab_jacket_alt_neutral,
		sulks: m.chipfab_jacket_alt_sulks
	};
</script>

<div class="jacket relative {className}" data-pose={pose}>
	<span class="halo" aria-hidden="true"></span>
	{#each JACKET_POSES as option (option)}
		<img
			src={cameoAsset(jacketFile(option))}
			alt={option === pose ? alt[option]() : ''}
			aria-hidden={option === pose ? undefined : 'true'}
			class="pose-img size-full rounded-[10px_6px_9px_7px] border-2 border-ink object-cover"
			class:hidden={option !== pose}
			draggable="false"
		/>
	{/each}

	{#if pose === 'cheers'}
		<span class="accent spark-a" aria-hidden="true">✦</span>
		<span class="accent spark-b" aria-hidden="true">✦</span>
		<span class="accent spark-c" aria-hidden="true">✦</span>
	{:else if pose === 'sulks'}
		<span class="accent drop-a" aria-hidden="true"></span>
		<span class="accent drop-b" aria-hidden="true"></span>
		<span class="accent storm" aria-hidden="true"></span>
	{:else}
		<span class="accent thought" aria-hidden="true">
			<span></span>
			<span></span>
			<span></span>
		</span>
	{/if}
</div>

<style>
	.jacket {
		isolation: isolate;
	}

	.halo {
		position: absolute;
		inset: -14%;
		z-index: 0;
		border-radius: 999px;
		opacity: 0.75;
		filter: blur(7px);
		pointer-events: none;
	}

	.jacket[data-pose='cheers'] .halo {
		background: radial-gradient(circle, rgb(245 200 58 / 0.85), transparent 70%);
	}

	.jacket[data-pose='neutral'] .halo {
		background: radial-gradient(circle, rgb(174 180 190 / 0.55), transparent 70%);
	}

	.jacket[data-pose='sulks'] .halo {
		background: radial-gradient(circle, rgb(79 168 216 / 0.6), transparent 70%);
	}

	.pose-img {
		position: relative;
		z-index: 1;
		animation: boss-bob 3.6s ease-in-out infinite;
	}

	.accent {
		position: absolute;
		z-index: 2;
		pointer-events: none;
	}

	.spark-a,
	.spark-b,
	.spark-c {
		color: var(--color-explosion-yellow);
		font-size: 0.7rem;
		line-height: 1;
		text-shadow: 0 0 3px rgb(17 17 17 / 0.35);
		animation: sparkle 1.5s ease-in-out infinite;
	}

	.spark-a {
		top: -4%;
		right: 8%;
	}

	.spark-b {
		bottom: 12%;
		left: -8%;
		font-size: 0.5rem;
		animation-delay: -0.5s;
	}

	.spark-c {
		top: 26%;
		left: -10%;
		font-size: 0.45rem;
		animation-delay: -1s;
	}

	.drop-a,
	.drop-b {
		width: 0.22rem;
		height: 0.34rem;
		border-radius: 60% 60% 60% 60% / 40% 40% 70% 70%;
		background: var(--color-flag-blue);
		animation: drip 2.2s ease-in infinite;
	}

	.drop-a {
		top: -3%;
		left: 22%;
	}

	.drop-b {
		top: -6%;
		right: 26%;
		animation-delay: -1.1s;
	}

	.storm {
		top: -10%;
		right: 8%;
		left: 8%;
		height: 0.5rem;
		border-radius: 999px;
		background:
			radial-gradient(circle at 20% 60%, var(--color-banner-slate) 0 35%, transparent 36%),
			radial-gradient(circle at 50% 40%, var(--color-banner-slate) 0 45%, transparent 46%),
			radial-gradient(circle at 80% 60%, var(--color-banner-slate) 0 35%, transparent 36%);
		opacity: 0.8;
	}

	.thought {
		top: -8%;
		right: -10%;
		display: flex;
		gap: 0.12rem;
		align-items: flex-end;
		padding: 0.14rem 0.26rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-paper);
	}

	.thought span {
		width: 0.14rem;
		height: 0.14rem;
		border-radius: 999px;
		background: var(--color-ink);
		opacity: 0.55;
		animation: think 1.8s ease-in-out infinite;
	}

	.thought span:nth-child(2) {
		animation-delay: -0.3s;
	}

	.thought span:nth-child(3) {
		animation-delay: -0.6s;
	}

	@keyframes boss-bob {
		0%,
		100% {
			transform: translateY(0) rotate(0);
		}
		50% {
			transform: translateY(-0.18rem) rotate(-1deg);
		}
	}

	@keyframes sparkle {
		0%,
		100% {
			opacity: 0.35;
			transform: scale(0.8) rotate(0);
		}
		50% {
			opacity: 1;
			transform: scale(1.15) rotate(18deg);
		}
	}

	@keyframes drip {
		0% {
			opacity: 0;
			transform: translateY(0);
		}
		30% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(1.1rem);
		}
	}

	@keyframes think {
		0%,
		100% {
			opacity: 0.3;
			transform: translateY(0);
		}
		50% {
			opacity: 0.9;
			transform: translateY(-0.1rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pose-img,
		.spark-a,
		.spark-b,
		.spark-c,
		.drop-a,
		.drop-b,
		.thought span {
			animation: none;
		}
	}
</style>
