<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import { DIFFICULTIES, type Difficulty } from '#lib/game/boxfight/ai.js';
	import { SUPER_COST } from '#lib/game/boxfight/moves.js';
	import { boxfightStartParam } from '#lib/game/boxfight/online.js';
	import { openTelegramLink, telegramAppLink, telegramShareUrl } from '#lib/services/telegram.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';
	import BoxfightCanvas from '#lib/components/BoxfightCanvas.svelte';
	import BoxfightHud from '#lib/components/BoxfightHud.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import { squadResultText } from '#lib/components/squadText.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import { tutorialSteps } from './tutorial.js';

	const game = new BoxfightGame();
	const squadStore = squad();
	const account = telegram();

	let showTutorial = $state(false);
	let notice = $state<string | null>(null);
	let noticeTimer: ReturnType<typeof setTimeout> | undefined;

	function say(text: string | null) {
		clearTimeout(noticeTimer);
		notice = text;
		if (text) noticeTimer = setTimeout(() => (notice = null), 4000);
	}

	onMount(() => {
		game.load();
		game.openLobby();
		showTutorial = firstPlay('boxfight');
		// A squad link opened on this page offers its squad right here
		const join = new URLSearchParams(window.location.search).get('join');
		if (join) game.offerJoin(join);
		return () => {
			clearTimeout(noticeTimer);
			game.closeFriend();
		};
	});

	// The ring is played sideways: starting a fight asks for full screen and a landscape lock,
	// and the rotate card covers the fight where that is refused. The tap that starts it is the
	// gesture the browser needs.
	function startAi(difficulty: Difficulty) {
		void enterLandscape();
		game.startAi(difficulty);
	}

	function startFriend() {
		void enterLandscape();
		game.startFriendFight();
	}

	function quitToSelect() {
		leaveLandscape();
		game.quitToSelect();
	}

	onDestroy(() => leaveLandscape());

	/** The fighter the player controls: the left one against the computer, the right one as guest */
	const mySide = $derived(game.role === 'guest' ? 1 : 0);
	const mySuper = $derived(game.superMeter[mySide]);
	const selfName = $derived(account.user?.firstName ?? m.boxfight_you());
	const names = $derived<[string, string]>(
		game.mode !== 'friend'
			? [selfName, m.boxfight_opponent()]
			: game.role === 'guest'
				? [game.peerName || m.boxfight_opponent(), selfName]
				: [selfName, game.peerName || m.boxfight_opponent()]
	);
	const squadReady = $derived(squadStore.inSquad && squadStore.members.length >= 2);

	async function invite(friendId: string) {
		say(squadResultText(await squadStore.invite(friendId)));
	}

	async function accept(inviteId: string) {
		say(squadResultText(await squadStore.accept(inviteId)));
	}

	async function decline(inviteId: string) {
		say(squadResultText(await squadStore.decline(inviteId)));
	}

	async function leaveSquad() {
		say(squadResultText(await squadStore.leave()));
	}

	async function joinLink() {
		say(squadResultText(await squadStore.joinLink()));
	}

	/** Shares the squad link, which opens this lobby on the other side */
	async function shareSquad() {
		const link = await squadStore.link();
		if (typeof link === 'string') {
			say(squadResultText(link));
			return;
		}
		const dev = squadStore.mode === 'local';
		const url = dev
			? `${window.location.origin}/play/boxfight?squad=dev&join=${link.code}`
			: telegramAppLink(boxfightStartParam(link.code));
		if (account.inTelegram) {
			await openTelegramLink(telegramShareUrl(url, m.boxfight_share_text()));
			return;
		}
		try {
			await navigator.clipboard.writeText(url);
			say(m.squad_share_copied());
		} catch {
			say(url);
		}
	}

	function press(control: 'left' | 'right' | 'block', down: boolean) {
		game.setHeld(control, down);
	}

	function difficultyLabel(difficulty: Difficulty): string {
		switch (difficulty) {
			case 'easy':
				return m.boxfight_difficulty_easy();
			case 'hard':
				return m.boxfight_difficulty_hard();
			default:
				return m.boxfight_difficulty_normal();
		}
	}
</script>

<svelte:head>
	<title>{m.mode_boxfight_name()}</title>
</svelte:head>

