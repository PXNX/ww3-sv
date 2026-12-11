<!--
	One parade column crossing the square: a banner and the unit the column names describe
	(tanks, the choir, missile launchers, cadets, the military band, veterans, athletes or the
	very large flag). Purely decorative - the column's name is announced by the strip above the
	square - and its special trait adds only motion: speed lines for a quick march, dust for a
	drift, sparkles for a salute. The march bob is ambient motion and stops under reduced
	motion; the column itself still rides the marker.
-->
<script lang="ts">
	import type { ColumnTrait } from '#lib/game/redsquare/columns.js';
	import { columnLook } from '#lib/game/redsquare/scene.js';

	let {
		column,
		trait = 'steady',
		reducedMotion = false
	}: { column: number; trait?: ColumnTrait; reducedMotion?: boolean } = $props();

	const look = $derived(columnLook(column));
	const marchers = [22, 40, 58];
</script>

<div class="column relative w-20 sm:w-24" class:calm={reducedMotion}>
	<svg
		viewBox="0 0 80 60"
		class="block w-full overflow-visible"
		aria-hidden="true"
		focusable="false"
	>
		<!-- the shadow on the cobbles -->
		<ellipse cx="40" cy="57" rx="30" ry="3" fill="var(--color-ink)" opacity="0.22" />

		<!-- the banner over the column -->
		<g stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round">
			<path d="M40 36 L40 5" stroke-width="2.4" fill="none" />
			<path d="M40 6 L58 10 L40 16 Z" fill={look.accent} />
			<circle cx="40" cy="4" r="2" fill="var(--color-explosion-yellow)" />
			{#if look.unit === 'choir' || look.unit === 'band'}
				<g fill="var(--color-ink)" stroke="none">
					<circle cx="49" cy="11" r="1.6" />
					<path
						d="M50.6 11 V7.5 Q52.6 8.4 52.6 6.6"
						stroke="var(--color-ink)"
						stroke-width="1.1"
						fill="none"
					/>
				</g>
			{:else if look.unit === 'veterans'}
				<g>
					<circle cx="49" cy="11" r="2" fill="var(--color-explosion-yellow)" stroke-width="1" />
					<path
						d="M47.5 9 L49 12 L50.5 9"
						fill="none"
						stroke-width="1"
						stroke="var(--color-tie-red)"
					/>
				</g>
			{:else}
				<path
					d="M49 8 L50 10.4 L52.6 10.4 L50.5 12 L51.2 14.4 L49 13 L46.8 14.4 L47.5 12 L45.4 10.4 L48 10.4 Z"
					fill="var(--color-explosion-yellow)"
					stroke-width="0.8"
				/>
			{/if}
		</g>

		{#if look.unit === 'tank'}
			<!-- tanks: tracks, hull, turret and a long barrel -->
			<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
				<rect x="10" y="42" width="58" height="13" rx="6.5" fill="#3a3f33" />
				{#each [19, 30, 41, 52] as wheel (wheel)}
					<circle cx={wheel} cy="48.5" r="3.4" fill="var(--color-khaki)" />
				{/each}
				<path d="M14 42 L64 42 L60 33 L18 33 Z" fill={look.trim} />
				<path d="M30 33 L50 33 L47 23 L33 23 Z" fill="var(--color-khaki)" />
				<rect x="46" y="25" width="27" height="3.6" rx="1.8" fill="#3a3f33" />
				<circle cx="38" cy="21" r="3.4" fill="#4b5a34" />
				<path
					d="M38 26.5 L39 29 L41.8 29 L39.6 30.5 L40.4 33.1 L38 31.5 L35.6 33.1 L36.4 30.5 L34.2 29 L37 29 Z"
					fill="var(--color-tie-red)"
					stroke-width="0.9"
				/>
			</g>
		{:else if look.unit === 'choir'}
			<!-- the choir: three singers with open mouths and floating notes -->
			<g stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round">
				<path d="M18 56 L18 45 Q18 40 22 40 Q26 40 26 45 L26 56 Z" fill="var(--color-flag-blue)" />
				<path d="M54 56 L54 45 Q54 40 58 40 Q62 40 62 45 L62 56 Z" fill="var(--color-flag-blue)" />
				<circle cx="22" cy="36.5" r="3.6" fill="var(--color-skin)" />
				<circle cx="58" cy="36.5" r="3.6" fill="var(--color-skin)" />
				<path d="M32 56 L32 43 Q32 37 40 37 Q48 37 48 43 L48 56 Z" fill="var(--color-tie-red)" />
				<circle cx="40" cy="32" r="5" fill="var(--color-skin)" />
				<ellipse cx="22" cy="38" rx="1.3" ry="1.7" fill="var(--color-ink)" stroke="none" />
				<ellipse cx="58" cy="38" rx="1.3" ry="1.7" fill="var(--color-ink)" stroke="none" />
				<ellipse cx="40" cy="33.5" rx="1.6" ry="2.1" fill="var(--color-ink)" stroke="none" />
				<g fill="var(--color-ink)" stroke="none">
					<circle cx="12" cy="24" r="1.8" />
					<path
						d="M13.8 24 V18.5 Q16.6 19.6 16.6 17"
						stroke="var(--color-ink)"
						stroke-width="1.2"
						fill="none"
					/>
					<circle cx="68" cy="20" r="1.8" />
					<path
						d="M66.2 20 V14.5 Q63.4 15.6 63.4 13"
						stroke="var(--color-ink)"
						stroke-width="1.2"
						fill="none"
					/>
				</g>
			</g>
		{:else if look.unit === 'launcher'}
			<!-- missile launchers: a truck with the missile raised on its rail -->
			<g stroke="var(--color-ink)" stroke-width="2.2" stroke-linejoin="round">
				<path d="M10 44 L58 44 L58 35 L14 35 Z" fill={look.trim} />
				<path d="M58 44 L71 44 L71 37 L58 34 Z" fill="var(--color-khaki)" />
				<rect
					x="62"
					y="36"
					width="6"
					height="3.6"
					fill="var(--color-flag-blue)"
					stroke-width="1.4"
				/>
				<circle cx="20" cy="47" r="4.4" fill="#3a3f33" />
				<circle cx="34" cy="47" r="4.4" fill="#3a3f33" />
				<circle cx="61" cy="47" r="4.4" fill="#3a3f33" />
				<path d="M26 35 L38 22" stroke-width="2.6" fill="none" />
				<g transform="rotate(-36 41 29)">
					<rect x="24" y="26" width="30" height="7" rx="3.5" fill="var(--color-sky)" />
					<path d="M54 26 L62 29.5 L54 33 Z" fill="var(--color-tie-red)" />
					<path d="M29 26 L23 22 L29 29.5 Z" fill="var(--color-tie-red)" />
					<path d="M29 33 L23 37 L29 29.5 Z" fill="var(--color-tie-red)" />
					<path d="M36 26.8 L38 29.5 L36 32.2" fill="none" stroke-width="1.3" />
				</g>
			</g>
		{:else if look.unit === 'cadets'}
			<!-- cadets: three small marchers, one carrying the pennant -->
			<g stroke="var(--color-ink)" stroke-width="1.9" stroke-linejoin="round">
				{#each marchers as x, index (x)}
					<g transform="translate({x} 0)">
						<path d="M-5 56 L-3 48 M3 56 L1 48" fill="none" stroke-width="2.6" />
						<path
							d="M-6 48 L-6 40 Q-6 36 -1 36 Q4 36 4 40 L4 48 Z"
							fill={index === 1 ? 'var(--color-tie-red)' : look.trim}
						/>
						<circle cx="-1" cy="32" r="3.6" fill="var(--color-skin)" />
						<path d="M-5 30 L-1 27 L3 30 L3 31 L-5 31 Z" fill="var(--color-khaki)" />
						<path d="M-1 32 L-1 30" stroke-width="1.2" />
					</g>
				{/each}
				<path d="M60 38 L60 16" stroke-width="2" fill="none" />
				<path d="M60 17 L72 20 L60 24 Z" fill={look.accent} />
			</g>
		{:else if look.unit === 'band'}
			<!-- the military band: a big drum and a tuba -->
			<g stroke="var(--color-ink)" stroke-width="2.1" stroke-linejoin="round">
				<ellipse cx="36" cy="44" rx="12" ry="8" fill="var(--color-tie-red)" />
				<ellipse cx="36" cy="39" rx="12" ry="4.6" fill="var(--color-paper)" />
				<path d="M24 40 L24 47 M48 40 L48 47" stroke-width="1.4" />
				<path d="M30 30 L32 36 M42 30 L40 36" stroke-width="2.2" />
				<circle cx="30" cy="28" r="2.4" fill="var(--color-skin)" />
				<circle cx="42" cy="28" r="2.4" fill="var(--color-skin)" />
				<path d="M26 34 L26 27 Q26 24 30 24 Q34 24 34 27 L34 34 Z" fill="var(--color-flag-blue)" />
				<path d="M38 34 L38 27 Q38 24 42 24 Q46 24 46 27 L46 34 Z" fill="var(--color-flag-blue)" />
				<circle cx="58" cy="40" r="9" fill="var(--color-explosion-yellow)" />
				<circle cx="58" cy="40" r="4.4" fill="var(--color-ink)" />
				<path d="M58 31 L58 24 Q64 22 66 26" fill="none" stroke-width="2.2" />
				<path d="M14 40 L20 40 L20 52 L14 52 Z" fill="var(--color-mustard)" />
				<path d="M14 40 L8 34" stroke-width="2" />
			</g>
		{:else if look.unit === 'veterans'}
			<!-- veterans: medals, berets and one walking cane -->
			<g stroke="var(--color-ink)" stroke-width="1.9" stroke-linejoin="round">
				{#each marchers as x, index (x)}
					<g transform="translate({x} 0)">
						<path d="M-4 56 L-2 48 M4 56 L2 48" fill="none" stroke-width="2.4" />
						<path
							d="M-6 48 L-6 39 Q-6 35 -1 35 Q4 35 4 39 L4 48 Z"
							fill={index === 1 ? 'var(--color-khaki)' : 'var(--color-banner-slate)'}
						/>
						<circle cx="-1" cy="31" r="3.6" fill="var(--color-skin)" />
						<path d="M-5 29 Q-1 26 3 29 L3 30 L-5 30 Z" fill="var(--color-tie-red)" />
						<circle cx="-2.5" cy="40" r="1.1" fill="var(--color-explosion-yellow)" />
						<circle cx="0.5" cy="42" r="1.1" fill="var(--color-explosion-yellow)" />
						{#if index === 2}
							<path d="M6 56 L6 34" stroke-width="2" />
						{/if}
					</g>
				{/each}
			</g>
		{:else if look.unit === 'athletes'}
			<!-- athletes: runners mid-stride with ribbons -->
			<g stroke="var(--color-ink)" stroke-width="1.9" stroke-linejoin="round">
				{#each marchers as x, index (x)}
					<g transform="translate({x} 0)">
						<path d="M-8 55 L-2 49 L4 55 M-2 49 L2 43" fill="none" stroke-width="2.6" />
						<path d="M-2 43 L-6 40 M-2 43 L3 41" fill="none" stroke-width="2.2" />
						<path
							d="M-5 46 L-5 39 Q-5 35 0 35 Q5 35 5 39 L5 46 Z"
							fill={index === 1 ? look.accent : 'var(--color-flag-blue)'}
						/>
						<circle cx="0" cy="31" r="3.4" fill="var(--color-skin)" />
						<path d="M-5 34 Q0 31 5 34" fill="none" stroke-width="1.6" />
					</g>
				{/each}
			</g>
		{:else}
			<!-- a very large flag: two bearers under one enormous flag -->
			<g stroke="var(--color-ink)" stroke-width="2.1" stroke-linejoin="round">
				<path
					d="M22 56 L22 44 M16 56 L16 44 M64 56 L64 44 M58 56 L58 44"
					fill="none"
					stroke-width="2.6"
				/>
				<circle cx="19" cy="40" r="3.4" fill="var(--color-skin)" />
				<circle cx="61" cy="40" r="3.4" fill="var(--color-skin)" />
				<path d="M14 44 L14 38 Q14 35 19 35 Q24 35 24 38 L24 44 Z" fill="var(--color-khaki)" />
				<path d="M56 44 L56 38 Q56 35 61 35 Q66 35 66 38 L66 44 Z" fill="var(--color-khaki)" />
				<path d="M14 36 Q40 24 66 32 L66 44 Q40 38 14 46 Z" fill={look.accent} />
				<path
					d="M40 33 L41.4 36 L44.6 36 L42 37.8 L43 41 L40 39 L37 41 L38 37.8 L35.4 36 L38.6 36 Z"
					fill="var(--color-explosion-yellow)"
					stroke-width="1"
				/>
				<path d="M20 37 Q40 30 60 34" fill="none" stroke-width="1.2" opacity="0.5" />
			</g>
		{/if}

		<!-- what the crossing's trait adds, all motion and no rules -->
		{#if trait === 'quick'}
			<g
				class="speed-lines"
				stroke="var(--color-paper)"
				stroke-width="1.6"
				stroke-linecap="round"
				fill="none"
				opacity="0.75"
			>
				<path d="M2 30 H14" />
				<path d="M0 38 H10" />
				<path d="M4 46 H13" />
			</g>
		{:else if trait === 'drift'}
			<g class="dust" fill="var(--color-paper)" opacity="0.55">
				<circle cx="14" cy="55" r="3" />
				<circle cx="8" cy="52" r="2" />
				<circle cx="20" cy="53" r="2" />
			</g>
		{:else if trait === 'salute'}
			<g class="sparkles" fill="var(--color-explosion-yellow)">
				<path
					d="M14 16 L15 19 L18 19 L15.5 21 L16.5 24 L14 22.4 L11.5 24 L12.5 21 L10 19 L13 19 Z"
				/>
				<path
					d="M66 24 L66.8 26 L69 26 L67.2 27.4 L68 29.6 L66 28.2 L64 29.6 L64.8 27.4 L63 26 L65.2 26 Z"
				/>
				<circle cx="70" cy="14" r="1.6" />
			</g>
		{/if}
	</svg>
</div>

<style>
	.column {
		transform-origin: center bottom;
		animation: march-bob 420ms steps(2, end) infinite;
	}

	.speed-lines {
		animation: speed-lines 420ms linear infinite;
	}

	.dust {
		animation: dust-puff 1.1s ease-out infinite;
	}

	.sparkles {
		animation: sparkle 1.3s ease-in-out infinite;
	}

	@keyframes march-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 -1px;
		}
	}

	@keyframes speed-lines {
		from {
			translate: 4px 0;
			opacity: 0;
		}
		30% {
			opacity: 0.75;
		}
		to {
			translate: -8px 0;
			opacity: 0;
		}
	}

	@keyframes dust-puff {
		from {
			translate: 0 0;
			scale: 0.6;
			opacity: 0.6;
		}
		to {
			translate: -10px -3px;
			scale: 1.3;
			opacity: 0;
		}
	}

	@keyframes sparkle {
		0%,
		100% {
			opacity: 0.4;
			scale: 0.9;
		}
		50% {
			opacity: 1;
			scale: 1.08;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.column,
		.speed-lines,
		.dust,
		.sparkles {
			animation: none;
		}
	}

	.calm {
		animation: none;
	}
</style>
