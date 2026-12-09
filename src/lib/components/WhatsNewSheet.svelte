<!--
	Global "what's new" sheet mounted once in the root layout. Returning players with a newer release
	get it automatically; a fresh install and a game opened from a group chat are left alone. Settings can open the same
	sheet at any time. Opening it marks the newest release as seen, so it is shown only once.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { unseenDays, utcDay } from '#lib/changelog.js';
	import { lastSeenDay, markDaySeen } from '#lib/changelogSeen.js';
	import { days } from '#lib/releases.js';
	import { changelogSheet } from '#lib/stores/changelog.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import ChangelogList from './ChangelogList.svelte';
	import IconX from '~icons/lucide/x';

	let dialog: HTMLDialogElement | undefined = $state();
	let unseen = $state<Set<string>>(new Set());

	onMount(() => {
		// A game opened from a group chat is a quick round in Telegram's game browser, not a visit
		if (telegram().groupGame) return;
		const lastSeen = lastSeenDay();
		// A fresh install starts from today's release, so the next one is news to it
		if (!lastSeen) {
			if (days[0]) markDaySeen(days[0].date);
			return;
		}
		if (unseenDays(days, lastSeen).length) changelogSheet.show();
	});

	// Read the badges before the newest day counts as seen, so they last for this visit.
	$effect(() => {
		if (!changelogSheet.open) return;
		unseen = new Set(unseenDays(days, lastSeenDay()).map((day) => day.date));
		const newest = days[0];
		if (newest) markDaySeen(newest.date);
	});

	$effect(() => {
		if (!dialog) return;
		if (changelogSheet.open && !dialog.open) dialog.showModal();
		else if (!changelogSheet.open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="whats-new-title"
	onclose={() => (changelogSheet.open = false)}
>
	<div
		class="sticker relative modal-box flex max-h-[92dvh] flex-col gap-3 overflow-y-auto rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
		style:--tilt="1deg"
	>
		<div class="flex items-start justify-between gap-3 pe-10">
			<div>
				<h2 id="whats-new-title" class="font-display text-3xl leading-tight font-bold">
					{m.changelog_title()}
				</h2>
			</div>
			<button
				type="button"
				class="btn-chunky absolute end-2 top-2 flex size-9 items-center justify-center rounded-full p-0"
				aria-label={m.changelog_close()}
				onclick={() => dialog?.close()}
			>
				<IconX class="size-4" aria-hidden="true" />
			</button>
		</div>

		<ChangelogList {days} {unseen} today={utcDay()} />

		<a href={resolve('/changelog')} class="btn-chunky self-start px-3 py-1.5 text-sm">
			{m.changelog_all()}
		</a>
	</div>

	<form method="dialog" class="modal-backdrop">
		<button aria-label={m.changelog_close()}>{m.changelog_close()}</button>
	</form>
</dialog>