{#if game.screen === 'select'}
	<main
		class="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pt-[calc(1rem+var(--top-inset))] pb-6"
	>
		<header class="flex items-center justify-between gap-2">
			<a href="/" class="btn-chunky px-3 py-1.5 text-sm">{m.game_back()}</a>
			<button
				type="button"
				class="btn-chunky px-3 py-1.5 text-sm"
				onclick={() => (showTutorial = true)}
			>
				<IconHelp class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">{m.boxfight_help_button()}</span>
			</button>
		</header>

		<section
			class="rounded-[14px_8px_16px_10px] border-3 border-ink bg-banner-slate px-4 pt-3 pb-4 text-paper shadow-[4px_4px_0_var(--color-ink)]"
		>
			<h1 class="text-3xl leading-tight font-bold sm:text-4xl">{m.mode_boxfight_name()}</h1>
			<p class="mt-1 text-sm opacity-90 sm:text-base">{m.boxfight_select_title()}</p>
		</section>

		<section
			class="rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-4 shadow-[4px_4px_0_var(--color-ink)]"
			aria-labelledby="boxfight-ai-heading"
		>
			<h2 id="boxfight-ai-heading" class="text-xl font-bold">{m.boxfight_vs_computer()}</h2>
			<div class="mt-3 flex flex-wrap gap-2">
				{#each DIFFICULTIES as difficulty (difficulty)}
					<button
						type="button"
						class="btn-chunky px-3 py-2 {difficulty === 'normal' ? 'bg-explosion-yellow' : ''}"
						onclick={() => startAi(difficulty)}
					>
						{difficultyLabel(difficulty)}
					</button>
				{/each}
			</div>
		</section>

		<section
			class="rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-4 shadow-[4px_4px_0_var(--color-ink)]"
			aria-labelledby="boxfight-friend-heading"
		>
			<h2 id="boxfight-friend-heading" class="text-xl font-bold">{m.boxfight_vs_friend()}</h2>
			{#if squadStore.availability !== 'ready'}
				{#if !squadStore.loading}
					<p class="mt-2 text-sm opacity-80">
						{squadStore.availability === 'signed-out'
							? m.friends_signed_out()
							: m.friends_unavailable()}
					</p>
				{/if}
			{:else if !squadStore.inSquad}
				<p class="mt-1 text-sm opacity-80">{m.boxfight_friend_alone()}</p>
				{#if squadStore.onlineFriends.length > 0}
					<p class="mt-3 text-xs font-bold tracking-wide uppercase opacity-70">
						{m.squad_online_friends()}
					</p>
					<div class="mt-1 flex flex-wrap gap-2">
						{#each squadStore.onlineFriends as friend (friend.id)}
							<button
								type="button"
								class="btn-chunky px-3 py-1.5 text-sm"
								disabled={squadStore.invited(friend.id)}
								onclick={() => invite(friend.id)}
							>
								{friend.name}
							</button>
						{/each}
					</div>
				{:else}
					<p class="mt-2 text-sm opacity-70">{m.squad_no_online()}</p>
				{/if}
				{#each squadStore.pendingInvites as invite (invite.id)}
					<div
						class="mt-2 flex items-center gap-2 rounded-lg border-2 border-ink bg-sand/50 px-2 py-1.5"
					>
						<span class="min-w-0 flex-1 truncate text-sm"
							>{m.squad_invite_from({ name: invite.from.name })}</span
						>
						<button
							type="button"
							class="btn-chunky px-2 py-1 text-xs"
							onclick={() => accept(invite.id)}
						>
							{m.squad_invite_accept()}
						</button>
						<button
							type="button"
							class="btn-chunky px-2 py-1 text-xs"
							onclick={() => decline(invite.id)}
						>
							{m.squad_invite_decline()}
						</button>
					</div>
				{/each}
				{#if squadStore.joinCode}
					<div class="mt-2 flex items-center gap-2">
						<button type="button" class="btn-chunky px-3 py-1.5 text-sm" onclick={joinLink}>
							{m.squad_link_title()}
						</button>
						<button
							type="button"
							class="text-xs underline decoration-ink/40 underline-offset-2"
							onclick={() => squadStore.dismissJoin()}
						>
							{m.squad_close()}
						</button>
					</div>
				{/if}
			{:else}
				<div class="mt-2 flex flex-wrap gap-1.5">
					{#each squadStore.members as member (member.id)}
						<span class="rounded-md border-2 border-ink bg-sand px-2 py-1 text-sm font-bold">
							{member.id === squadStore.you ? m.squad_you() : member.name}
							{#if member.id === squadStore.squad?.leaderId}
								<span class="ms-1 text-[10px] font-normal uppercase opacity-70"
									>{m.squad_leader()}</span
								>
							{/if}
						</span>
					{/each}
				</div>
				{#if squadReady}
					{#if squadStore.isLeader}
						<button
							type="button"
							class="btn-chunky mt-3 bg-explosion-yellow px-4 py-2"
							onclick={startFriend}
						>
							{m.boxfight_friend_enter()}
						</button>
					{:else}
						<p class="mt-3 text-sm font-bold">{m.boxfight_friend_waiting()}</p>
					{/if}
				{:else}
					<p class="mt-2 text-sm opacity-80">{m.boxfight_friend_need_squad()}</p>
				{/if}
				<div class="mt-3 flex flex-wrap gap-2">
					<button type="button" class="btn-chunky px-3 py-1.5 text-sm" onclick={shareSquad}>
						{m.squad_share()}
					</button>
					<button type="button" class="btn-chunky px-3 py-1.5 text-sm" onclick={leaveSquad}>
						{m.squad_leave()}
					</button>
				</div>
			{/if}
			{#if notice}
				<p class="mt-2 text-xs font-semibold" role="status">{notice}</p>
			{/if}
		</section>

		<section
			class="flex flex-wrap items-center justify-between gap-2 rounded-[14px_8px_16px_10px] border-3 border-ink bg-khaki/30 px-4 py-3 shadow-[4px_4px_0_var(--color-ink)]"
		>
			<p class="text-sm font-bold">
				{m.boxfight_record({
					wins: game.record.wins,
					losses: game.record.losses,
					streak: game.record.streak,
					best: game.record.bestStreak
				})}
			</p>
			{#if game.best !== null}
				<p class="text-sm opacity-80">{m.boxfight_best_score({ score: game.best })}</p>
			{/if}
		</section>
	</main>
{:else}
	<GameShell
		title={m.mode_boxfight_name()}
		wide
		compact
		confirmLeave={game.phase === 'fight' && !game.showResult}
	>
		{#snippet actions()}
			<button
				type="button"
				class="btn-chunky px-2 py-1.5 text-sm sm:px-3"
				aria-label={m.boxfight_help_button()}
				onclick={() => {
					game.setPaused(true);
					showTutorial = true;
				}}
			>
				<IconHelp class="size-4" aria-hidden="true" />
			</button>
			<button
				type="button"
				class="btn-chunky px-2 py-1.5 text-sm sm:px-3"
				aria-label={game.paused ? m.game_resume() : m.game_pause()}
				onclick={() => game.setPaused(!game.paused)}
			>
				{#if game.paused}
					<IconPlay class="size-4" aria-hidden="true" />
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
				{/if}
			</button>
		{/snippet}

		<!-- The HUD lies over the top of the ring, so the arena keeps the whole height -->
		<div class="relative min-h-[120px] flex-1" data-tutorial="ring">
			<BoxfightCanvas {game} {names} />
			<div
				class="pointer-events-none absolute inset-x-0 top-0 z-10 bg-linear-to-b from-ink/70 via-ink/30 to-transparent px-2 pt-1.5 pb-5"
			>
				<BoxfightHud {game} {names} />
			</div>
			{#if game.combo > 1}
				<div class="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
					<span
						class="pop-in inline-block rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5 font-display text-sm font-bold"
					>
						{m.boxfight_combo({ count: game.combo })}
					</span>
				</div>
			{/if}
		</div>

		<!-- Two thumbs: movement and defence on the left, punches and the super on the right -->
		<div
			class="mx-auto flex w-full max-w-md flex-wrap items-stretch justify-between gap-1.5 min-[560px]:max-w-2xl"
			data-tutorial="controls"
			role="group"
			aria-label={m.boxfight_controls_label()}
		>
			<div class="grid w-full grid-cols-4 gap-1.5 min-[560px]:w-auto min-[560px]:flex-1">
				<button
					type="button"
					class="btn-chunky min-h-12 touch-none bg-paper px-2 py-2 text-lg"
					aria-label={m.boxfight_left()}
					onpointerdown={() => press('left', true)}
					onpointerup={() => press('left', false)}
					onpointerleave={() => press('left', false)}
					onpointercancel={() => press('left', false)}
				>
					←
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 touch-none bg-paper px-2 py-2 text-lg"
					aria-label={m.boxfight_right()}
					onpointerdown={() => press('right', true)}
					onpointerup={() => press('right', false)}
					onpointerleave={() => press('right', false)}
					onpointercancel={() => press('right', false)}
				>
					→
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 touch-none bg-flag-blue/25 px-2 py-2 text-sm"
					onpointerdown={() => press('block', true)}
					onpointerup={() => press('block', false)}
					onpointerleave={() => press('block', false)}
					onpointercancel={() => press('block', false)}
				>
					{m.boxfight_block()}
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 bg-flag-blue/25 px-2 py-2 text-sm"
					onclick={() => game.pressDodge()}
				>
					{m.boxfight_dodge()}
				</button>
			</div>
			<div class="grid w-full grid-cols-4 gap-1.5 min-[560px]:w-auto min-[560px]:flex-1">
				<button
					type="button"
					class="btn-chunky min-h-12 bg-explosion-yellow px-2 py-2 text-sm"
					onclick={() => game.pressMove('jab')}
				>
					{m.boxfight_jab()}
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 bg-explosion-yellow px-2 py-2 text-sm"
					onclick={() => game.pressMove('hook')}
				>
					{m.boxfight_hook()}
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 bg-explosion-yellow px-2 py-2 text-sm"
					onclick={() => game.pressMove('grapple')}
				>
					{m.boxfight_grapple()}
				</button>
				<button
					type="button"
					class="btn-chunky min-h-12 px-2 py-2 text-sm {mySuper >= SUPER_COST
						? 'bg-tie-red text-paper ring-2 ring-explosion-yellow'
						: 'opacity-50'}"
					disabled={mySuper < SUPER_COST}
					onclick={() => game.pressMove('super')}
				>
					{m.boxfight_super()}
				</button>
			</div>
		</div>

		<!-- The ring is played sideways: held upright, the fight waits behind the rotate card -->
		<RotateHint onportrait={(upright) => upright && game.setPaused(true)} />

		{#if game.paused}
			<PauseOverlay onResume={() => game.setPaused(false)} hint="">
				{#if game.mode === 'ai'}
					<button
						type="button"
						class="btn-chunky px-3 py-2"
						onclick={() => startAi(game.difficulty)}
					>
						{m.boxfight_restart()}
					</button>
				{:else if game.role === 'host'}
					<button type="button" class="btn-chunky px-3 py-2" onclick={() => game.rematchFriend()}>
						{m.boxfight_rematch()}
					</button>
				{/if}
				<button type="button" class="btn-chunky px-3 py-2" onclick={quitToSelect}>
					{m.boxfight_to_lobby()}
				</button>
			</PauseOverlay>
		{/if}
	</GameShell>

	<GameOverModal
		open={game.showResult && game.mode === 'ai'}
		mode="boxfight"
		modeName={m.mode_boxfight_name()}
		score={game.score}
		isNewBest={game.isNewBest}
		outcome={game.matchWinner === 0 ? 'won' : 'lost'}
		title={game.matchWinner === 0
			? m.boxfight_win()
			: game.matchWinner === null
				? m.boxfight_draw()
				: m.boxfight_lose()}
		onRetry={() => startAi(game.difficulty)}
	/>

	{#if game.showResult && game.mode === 'friend'}
		<div class="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4">
			<div
				class="w-full max-w-sm rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-5 text-center shadow-[6px_6px_0_var(--color-ink)]"
				role="dialog"
				aria-modal="true"
				aria-label={m.boxfight_result()}
				tabindex="-1"
			>
				<h2 class="text-2xl font-bold">
					{game.matchWinner === null
						? m.boxfight_draw()
						: game.matchWinner === mySide
							? m.boxfight_win()
							: m.boxfight_lose()}
				</h2>
				<div class="mt-4 flex flex-col gap-2">
					{#if game.role === 'host'}
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-3 py-2"
							onclick={() => game.rematchFriend()}
						>
							{m.boxfight_rematch()}
						</button>
					{/if}
					<button type="button" class="btn-chunky px-3 py-2" onclick={quitToSelect}>
						{m.boxfight_to_lobby()}
					</button>
				</div>
			</div>
		</div>
	{/if}
{/if}

<InteractiveTutorial
	open={showTutorial}
	title={m.boxfight_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.game_back()}
	onclose={() => {
		showTutorial = false;
		if (game.paused && game.screen === 'play') game.setPaused(false);
	}}
/>
