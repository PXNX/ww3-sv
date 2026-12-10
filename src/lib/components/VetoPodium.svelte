<!--
	One permanent seat at the Security Council table: a generic cartoon delegate in a high-backed
	chair, a placard held up over the head, a gooseneck microphone and a wooden nameplate with the
	seat's Circle Flags icon. No insignia and no likeness of anyone: only suit, skin, hair and a
	small face detail tell the five delegates apart. The mouth follows the card: aye smiles, nay
	frowns, meh stays flat.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { SvelteHTMLElements } from 'svelte/elements';
	import type { SeatId } from '#lib/game/veto/seats.js';
	import type { Stance } from '#lib/game/veto/vote.js';
	import { m } from '#lib/paraglide/messages.js';
	import IconCn from '~icons/circle-flags/cn';
	import IconFr from '~icons/circle-flags/fr';
	import IconGb from '~icons/circle-flags/gb';
	import IconRu from '~icons/circle-flags/ru';
	import IconUs from '~icons/circle-flags/us';
	import IconAye from '~icons/lucide/check';
	import IconMeh from '~icons/lucide/minus';
	import IconNay from '~icons/lucide/x';
	import { cardName, seatName } from './vetoText.js';

	type Icon = Component<SvelteHTMLElements['svg']>;

	let {
		seat,
		card,
		position,
		/** The card matches what the majority wants: ringed once the verdict is up */
		marked = false,
		/** The card is in the minority: dimmed once the verdict is up */
		dimmed = false
	}: {
		seat: SeatId;
		card: Stance;
		/** 0 to 4, staggers the card flip */
		position: number;
		marked?: boolean;
		dimmed?: boolean;
	} = $props();

	const FLAGS: Record<SeatId, Icon> = {
		us: IconUs,
		gb: IconGb,
		fr: IconFr,
		ru: IconRu,
		cn: IconCn
	};
	const CARD_ICONS: Record<Stance, Icon> = { aye: IconAye, nay: IconNay, meh: IconMeh };
	const CARD_CLASS: Record<Stance, string> = {
		aye: 'bg-[#8fd19e] text-[#111111]',
		nay: 'bg-tie-red text-paper',
		meh: 'bg-explosion-yellow text-[#111111]'
	};

	interface Look {
		suit: string;
		skin: string;
		hair: string;
		shirt: string;
		tie: string;
		/** Hair over the forehead */
		front: string;
		/** Hair behind the head: a bun or a long fall */
		back?: string;
		bun?: boolean;
		glasses?: boolean;
		stache?: boolean;
		earring?: boolean;
	}

	// Five generic delegates, in the order of the table
	const LOOKS: Record<SeatId, Look> = {
		us: {
			suit: '#3a5a99',
			skin: '#f6c9a0',
			hair: '#d9b45a',
			shirt: '#ffffff',
			tie: '#b23a48',
			front: 'M19.5 17 C20 7 36 5 40.5 14 C37 10 25 9 19.5 17 Z',
			glasses: true
		},
		gb: {
			suit: '#4b4f5c',
			skin: '#f2d2b6',
			hair: '#a9552f',
			shirt: '#f3e9d2',
			tie: '#2f6f5e',
			front: 'M20 15 C21 8 27 7 30 8 C36 7 40 11 40 15 C37 12 33 11 30 12 C27 11 23 12 20 15 Z',
			stache: true
		},
		fr: {
			suit: '#2f6f5e',
			skin: '#d9a273',
			hair: '#3b2a20',
			shirt: '#ffffff',
			tie: '#7a3b4a',
			front: 'M19 18 C17 8 27 4 33 6 C41 6 43 12 41 18 C38 13 34 12 30 13 C26 12 22 13 19 18 Z',
			back: 'M18.5 16 C18.5 5 41.5 5 41.5 16 L43 29 C37 25 23 25 17 29 Z',
			bun: true
		},
		ru: {
			suit: '#7a3b4a',
			skin: '#f6c9a0',
			hair: '#8a8f99',
			shirt: '#e8e1bc',
			tie: '#3a5a99',
			front: 'M19.5 16 C21 6 39 6 40.5 16 C36 12 24 12 19.5 16 Z'
		},
		cn: {
			suit: '#b0442f',
			skin: '#e8b98a',
			hair: '#1c1c1c',
			shirt: '#ffffff',
			tie: '#d9b45a',
			front: 'M18.5 18 C18.5 6 41.5 6 41.5 18 C38 13 34 12 30 13 C26 12 22 13 18.5 18 Z',
			back: 'M18 16 C18 4 42 4 42 16 L44 32 C38 27 22 27 16 32 Z',
			earring: true
		}
	};

	const MOUTH: Record<Stance, string> = {
		aye: 'M26 24.4 Q30 27.6 34 24.4',
		nay: 'M26 26.4 Q30 23.4 34 26.4',
		meh: 'M26.4 25.4 H33.6'
	};
	const BROW: Record<Stance, string> = {
		aye: 'M23.7 13.7 Q26 12.3 28.3 13.7',
		nay: 'M23.7 13.2 Q26 14.4 28.3 15.4',
		meh: 'M23.8 14.2 H28.2'
	};

	const Flag = $derived(FLAGS[seat]);
	const CardIcon = $derived(CARD_ICONS[card]);
	const look = $derived(LOOKS[seat]);
