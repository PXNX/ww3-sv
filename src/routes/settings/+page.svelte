<!--
	Settings in the Field HQ system: appearance, sound, haptics and language in one control panel,
	with quick links to the version history, diagnostics and admin statistics beside the satire note
	and legal documents. `/about` redirects here to the #about section.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { clipPreload } from '#lib/sound/preload.svelte.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { appearance, THEME_CHOICES, type ThemeChoice } from '#lib/stores/appearance.svelte.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import LanguageSelect from '#lib/components/LanguageSelect.svelte';
	import { LEGAL_PAGES } from '#lib/legal/pages.js';
	import { LEGAL_HREFS } from '#lib/legal/paths.js';
	import IconChart from '~icons/lucide/chart-column';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconClock from '~icons/lucide/clock';
	import IconLanguages from '~icons/lucide/languages';
	import IconMoon from '~icons/lucide/moon';
	import IconPalette from '~icons/lucide/palette';
	import IconRadar from '~icons/lucide/radar';
	import IconSun from '~icons/lucide/sun';
	import IconVibrate from '~icons/lucide/vibrate';
	import IconVolume1 from '~icons/lucide/volume-1';
	import IconVolume2 from '~icons/lucide/volume-2';
	import IconVolumeX from '~icons/lucide/volume-x';

	const look = appearance();
	const sound = soundManager();
	const hapticFeedback = haptic();
	const account = telegram();

	const THEME_LABELS: Record<ThemeChoice, () => string> = {
		light: m.settings_theme_light,
		dark: m.settings_theme_dark
	};

	const THEME_ICONS = {
		light: IconSun,
		dark: IconMoon
	} as const;

	const percent = $derived(sound.muted ? 0 : Math.round(sound.volume * 100));
	const VolumeIcon = $derived(
		sound.muted || sound.volume === 0 ? IconVolumeX : sound.volume < 0.5 ? IconVolume1 : IconVolume2
	);

	function toggleSound() {
		sound.toggleMuted();
		// Unmuting is the first moment prefetching makes sense for someone who started muted
		if (!sound.muted) clipPreload().start();
	}

	function onVolume(event: Event & { currentTarget: HTMLInputElement }) {
		const value = Number(event.currentTarget.value) / 100;
		// Moving the slider is asking for sound, so it also switches a muted game back on
		if (sound.muted && value > 0) toggleSound();
		sound.setVolume(value);
	}

	// Lets go of the slider: a short sound shows how loud it is now
	function onVolumeDone() {
		sound.play('chime');
	}
</script>

<svelte:head>
	<title>{m.settings_title()} | {APP_NAME}</title>
</svelte:head>

