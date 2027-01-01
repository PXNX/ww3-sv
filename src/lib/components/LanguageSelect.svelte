<!--
	Language picker as one DaisyUI dropdown. The trigger shows the current locale; opening it
	reveals the other five with the selected one marked. Closes on outside click or Escape.
-->
<script lang="ts">
	import { LOCALE_NAMES } from '#lib/i18n.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, isLocale, locales, setLocale } from '#lib/paraglide/runtime.js';
	import IconCheck from '~icons/lucide/check';
	import IconChevronDown from '~icons/lucide/chevron-down';
	import IconLanguages from '~icons/lucide/languages';

	let open = $state(false);
	let trigger: HTMLElement | undefined = $state();

	const current = $derived(getLocale());

	function choose(locale: string) {
		open = false;
		if (isLocale(locale)) setLocale(locale);
	}

	$effect(() => {
		if (!open) return;

		function onPointerDown(event: PointerEvent) {
			if (!(event.target instanceof Element) || !event.target.closest('.dropdown')) {
				open = false;
			}
		}

		function onKeyDown(event: KeyboardEvent) {
			if (event.key !== 'Escape') return;
			open = false;
			// Closing from the list puts the focus back on the trigger, not on the body
			trigger?.focus();
		}

		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	});
</script>

<details class="dropdown w-full" bind:open>
	<summary
		bind:this={trigger}
		aria-label="{m.language_label()}: {LOCALE_NAMES[current]}"
		class="btn-chunky min-h-10 w-full list-none justify-between px-3 py-2 text-base [&::-webkit-details-marker]:hidden"
	>
		<span class="flex min-w-0 items-center gap-2">
			<IconLanguages class="size-5 shrink-0 text-flag-blue" aria-hidden="true" />
			<span class="truncate" lang={current}>{LOCALE_NAMES[current]}</span>
		</span>
		<IconChevronDown
			class="size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none {open
				? 'rotate-180'
				: ''}"
			aria-hidden="true"
		/>
	</summary>

	<ul
		class="dropdown-content menu panel z-30 mt-2 w-full gap-1 p-2"
		aria-label={m.language_label()}
	>
		{#each locales as locale (locale)}
			{@const selected = current === locale}
			<li>
				<button
					type="button"
					class="flex min-h-9 w-full items-center justify-between gap-2 rounded-[10px_6px_9px_7px] px-3 py-2 text-start font-display text-base font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-dashed {selected
						? 'bg-explosion-yellow hover:bg-explosion-yellow focus-visible:outline-current'
						: 'hover:bg-sand/60 focus-visible:outline-tie-red'}"
					lang={locale}
					aria-current={selected ? 'true' : undefined}
					onclick={() => choose(locale)}
				>
					<span class="truncate">{LOCALE_NAMES[locale]}</span>
					{#if selected}
						<IconCheck class="size-4 shrink-0" aria-hidden="true" />
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</details>