</script>

<div
	class="flex min-w-0 flex-1 flex-col items-center"
	role="group"
	aria-label={m.veto_seat_card_aria({ seat: seatName(seat), card: cardName(card) })}
>
	{#key card}
		<div
			class="deal flex aspect-[3/4] w-full max-w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-md border-3 border-ink px-0.5 shadow-[2px_2px_0_var(--color-ink)] transition-[box-shadow,filter] {CARD_CLASS[
				card
			]}"
			class:marked
			class:grayscale={dimmed}
			style:--i={position}
			style:--tilt={position % 2 === 0 ? '-1.2deg' : '1.4deg'}
		>
			<CardIcon class="size-5 sm:size-7" aria-hidden="true" />
			<span
				dir="auto"
				class="max-w-full truncate font-display text-[0.65rem] leading-none font-bold sm:text-xs"
			>
				{cardName(card)}
			</span>
		</div>
	{/key}

	<svg viewBox="0 0 60 54" class="-mt-1 w-full max-w-[4.75rem]" aria-hidden="true">
		<!-- Chair back -->
		<rect
			x="7"
			y="4"
			width="46"
			height="36"
			rx="13"
			fill="#7a3b32"
			stroke="#111111"
			stroke-width="2.5"
		/>
		<rect
			x="11"
			y="8"
			width="38"
			height="27"
			rx="9"
			fill="#92503f"
			stroke="#111111"
			stroke-width="1.4"
		/>
		{#each [13.5, 46.5] as stud (stud)}
			<circle cx={stud} cy="12" r="1.1" fill="#d9b45a" />
		{/each}

		<!-- Hair that falls behind the head -->
		{#if look.back}
			<path d={look.back} fill={look.hair} stroke="#111111" stroke-width="2" />
		{/if}
		{#if look.bun}
			<circle cx="30" cy="5.5" r="4.2" fill={look.hair} stroke="#111111" stroke-width="2" />
		{/if}

		<!-- Shoulders, shirt and tie -->
		<path
			d="M7 54 C7 41 16 35 30 35 C44 35 53 41 53 54 Z"
			fill={look.suit}
			stroke="#111111"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<rect
			x="26.5"
			y="27"
			width="7"
			height="9"
			rx="2"
			fill={look.skin}
			stroke="#111111"
			stroke-width="1.8"
		/>
		<path d="M23 36 L30 46 L37 36 Z" fill={look.shirt} stroke="#111111" stroke-width="1.8" />
		<path d="M30 43 L27 47 L30 54 L33 47 Z" fill={look.tie} stroke="#111111" stroke-width="1.5" />

		<!-- The arm on the table -->
		<path
			d="M18 40 C13 42 12 47 14 51 L20 51 C18 47 20 44 23 42 Z"
			fill={look.suit}
			stroke="#111111"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<circle cx="16.5" cy="50" r="3" fill={look.skin} stroke="#111111" stroke-width="1.8" />

		<!-- Head -->
		<circle cx="19.5" cy="20" r="2.4" fill={look.skin} stroke="#111111" stroke-width="1.8" />
		<circle cx="40.5" cy="20" r="2.4" fill={look.skin} stroke="#111111" stroke-width="1.8" />
		<circle cx="30" cy="19" r="10.8" fill={look.skin} stroke="#111111" stroke-width="2.5" />
		<path
			d={look.front}
			fill={look.hair}
			stroke="#111111"
			stroke-width="2"
			stroke-linejoin="round"
		/>

		<!-- Face -->
		<circle cx="26" cy="18.6" r="1.35" fill="#111111" />
		<circle cx="34" cy="18.6" r="1.35" fill="#111111" />
		<path d={BROW[card]} fill="none" stroke="#111111" stroke-width="1.3" stroke-linecap="round" />
		<path
			d={BROW[card]}
			fill="none"
			stroke="#111111"
			stroke-width="1.3"
			stroke-linecap="round"
			transform="translate(60 0) scale(-1 1)"
		/>
		<path
			d="M30 19.5 Q31.7 22.2 29.3 22.7"
			fill="none"
			stroke="#111111"
			stroke-width="1.3"
			stroke-linecap="round"
		/>
		<path d={MOUTH[card]} fill="none" stroke="#111111" stroke-width="1.6" stroke-linecap="round" />
		{#if look.glasses}
			<g fill="none" stroke="#111111" stroke-width="1.3">
				<rect x="22.9" y="16.1" width="6.2" height="5" rx="2.2" />
				<rect x="30.9" y="16.1" width="6.2" height="5" rx="2.2" />
				<path d="M29.1 18.4 H30.9 M22.9 18 H20.2 M37.1 18 H39.8" />
			</g>
		{/if}
		{#if look.stache}
			<path
				d="M25.2 23.2 Q30 20.9 34.8 23.2 Q30 25.4 25.2 23.2 Z"
				fill={look.hair}
				stroke="#111111"
				stroke-width="1"
			/>
		{/if}
		{#if look.earring}
			<circle cx="19.5" cy="23.4" r="1.3" fill="#f5c83a" stroke="#111111" stroke-width="0.8" />
		{/if}

		<!-- The placard pole and the raised arm that holds it -->
		<line x1="47.5" y1="-1" x2="47.5" y2="24" stroke="#111111" stroke-width="3.8" />
		<line x1="47.5" y1="-1" x2="47.5" y2="24" stroke="#c9a166" stroke-width="2.2" />
		<path
			d="M42 40 C48 37 50 31 46.5 26.5 L51 24.5 C55 31 52.5 40 46 44 Z"
			fill={look.suit}
			stroke="#111111"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<circle cx="47.5" cy="25" r="3.3" fill={look.skin} stroke="#111111" stroke-width="1.8" />
		<path d="M45.5 23.5 Q47.5 22.5 49.3 24" fill="none" stroke="#111111" stroke-width="1.1" />
	</svg>

	<!-- Wooden nameplate -->
	<div
		class="relative z-10 -mt-2 flex w-full max-w-[5.25rem] items-center justify-center gap-0.5 rounded-[4px_4px_3px_3px] border-2 border-ink px-1 py-0.5 shadow-[2px_2px_0_var(--color-ink)]"
		style:background="linear-gradient(180deg, #c08a4b 0%, #9a6534 46%, #744620 100%)"
	>
		<span class="absolute inset-x-1 top-0.5 h-px rounded bg-[#e8c48a]/70"></span>
		<Flag class="size-4 shrink-0 sm:size-5" aria-hidden="true" />
		<span
			dir="auto"
			class="min-w-0 truncate font-display text-[0.6rem] leading-none font-bold text-[#f7e7c2] sm:text-[0.7rem]"
		>
			{seatName(seat)}
		</span>
	</div>

	<!-- Gooseneck microphone -->
	<svg viewBox="0 0 48 16" class="-mt-1 h-3 w-full max-w-[4.5rem]" aria-hidden="true">
		<ellipse cx="9" cy="14.4" rx="5" ry="1.5" fill="#111111" opacity="0.45" />
		<rect
			x="5.5"
			y="12.4"
			width="7"
			height="2.4"
			rx="1.2"
			fill="#3b3f45"
			stroke="#111111"
			stroke-width="1"
		/>
		<path
			d="M9 12.4 C9 7.6 15 6.2 21 5.6 C27 5 27.5 2.6 31.5 2.6"
			fill="none"
			stroke="#111111"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<path
			d="M9 12.4 C9 7.6 15 6.2 21 5.6 C27 5 27.5 2.6 31.5 2.6"
			fill="none"
			stroke="#9a9a9a"
			stroke-width="1"
			stroke-linecap="round"
		/>
		<rect
			x="30.5"
			y="0.4"
			width="7.5"
			height="4.6"
			rx="2.3"
			fill="#3b3f45"
			stroke="#111111"
			stroke-width="1.2"
		/>
	</svg>
</div>

<style>
	.deal {
		rotate: var(--tilt, 0deg);
		animation: deal 260ms ease-out both;
		animation-delay: calc(var(--i) * 45ms);
	}

	.marked {
		box-shadow:
			0 0 0 3px var(--color-paper),
			0 0 0 6px var(--color-ink);
	}

	@keyframes deal {
		from {
			transform: translateY(0.75rem) rotateY(90deg);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.deal {
			animation: none;
		}
	}
</style>
