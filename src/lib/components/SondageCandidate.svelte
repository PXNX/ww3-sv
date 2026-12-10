<!--
	La Candidate at her rally podium: the rival bloc's leader, an original caricature with a copper
	hair swoosh, round glasses and a navy sash, drawn as a full figure behind a campaign podium and
	a microphone. Her face follows the poll mood (smug when she leads, deflated when she trails),
	and while she is picking her rally the thought dots bounce (skipped for reduced motion).
-->
<script lang="ts">
	import type { CandidateMood } from '#lib/game/sondage/candidate.js';

	let {
		pose,
		name,
		alt,
		quote,
		thinking = false
	}: {
		pose: CandidateMood;
		name: string;
		alt: string;
		quote: string;
		/** True while she is counting votes before her rally */
		thinking?: boolean;
	} = $props();

	const smug = $derived(pose === 'smug');
	const defeated = $derived(pose === 'defeated');
</script>

<figure
	class="candidate relative flex min-w-0 items-stretch gap-2 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-1.5 shadow-[3px_3px_0_var(--color-ink)]"
	class:thinking
>
	<span class="rally-rays absolute inset-0" aria-hidden="true"></span>
	<span class="star absolute top-1 left-1/2 h-2.5 w-2.5" aria-hidden="true"></span>
	<span class="star absolute top-6 right-2 h-1.5 w-1.5 opacity-70" aria-hidden="true"></span>
	<span class="star absolute bottom-5 left-1 h-1.5 w-1.5 opacity-60" aria-hidden="true"></span>

	<div class="relative w-24 shrink-0 self-end sm:w-28">
		<svg viewBox="0 0 120 124" class="w-full" role="img" aria-label={alt}>
			<g stroke="#111111" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
				<!-- Rally arch behind her -->
				<path d="M8 124 V58 A52 52 0 0 1 112 58 V124 Z" fill="#E3EDF6" />
				<path
					d="M8 124 V58 A52 52 0 0 1 112 58 V124 Z"
					fill="none"
					stroke-dasharray="2 7"
					stroke-width="2"
					opacity="0.5"
				/>

				<!-- Bunting across the arch -->
				<path d="M14 24 Q60 42 106 24" fill="none" stroke-width="2" />
				{#each [18, 36, 54, 72, 90] as x, i (x)}
					<path
						d="M{x} {26 + Math.round(Math.sin(((x - 14) / 92) * Math.PI) * 10)} l5 12 l5 -12 z"
						fill={i % 2 === 0 ? '#E5484D' : '#1F3A6E'}
						stroke-width="2"
					/>
				{/each}

				<!-- Arms first, so the body sits over the shoulders -->
				{#if smug}
					<path d="M84 90 Q96 84 99 70" fill="none" />
					<circle cx="100" cy="66" r="4.5" fill="#F6C9A0" />
					<path d="M36 90 Q32 95 33 97" fill="none" />
				{:else if defeated}
					<path d="M38 88 Q31 96 33 101" fill="none" />
					<path d="M82 88 Q89 96 87 101" fill="none" />
				{:else}
					<path d="M36 90 Q33 94 34 97" fill="none" />
					<path d="M84 90 Q87 94 86 97" fill="none" />
				{/if}

				<!-- Blazer and navy sash -->
				<path d="M34 96 Q34 72 60 68 Q86 72 86 96 Z" fill="#E8E1BC" />
				<path d="M38 96 L52 70 H68 L82 96 Z" fill="#1F3A6E" />
				<path
					d="M60 74 l2.6 5.3 5.9 0.9 -4.3 4.1 1 5.8 -5.2 -2.7 -5.2 2.7 1 -5.8 -4.3 -4.1 5.9 -0.9 z"
					fill="#F5C83A"
					stroke-width="2"
				/>
				<path d="M52 68 L60 78 L68 68" fill="#FFFFFF" stroke-width="2" />

				<!-- Neck and head -->
				<path d="M53 56 L67 56 L68 65 Q60 69 52 65 Z" fill="#F6C9A0" />
				<ellipse cx="43.5" cy="40" rx="3" ry="5" fill="#F6C9A0" />
				<ellipse cx="76.5" cy="40" rx="3" ry="5" fill="#F6C9A0" />
				<path d="M44 38 Q44 20 60 20 Q76 20 76 38 Q76 50 60 58 Q44 50 44 38 Z" fill="#F6C9A0" />

				<!-- Copper hair swoosh -->
				<path
					d="M43 40 Q37 16 64 12 Q82 10 84 28 Q85 36 80 42 Q78 30 66 27 Q52 24 46 34 Q44 38 43 40 Z"
					fill="#B5522B"
				/>
				<path
					d="M55 17 Q64 14 72 17"
					fill="none"
					stroke="#FFFFFF"
					stroke-opacity="0.4"
					stroke-width="2.5"
				/>

				<!-- Round glasses -->
				<circle cx="52" cy="40" r="7" fill="#FFFFFF" fill-opacity="0.85" stroke-width="2.5" />
				<circle cx="68" cy="40" r="7" fill="#FFFFFF" fill-opacity="0.85" stroke-width="2.5" />
				<path d="M59 40 H61" fill="none" stroke-width="2.5" />

				<!-- Brows, pupils and mouth follow the mood -->
				{#if smug}
					<path d="M46 32 Q51 29 56 32" fill="none" stroke-width="2.5" />
					<path d="M64 29 Q69 27 74 30" fill="none" stroke-width="2.5" />
					<circle cx="52" cy="38.5" r="2" fill="#111111" stroke="none" />
					<circle cx="68" cy="38.5" r="2" fill="#111111" stroke="none" />
					<path d="M54 52 Q61 56 67 50" fill="none" stroke-width="2.5" />
				{:else if defeated}
					<path d="M46 33 Q51 36 56 33" fill="none" stroke-width="2.5" />
					<path d="M64 33 Q69 36 74 33" fill="none" stroke-width="2.5" />
					<circle cx="52" cy="42" r="2" fill="#111111" stroke="none" />
					<circle cx="68" cy="42" r="2" fill="#111111" stroke="none" />
					<path d="M54 53 Q60 49 66 53" fill="none" stroke-width="2.5" />
					<path d="M80 31 Q83 35 80 38 Q77 35 80 31 Z" fill="#BFE6FF" stroke-width="1.5" />
				{:else}
					<path d="M46 33 Q51 30 56 33" fill="none" stroke-width="2.5" />
					<path d="M64 33 Q69 30 74 33" fill="none" stroke-width="2.5" />
					<circle cx="52" cy="40" r="2" fill="#111111" stroke="none" />
					<circle cx="68" cy="40" r="2" fill="#111111" stroke="none" />
					<path d="M54 52 Q60 56 66 52" fill="none" stroke-width="2.5" />
				{/if}

				<!-- Nose -->
				<path d="M60 43 Q56 49 61 50" fill="none" stroke-width="2.5" />

				<!-- Podium in front of her -->
				<path d="M26 124 L32 96 H88 L94 124 Z" fill="#E5484D" />
				<path d="M32 96 H88" />
				<path d="M38 103 H82 V117 H38 Z" fill="#F3E9C3" stroke-width="2.5" />
				<path
					d="M60 106 l1.8 3.6 4 0.6 -2.9 2.8 0.7 4 -3.6 -1.9 -3.6 1.9 0.7 -4 -2.9 -2.8 4 -0.6 z"
					fill="#1F3A6E"
					stroke-width="1.5"
				/>

				<!-- Microphone on the podium -->
				<path d="M60 96 V76" fill="none" />
				<ellipse cx="60" cy="72" rx="4" ry="6" fill="#111111" />
				<path d="M57 70 Q59 67 62 69" fill="none" stroke="#FFFFFF" stroke-width="1.5" />
			</g>
		</svg>
	</div>

	<figcaption class="relative flex min-w-0 flex-col justify-center gap-1 py-0.5">
		<span
			class="inline-flex w-fit max-w-full items-center gap-1 rounded-full border-2 border-ink bg-banner-slate px-1.5 py-0.5 font-display text-[0.7rem] leading-none font-bold text-paper sm:text-xs"
		>
			<span
				class="cockade grid size-2.5 shrink-0 place-items-center rounded-full"
				aria-hidden="true"
			></span>
			<span dir="auto" class="min-w-0 truncate">{name}</span>
		</span>
		<span
			dir="auto"
			class="bubble relative rounded-[10px_6px_12px_7px] border-2 border-ink bg-paper px-2 py-1 text-xs leading-tight font-semibold sm:text-sm"
		>
			{quote}
		</span>
		{#if thinking}
			<span class="think-dots flex items-center gap-1 ps-1 text-ink" aria-hidden="true">
				<span class="size-1.5 rounded-full bg-ink"></span>
				<span class="size-1.5 rounded-full bg-ink"></span>
				<span class="size-1.5 rounded-full bg-ink"></span>
			</span>
		{/if}
	</figcaption>
</figure>

<style>
	.candidate {
		isolation: isolate;
	}

	.rally-rays {
		z-index: -1;
		background:
			repeating-conic-gradient(
				from -90deg at 18% 100%,
				rgb(245 200 58 / 0.16) 0deg 9deg,
				transparent 9deg 18deg
			),
			linear-gradient(180deg, transparent 55%, rgb(229 72 77 / 0.08));
	}

	.star {
		z-index: -1;
		background: var(--color-mustard);
		clip-path: polygon(
			50% 0%,
			61% 35%,
			98% 35%,
			68% 57%,
			79% 91%,
			50% 70%,
			21% 91%,
			32% 57%,
			2% 35%,
			39% 35%
		);
	}

	.cockade {
		border: 1px solid var(--color-ink);
		background: conic-gradient(#1f3a6e 0 33%, #ffffff 33% 66%, #e5484d 66% 100%);
	}

	.bubble::before {
		content: '';
		position: absolute;
		top: 40%;
		inset-inline-start: -6px;
		width: 8px;
		height: 8px;
		background: var(--color-paper);
		border-bottom: 2px solid var(--color-ink);
		border-inline-start: 2px solid var(--color-ink);
		transform: rotate(45deg);
	}

	.thinking .think-dots span {
		animation: think 900ms ease-in-out infinite;
	}

	.thinking .think-dots span:nth-child(2) {
		animation-delay: 140ms;
	}

	.thinking .think-dots span:nth-child(3) {
		animation-delay: 280ms;
	}

	@keyframes think {
		0%,
		100% {
			translate: 0 0;
			opacity: 0.5;
		}
		50% {
			translate: 0 -3px;
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.thinking .think-dots span {
			animation: none;
		}
	}
</style>