<main class="page-shell">
	<PageHeader title={m.settings_title()} />

	<div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] xl:items-start xl:gap-6">
		<div class="flex min-w-0 flex-col gap-5">
			<section class="panel flex flex-col divide-y-2 divide-ink/10" aria-label={m.settings_title()}>
				<!-- Appearance -->
				<div
					class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5"
				>
					<div class="flex min-w-0 items-start gap-3">
						<span
							class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
						>
							<IconPalette class="size-5" aria-hidden="true" />
						</span>
						<div class="min-w-0">
							<span
								id="settings-appearance"
								class="block font-display text-lg leading-tight font-bold"
							>
								{m.settings_appearance()}
							</span>
							<span class="mt-0.5 block text-xs leading-snug opacity-70">
								{m.settings_theme_hint()}
							</span>
						</div>
					</div>
					<div
						class="grid w-full grid-cols-2 gap-2 sm:w-auto sm:shrink-0"
						role="group"
						aria-labelledby="settings-appearance"
					>
						{#each THEME_CHOICES as choice (choice)}
							{@const Icon = THEME_ICONS[choice]}
							<button
								type="button"
								class="btn-chunky min-h-10 px-3 py-2 text-sm"
								class:bg-explosion-yellow={look.choice === choice}
								aria-pressed={look.choice === choice}
								onclick={() => look.set(choice)}
							>
								<Icon class="size-4" aria-hidden="true" />
								{THEME_LABELS[choice]()}
							</button>
						{/each}
					</div>
				</div>

				<!-- Volume: the speaker is the mute button -->
				<div
					class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5"
				>
					<div class="flex min-w-0 items-center gap-3">
						<button
							type="button"
							class="btn-chunky size-11 shrink-0 rounded-full p-0"
							aria-pressed={!sound.muted}
							aria-label={sound.muted ? m.settings_sound_off() : m.settings_sound_on()}
							onclick={toggleSound}
						>
							<VolumeIcon class="size-5" aria-hidden="true" />
						</button>
						<div class="min-w-0">
							<label
								for="settings-volume"
								class="block font-display text-lg leading-tight font-bold"
							>
								{m.settings_sound()}
							</label>
							<span class="text-xs font-bold tabular-nums opacity-70" dir="ltr">{percent}%</span>
						</div>
					</div>
					<div class="flex min-w-0 items-center sm:w-60 sm:shrink-0">
						<input
							id="settings-volume"
							type="range"
							class="range range-touch w-full range-sm"
							min="0"
							max="100"
							step="1"
							value={percent}
							aria-valuetext={`${percent}%`}
							oninput={onVolume}
							onchange={onVolumeDone}
						/>
					</div>
				</div>

				<!-- Vibration -->
				<div class="flex items-center justify-between gap-4 p-4 sm:p-5">
					<label for="settings-haptic" class="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
						<span
							class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
						>
							<IconVibrate class="size-5" aria-hidden="true" />
						</span>
						<span class="min-w-0">
							<span class="block font-display text-lg leading-tight font-bold">
								{m.settings_haptic()}
							</span>
							<span class="mt-0.5 block text-xs leading-snug opacity-70">
								{m.settings_haptic_hint()}
							</span>
						</span>
					</label>
					<div class="flex shrink-0 items-center gap-2">
						<span class="hidden text-xs font-bold opacity-70 sm:inline">
							{hapticFeedback.enabled ? m.settings_haptic_on() : m.settings_haptic_off()}
						</span>
						<input
							id="settings-haptic"
							type="checkbox"
							class="toggle min-h-8 min-w-12 shrink-0"
							role="switch"
							checked={hapticFeedback.enabled}
							onchange={() => hapticFeedback.toggle()}
						/>
					</div>
				</div>

				<!-- Language -->
				<div
					class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5"
				>
					<div class="flex min-w-0 items-start gap-3">
						<span
							class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
						>
							<IconLanguages class="size-5" aria-hidden="true" />
						</span>
						<p class="font-display text-lg leading-tight font-bold">{m.language_label()}</p>
					</div>
					<div class="relative z-20 w-full sm:w-60 sm:shrink-0">
						<LanguageSelect />
					</div>
				</div>
			</section>
		</div>

		<aside class="grid gap-5 md:grid-cols-2 xl:flex xl:min-w-0 xl:flex-col">
			<nav
				class="panel flex flex-col divide-y-2 divide-ink/10 md:col-span-2 xl:col-span-1"
				aria-label={m.nav_menu()}
			>
				<!-- Version history: the page the automatic "what's new" nudge opens too -->
				<a
					href={resolve('/changelog')}
					class="flex min-h-12 items-center gap-3 p-4 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
					>
						<IconClock class="size-5" aria-hidden="true" />
					</span>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="font-display text-base leading-tight font-bold">{m.changelog_title()}</span
						>
						<span class="text-xs leading-snug opacity-70">{m.changelog_settings_hint()}</span>
					</span>
					<IconChevronRight class="size-5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden="true" />
				</a>

				<!-- Local-only diagnostics -->
				<a
					href={resolve('/telemetry')}
					class="flex min-h-12 items-center gap-3 p-4 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
					>
						<IconRadar class="size-5" aria-hidden="true" />
					</span>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="font-display text-base leading-tight font-bold">{m.telemetry_link()}</span>
						<span class="text-xs leading-snug opacity-70">{m.telemetry_subtitle()}</span>
					</span>
					<IconChevronRight class="size-5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden="true" />
				</a>

				{#if account.admin}
					<a
						href={resolve('/admin')}
						class="flex min-h-12 items-center gap-3 p-4 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
					>
						<span
							class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink/20 bg-sand/60"
						>
							<IconChart class="size-5" aria-hidden="true" />
						</span>
						<span class="flex min-w-0 flex-1 flex-col">
							<span class="font-display text-base leading-tight font-bold">{m.admin_link()}</span>
							<span class="text-xs leading-snug opacity-70">{m.admin_link_hint()}</span>
						</span>
						<IconChevronRight
							class="size-5 shrink-0 opacity-60 rtl:rotate-180"
							aria-hidden="true"
						/>
					</a>
				{/if}
			</nav>

			<section id="about" class="panel panel-pad flex scroll-mt-24 flex-col gap-3">
				<h2 class="section-title">{m.about_fiction_heading()}</h2>
				<p class="text-sm leading-relaxed sm:text-base">{m.about_fiction_body()}</p>
				<p class="text-sm leading-relaxed opacity-80 sm:text-base">{m.about_satire_body()}</p>
			</section>

			<section class="panel panel-pad flex flex-col gap-3">
				<h2 class="section-title">{m.about_legal_heading()}</h2>
				<p class="section-hint">{m.about_legal_intro()}</p>
				<ul class="flex flex-col divide-y-2 divide-ink/10">
					{#each LEGAL_PAGES as page (page.id)}
						<li>
							<a
								href={LEGAL_HREFS[page.id]}
								class="flex min-h-12 items-center gap-3 py-2.5 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
							>
								<!-- English-only titles read left to right, also in a right-to-left UI -->
								<span class="flex min-w-0 flex-1 flex-col" lang="en" dir="ltr">
									<span class="font-bold">{page.title()}</span>
									<span class="text-xs leading-snug opacity-70">{page.summary()}</span>
								</span>
								<IconChevronRight
									class="size-5 shrink-0 opacity-60 rtl:rotate-180"
									aria-hidden="true"
								/>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		</aside>
	</div>
</main>
