<!--
	The crisis card: a price spike, sanctions, pipeline maintenance, a protest, a strike, a leak
	or a lucky break. It is staged like a breaking-news sticker: hazard tape along the top, a
	coloured desk, a pulsing badge with the crisis's own icon, the seconds running out and a
	fuse-like bar burning down while the player decides. Paying answers are disabled when the
	barrels are not there; if nobody answers, the crisis takes its course.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import { EVENT_DECISION_MS } from '#lib/game/tycoon/config.js';
	import { formatBig } from '#lib/game/tycoon/format.js';
	import type { EventKind } from '#lib/game/tycoon/types.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { TycoonGame } from '#lib/stores/tycoonGame.svelte.js';
	import IconClock from '~icons/lucide/clock';
	import IconDroplets from '~icons/lucide/droplets';
	import IconHardHat from '~icons/lucide/hard-hat';
	import IconMegaphone from '~icons/lucide/megaphone';
	import IconShieldBan from '~icons/lucide/shield-ban';
	import IconSiren from '~icons/lucide/siren';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconTrendingUp from '~icons/lucide/trending-up';
	import IconWrench from '~icons/lucide/wrench';
	import { eventChoices, eventText, eventTitle } from './tycoonText.js';

	let { game }: { game: TycoonGame } = $props();

	interface CrisisLook {
		icon: Component;
		/** The coloured desk behind the title */
		header: string;
		/** Colour of the badge icon and its ping ring */
		accent: string;
		/** Fill of the countdown bar */
		fuse: string;
	}

	const LOOKS: Record<EventKind, CrisisLook> = {
		spike: {
			icon: IconTrendingUp,
			header: 'bg-explosion-yellow text-ink',
			accent: 'text-mustard',
			fuse: 'bg-mustard'
		},
		sanctions: {
			icon: IconShieldBan,
			header: 'bg-tie-red text-paper',
			accent: 'text-tie-red',
			fuse: 'bg-tie-red'
		},
		pipeline: {
			icon: IconWrench,
			header: 'bg-banner-slate text-paper',
			accent: 'text-banner-slate',
			fuse: 'bg-banner-slate'
		},
		protest: {
			icon: IconMegaphone,
			header: 'bg-khaki text-ink',
			accent: 'text-khaki',
			fuse: 'bg-khaki'
		},
		strike: {
			icon: IconHardHat,
			header: 'bg-mustard text-ink',
			accent: 'text-mustard',
			fuse: 'bg-mustard'
		},
		leak: {
			icon: IconDroplets,
			header: 'bg-sand text-ink',
			accent: 'text-banner-slate',
			fuse: 'bg-banner-slate'
		},
		bonus: {
			icon: IconSparkles,
			header: 'bg-flag-blue text-ink',
			accent: 'text-flag-blue',
			fuse: 'bg-flag-blue'
		}
	};

	const locale = getLocale();
	const event = $derived(game.event);
	const choices = $derived(
		event
			? eventChoices(
					event.kind,
					formatBig(event.kind === 'spike' ? game.sellValue : game.eventCost, locale)
				)
			: null
	);
	const secondsLeft = $derived(event ? Math.max(0, Math.ceil(event.remainingMs / 1000)) : 0);
	const share = $derived(
		event ? Math.max(0, Math.min(1, event.remainingMs / EVENT_DECISION_MS)) : 0
	);
	const urgent = $derived(share < 0.35);
	const look = $derived(event ? LOOKS[event.kind] : null);
</script>

{#if event && choices && look}
	{@const Icon = look.icon}
	<div
		class="tycoon-event sticker pop-in relative flex flex-col overflow-hidden bg-paper p-0"
		class:tycoon-urgent={urgent}
		style:--tilt="-0.8deg"
		role="alert"
	>
		<div class="tycoon-tape h-2 w-full shrink-0" aria-hidden="true"></div>
		<div class="relative flex items-center gap-2 overflow-hidden px-3 pt-2 pb-2 {look.header}">
			<span
				class="tycoon-ping relative grid size-9 shrink-0 place-items-center rounded-full border-3 border-ink bg-paper {look.accent}"
			>
				<Icon class="size-5" aria-hidden="true" />
			</span>
			<h2 dir="auto" class="min-w-0 flex-1 font-display text-lg leading-tight font-bold">
				{eventTitle(event.kind)}
			</h2>
			<span
				class="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink px-2 py-0.5 font-display text-xs font-bold tabular-nums {urgent
					? 'bg-tie-red text-paper'
					: 'bg-paper text-ink'}"
			>
				<IconClock class="size-3.5" aria-hidden="true" />
				{m.tycoon_event_seconds({ seconds: secondsLeft })}
			</span>
			<IconSiren
				class="tycoon-siren pointer-events-none absolute -right-2 -bottom-4 size-14 opacity-20"
				aria-hidden="true"
			/>
		</div>
		<div class="flex flex-col gap-2 p-3">
			<p dir="auto" class="text-sm leading-snug">{eventText(event.kind, event.producer)}</p>
			<div
				class="h-3 overflow-hidden rounded-full border-2 border-ink bg-paper"
				role="progressbar"
				aria-label={m.tycoon_event_label({ seconds: secondsLeft })}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(share * 100)}
			>
				<div class="tycoon-fuse h-full {look.fuse}" style:width="{share * 100}%"></div>
			</div>
			<div class="grid grid-cols-2 gap-2">
				<button
					type="button"
					class="btn-chunky justify-center bg-paper px-2 py-2 text-sm leading-tight"
					disabled={!game.canPayEvent}
					onclick={() => game.choose('a')}
				>
					<span dir="auto">{choices.a}</span>
				</button>
				<button
					type="button"
					class="btn-chunky justify-center bg-paper px-2 py-2 text-sm leading-tight"
					onclick={() => game.choose('b')}
				>
					<span dir="auto">{choices.b}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	/* Hazard tape along the card's top edge */
	.tycoon-tape {
		background: repeating-linear-gradient(
			115deg,
			var(--color-mustard) 0 10px,
			var(--color-ink) 10px 20px
		);
	}

	/* The fuse of the countdown: striped, and burning away from the right */
	.tycoon-fuse {
		background-image: repeating-linear-gradient(
			115deg,
			rgb(255 255 255 / 0.3) 0 6px,
			transparent 6px 12px
		);
		transition: width 120ms linear;
	}

	/* The badge's ring pulses out while the player thinks */
	.tycoon-ping::after {
		content: '';
		position: absolute;
		inset: -5px;
		border: 2px solid currentColor;
		border-radius: 50%;
		animation: tycoon-ping 1.6s ease-out infinite;
	}

	.tycoon-siren {
		animation: tycoon-siren 0.9s ease-in-out infinite alternate;
	}

	.tycoon-urgent {
		animation: tycoon-urgent 0.55s ease-in-out infinite alternate;
	}

	@keyframes tycoon-ping {
		0% {
			opacity: 0.7;
			transform: scale(0.8);
		}
		100% {
			opacity: 0;
			transform: scale(1.45);
		}
	}

	@keyframes tycoon-siren {
		from {
			rotate: -6deg;
			opacity: 0.16;
		}
		to {
			rotate: 6deg;
			opacity: 0.3;
		}
	}

	@keyframes tycoon-urgent {
		from {
			box-shadow: var(--shadow-hard);
		}
		to {
			box-shadow: 4px 4px 0 var(--color-tie-red);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tycoon-ping::after,
		.tycoon-siren,
		.tycoon-urgent {
			animation: none;
		}

		.tycoon-fuse {
			transition: none;
		}
	}
</style>
