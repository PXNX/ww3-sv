<!--
	The chair's gavel on its sound block. A purely decorative prop: every time `hit` changes the
	whole thing is rebuilt and swings once, so a lost heart or a veto stamp gets its knock. It
	never animates on first mount (hit starts at zero) and stays still under reduced motion.
-->
<script lang="ts">
	let { hit = 0, class: className = '' }: { hit?: number; class?: string } = $props();
</script>

{#key hit}
	<div class="gavel {className}" class:knock={hit > 0}>
		<svg viewBox="0 0 56 44" class="h-full w-full" aria-hidden="true">
			<!-- Sound block -->
			<rect
				x="9"
				y="33"
				width="32"
				height="8"
				rx="2.6"
				fill="#b07a3f"
				stroke="#111111"
				stroke-width="2.2"
			/>
			<path d="M13 36 H37" stroke="#d9b45a" stroke-width="1.2" stroke-linecap="round" />
			<!-- The gavel, lying at an angle -->
			<g transform="rotate(-28 30 31)">
				<rect
					x="21"
					y="23.5"
					width="29"
					height="5.5"
					rx="2.7"
					fill="#d9a45a"
					stroke="#111111"
					stroke-width="2"
				/>
				<rect
					x="5"
					y="17.5"
					width="17"
					height="15"
					rx="3"
					fill="#c98f4a"
					stroke="#111111"
					stroke-width="2.2"
				/>
				<rect x="7.5" y="20" width="6" height="10" rx="2" fill="#e8c48a" />
				<rect x="15" y="20" width="4.5" height="10" rx="1.5" fill="#8a5a2b" />
			</g>
			{#if hit > 0}
				<!-- Impact sparks that fade with the knock -->
				<g class="impact" stroke="#111111" stroke-width="2" stroke-linecap="round">
					<path d="M4 30 L1 33" />
					<path d="M8 26 L5 21" />
					<path d="M14 24 L13 19" />
				</g>
			{/if}
		</svg>
	</div>
{/key}

<style>
	.gavel {
		transform-origin: 72% 82%;
	}

	.knock {
		animation: knock 460ms cubic-bezier(0.3, 0.9, 0.3, 1) both;
	}

	.impact {
		animation: impact 460ms ease-out both;
	}

	@keyframes knock {
		0% {
			transform: rotate(0deg) translateY(0);
		}
		22% {
			transform: rotate(16deg) translateY(-3px);
		}
		40% {
			transform: rotate(-7deg) translateY(2px);
		}
		58% {
			transform: rotate(4deg) translateY(-1px);
		}
		76% {
			transform: rotate(-2deg);
		}
		100% {
			transform: rotate(0deg) translateY(0);
		}
	}

	@keyframes impact {
		0%,
		30% {
			opacity: 0;
		}
		42% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.knock,
		.impact {
			animation: none;
		}
	}
</style>
