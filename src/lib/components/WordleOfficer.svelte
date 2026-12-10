<!--
	The customs officer at the Wordle desk: a small flat cartoon bust with a peaked cap whose face
	changes with the game (worried on a miss, pleased on a hit, delighted on a win, defeated on a
	loss). Purely decorative - the board and the result sheet carry the meaning - so it is hidden
	from screen readers. The reaction animation restarts through a keyed SVG whenever the mood
	changes, and everything is dropped under prefers-reduced-motion.
-->
<script lang="ts">
	import type { OfficerMood } from '#lib/game/wordle/desk.js';

	let {
		mood = 'neutral',
		pulse = 0,
		class: className = ''
	}: {
		mood?: OfficerMood;
		/** Changes on every guess so the same mood still reacts again */
		pulse?: number;
		class?: string;
	} = $props();
</script>

<span class="wordle-officer {className}" data-mood={mood} aria-hidden="true">
	{#key mood + ':' + pulse}
		<svg viewBox="0 0 120 120" class="h-full w-full overflow-visible">
			<g stroke="#111111" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
				<!-- shoulders, collar, tie and badge -->
				<path d="M8 122 Q10 100 44 94 L76 94 Q110 100 112 122 Z" fill="#3a507b" />
				<path d="M44 94 L60 112 L76 94 Z" fill="#f4efe2" />
				<path d="M56 108 L64 108 L67 114 L60 121 L53 114 Z" fill="#e5484d" />
				<circle cx="85" cy="110" r="5" fill="#f5c83a" stroke-width="2.5" />
				<!-- neck and ears -->
				<path d="M49 80 L71 80 L71 96 Q60 102 49 96 Z" fill="#f6c9a0" />
				<circle cx="27" cy="60" r="7" fill="#f6c9a0" />
				<circle cx="93" cy="60" r="7" fill="#f6c9a0" />
				<!-- head -->
				<path d="M27 54 Q27 26 60 26 Q93 26 93 54 Q95 82 60 88 Q25 82 27 54 Z" fill="#f6c9a0" />
				<!-- peaked cap -->
				<g class="cap">
					<path d="M25 40 Q25 8 60 8 Q95 8 95 40 Z" fill="#3a507b" />
					<path d="M24 32 H96 V44 H24 Z" fill="#1f2a44" />
					<path d="M18 42 Q60 52 102 42 Q98 52 60 52 Q22 52 18 42 Z" fill="#111111" />
					<circle cx="60" cy="26" r="6" fill="#f5c83a" stroke-width="2.5" />
					<path
						d="M60 21.5 l1.5 3.1 3.4 .5 -2.5 2.4 .6 3.4 -3 -1.6 -3 1.6 .6 -3.4 -2.5 -2.4 3.4 -.5 z"
						fill="#111111"
						stroke="none"
					/>
				</g>
				<!-- brows -->
				{#if mood === 'worried'}
					<path d="M35 60 Q44 55 52 56" fill="none" />
					<path d="M68 56 Q76 55 85 60" fill="none" />
				{:else if mood === 'delighted'}
					<path d="M35 55 Q44 50 52 55" fill="none" />
					<path d="M68 55 Q76 50 85 55" fill="none" />
				{:else if mood === 'defeated'}
					<path d="M35 58 Q44 62 52 61" fill="none" />
					<path d="M68 61 Q76 62 85 58" fill="none" />
				{:else if mood === 'pleased'}
					<path d="M35 59 Q44 55 52 58" fill="none" />
					<path d="M68 54 Q76 50 85 54" fill="none" />
				{:else}
					<path d="M35 58 Q44 54 52 58" fill="none" />
					<path d="M68 58 Q76 54 85 58" fill="none" />
				{/if}
				<!-- eyes -->
				{#if mood === 'delighted'}
					<path d="M39 66 Q45 59 51 66" fill="none" stroke-width="4.5" />
					<path d="M69 66 Q75 59 81 66" fill="none" stroke-width="4.5" />
				{:else if mood === 'defeated'}
					<path d="M39 66 H51" fill="none" />
					<path d="M69 66 H81" fill="none" />
				{:else if mood === 'worried'}
					<ellipse cx="45" cy="66" rx="5" ry="6.5" fill="#ffffff" stroke-width="2.5" />
					<ellipse cx="75" cy="66" rx="5" ry="6.5" fill="#ffffff" stroke-width="2.5" />
					<circle cx="46" cy="67" r="2.4" fill="#111111" stroke="none" />
					<circle cx="74" cy="67" r="2.4" fill="#111111" stroke="none" />
				{:else}
					<ellipse cx="45" cy="66" rx="5" ry="6" fill="#ffffff" stroke-width="2.5" />
					<ellipse cx="75" cy="66" rx="5" ry="6" fill="#ffffff" stroke-width="2.5" />
					<circle cx="45" cy="67" r="2.3" fill="#111111" stroke="none" />
					<circle cx="75" cy="67" r="2.3" fill="#111111" stroke="none" />
				{/if}
				<!-- nose and moustache -->
				<path d="M60 66 Q56 74 61 76 Q66 75 64 71" fill="#ee7a5e" stroke-width="2.5" />
				<path
					d="M47 79 Q54 74 60 79 Q66 74 73 79 Q66 85 60 81 Q54 85 47 79 Z"
					fill="#6b4a2f"
					stroke-width="2.5"
				/>
				<!-- mouth -->
				{#if mood === 'delighted'}
					<path d="M51 82 Q60 93 69 82" fill="none" stroke-width="4.5" />
				{:else if mood === 'worried'}
					<path d="M53 85 Q56 82 60 85 Q64 88 67 85" fill="none" stroke-width="3" />
				{:else if mood === 'defeated'}
					<path d="M52 87 Q60 81 68 87" fill="none" stroke-width="3" />
				{:else if mood === 'pleased'}
					<path d="M52 84 Q60 91 68 84" fill="none" stroke-width="3" />
				{:else}
					<path d="M53 85 Q60 88 67 85" fill="none" stroke-width="3" />
				{/if}
				<!-- cheeks -->
				{#if mood === 'delighted'}
					<ellipse cx="36" cy="77" rx="6" ry="3.5" fill="#ee7a5e" stroke="none" opacity="0.55" />
					<ellipse cx="84" cy="77" rx="6" ry="3.5" fill="#ee7a5e" stroke="none" opacity="0.55" />
				{/if}
			</g>
			{#if mood === 'worried'}
				<path
					class="sweat"
					d="M99 54 Q104 62 99 66 Q94 62 99 54 Z"
					fill="#4fa8d8"
					stroke="#111111"
					stroke-width="2.5"
				/>
			{:else if mood === 'delighted'}
				<g class="sparkles" fill="#f5c83a" stroke="#111111" stroke-width="2">
					<path d="M16 26 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" />
					<path d="M103 20 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" />
				</g>
			{/if}
		</svg>
	{/key}
</span>

<style>
	.wordle-officer {
		display: block;
		pointer-events: none;
		transform-origin: 50% 100%;
		animation: officer-bob 3.6s ease-in-out infinite;
	}

	.wordle-officer[data-mood='pleased'] svg {
		animation: officer-nod 520ms ease-out;
	}

	.wordle-officer[data-mood='worried'] svg {
		animation: officer-jitter 420ms ease-in-out 2;
	}

	.wordle-officer[data-mood='delighted'] svg {
		animation: officer-hop 760ms var(--ease-spring);
	}

	.wordle-officer[data-mood='defeated'] svg {
		animation: officer-slump 600ms ease-out both;
	}

	.wordle-officer[data-mood='defeated'] .cap {
		rotate: -7deg;
		transform-origin: 60px 38px;
	}

	.wordle-officer[data-mood='worried'] .cap {
		rotate: 2.5deg;
		transform-origin: 60px 38px;
	}

	.sweat {
		animation: officer-sweat 900ms ease-in both;
	}

	.sparkles {
		transform-origin: 60px 40px;
		animation: officer-sparkle 720ms ease-out both;
	}

	@keyframes officer-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 -3%;
		}
	}

	@keyframes officer-nod {
		0% {
			translate: 0 0;
		}
		40% {
			translate: 0 5%;
		}
		100% {
			translate: 0 0;
		}
	}

	@keyframes officer-jitter {
		0%,
		100% {
			translate: 0 0;
		}
		25% {
			translate: -4% 0;
		}
		75% {
			translate: 4% 0;
		}
	}

	@keyframes officer-hop {
		0% {
			translate: 0 0;
			rotate: 0deg;
		}
		35% {
			translate: 0 -12%;
			rotate: -6deg;
		}
		65% {
			translate: 0 2%;
			rotate: 3deg;
		}
		100% {
			translate: 0 0;
			rotate: 0deg;
		}
	}

	@keyframes officer-slump {
		from {
			translate: 0 0;
		}
		to {
			translate: 0 5%;
		}
	}

	@keyframes officer-sweat {
		0% {
			translate: 0 -4px;
			opacity: 0;
		}
		30% {
			opacity: 1;
		}
		100% {
			translate: 0 10px;
			opacity: 0;
		}
	}

	@keyframes officer-sparkle {
		0% {
			opacity: 0;
			scale: 0.4;
		}
		55% {
			opacity: 1;
			scale: 1.15;
		}
		100% {
			opacity: 0.9;
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wordle-officer,
		.wordle-officer svg,
		.sweat,
		.sparkles {
			animation: none;
		}
	}
</style>
