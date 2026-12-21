<script lang="ts">
	import { onDestroy, onMount, type Component } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import { DIFFICULTIES, type Difficulty } from '#lib/game/boxfight/ai.js';
	import {
		BLUE_LOOK,
		contenderOf,
		isUnlocked,
		LADDER,
		RED_LOOK,
		type BoxerLook,
		type ContenderId
	} from '#lib/game/boxfight/ladder.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { SUPER_COST, type MoveId } from '#lib/game/boxfight/moves.js';
	import { boxfightStartParam } from '#lib/game/boxfight/online.js';
	import { openTelegramLink, telegramAppLink, telegramShareUrl } from '#lib/services/telegram.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';
	import BoxerPortrait from '#lib/components/BoxerPortrait.svelte';
	import BoxfightCanvas from '#lib/components/BoxfightCanvas.svelte';
	import BoxfightHud from '#lib/components/BoxfightHud.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import { squadResultText } from '#lib/components/squadText.js';
	import IconArrowLeft from '~icons/lucide/arrow-left';
	import IconArrowRight from '~icons/lucide/arrow-right';
	import IconCheck from '~icons/lucide/check';
	import IconCrown from '~icons/lucide/crown';
	import IconDodge from '~icons/lucide/wind';
	import IconFist from '~icons/lucide/hand-fist';
	import IconLock from '~icons/lucide/lock';
	import IconShield from '~icons/lucide/shield';
	import IconSlam from '~icons/lucide/arrow-down-to-line';
	import IconSwords from '~icons/lucide/swords';
	import IconZap from '~icons/lucide/zap';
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
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_boxfight?: BoxfightGame }).__ww3_boxfight = game;
		}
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

	function startContender(id: ContenderId) {
		void enterLandscape();
		game.startContender(id);
	}

	function challenge(id: string) {
		void enterLandscape();
		game.challenge(id);
	}

	function quitToSelect() {
		leaveLandscape();
		game.quitToSelect();
	}

	onDestroy(() => leaveLandscape());

	const mySide = $derived(game.mySide);
	const mySuper = $derived(game.superMeter[mySide]);
	const selfName = $derived(account.user?.firstName ?? m.boxfight_you());

	const CONTENDER_NAMES: Record<ContenderId, () => string> = {
		tiger: m.boxfight_tiger_name,
		haymaker: m.boxfight_haymaker_name,
		auditor: m.boxfight_auditor_name,
		veto: m.boxfight_veto_name,
		curtain: m.boxfight_curtain_name,
		champ: m.boxfight_champ_name
	};
	const CONTENDER_QUIPS: Record<ContenderId, () => string> = {
		tiger: m.boxfight_tiger_quip,
		haymaker: m.boxfight_haymaker_quip,
		auditor: m.boxfight_auditor_quip,
		veto: m.boxfight_veto_quip,
		curtain: m.boxfight_curtain_quip,
		champ: m.boxfight_champ_quip
	};

	const rivalName = $derived(
		game.mode === 'friend'
			? game.peerName || m.boxfight_opponent()
			: game.contender
				? CONTENDER_NAMES[game.contender]()
				: m.boxfight_opponent()
	);
	const names = $derived<[string, string]>(
		mySide === 1 ? [rivalName, selfName] : [selfName, rivalName]
	);

	/** The player boxes as their own agent; a friend's skin comes with their shared look */
	const looks = $derived.by<[BoxerLook, BoxerLook]>(() => {
		const own = avatar().shown;
		// Without a look of their own the player keeps the corner's, not the grey silhouette
		const mine = avatar().anonymous ? {} : { skin: own.skin, hair: own.hairColor };
		if (game.mode === 'ai') {
			const rival = game.contender ? contenderOf(game.contender).look : BLUE_LOOK;
			return [{ ...RED_LOOK, ...mine }, rival];
		}
		const other = squadStore.members.find((member) => member.name === game.peerName)?.look;
		const theirs = other ? { skin: other.skin, hair: other.hairColor } : {};
		return mySide === 1
			? [
					{ ...RED_LOOK, ...theirs },
					{ ...BLUE_LOOK, ...mine }
				]
			: [
					{ ...RED_LOOK, ...mine },
					{ ...BLUE_LOOK, ...theirs }
				];
	});

	/** Height of the control row over the ring's bottom edge */
	let controlsHeight = $state(0);

	/** After a won ladder fight: the one who waits next */
	const nextContender = $derived.by(() => {
		if (!game.contender || game.matchWinner !== 0) return null;
		const next = LADDER[LADDER.findIndex((entry) => entry.id === game.contender) + 1];
		return next && LADDER.indexOf(next) <= game.beaten ? next.id : null;
	});

	const imDown = $derived(game.phase === 'count' && game.downSide === mySide);
	const mates = $derived(squadStore.members.filter((member) => member.id !== squadStore.you));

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

{#snippet face(label: string, Icon: Component, wide: boolean)}
	<Icon class="size-5 min-[700px]:size-6" aria-hidden="true" />
	{#if wide}
		<span class="block max-w-full truncate text-[10px] leading-none font-bold">{label}</span>
	{/if}
{/snippet}

{#snippet hold(
	control: 'left' | 'right' | 'block',
	label: string,
	Icon: Component,
	tone: string,
	wide: boolean
)}
	<button
		type="button"
		class="pad {tone}"
		aria-label={label}
		onpointerdown={(event) => {
			event.currentTarget.setPointerCapture?.(event.pointerId);
			press(control, true);
		}}
		onpointerup={() => press(control, false)}
		onpointercancel={() => press(control, false)}
		oncontextmenu={(event) => event.preventDefault()}
	>
		{@render face(label, Icon, wide)}
	</button>
{/snippet}

<!-- A punch lands on the press, not on the release; a keyboard's click has no pointer before it -->
{#snippet tap(label: string, Icon: Component, tone: string, act: () => void, disabled = false)}
	<button
		type="button"
		class="pad {tone}"
		aria-label={label}
		{disabled}
		onpointerdown={act}
		onclick={(event) => event.detail === 0 && act()}
		oncontextmenu={(event) => event.preventDefault()}
	>
		{@render face(label, Icon, true)}
	</button>
{/snippet}

{#snippet punch(move: MoveId, label: string, Icon: Component)}
	{@render tap(label, Icon, 'bg-explosion-yellow', () => game.pressMove(move))}
{/snippet}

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
			<h2 id="boxfight-ai-heading" class="flex items-center gap-2 text-xl font-bold">
				<IconCrown class="size-5" aria-hidden="true" />
				{m.boxfight_ladder_title()}
			</h2>
			<p class="mt-0.5 text-sm opacity-80">
				{game.beaten >= LADDER.length ? m.boxfight_ladder_champion() : m.boxfight_ladder_hint()}
			</p>
			<ol class="mt-3 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:grid-cols-3">
				{#each LADDER as entry, index (entry.id)}
					{@const open = isUnlocked(index, game.beaten)}
					{@const next = index === game.beaten}
					<li>
						<button
							type="button"
							class="rung group relative flex h-full w-full items-center gap-2 overflow-hidden rounded-[12px_6px_13px_8px] border-3 border-ink p-2 text-start shadow-[3px_3px_0_var(--color-ink)] {next
								? 'bg-explosion-yellow'
								: open
									? 'bg-sand'
									: 'bg-ink/15'}"
							disabled={!open}
							title={open ? undefined : m.boxfight_ladder_locked()}
							onclick={() => startContender(entry.id)}
						>
							<span
								class="grid size-14 shrink-0 place-items-center overflow-hidden rounded-[9px_4px_10px_6px] border-2 border-ink"
								style:background-color={open ? entry.look.kitDark : '#777'}
								class:dark={!open}
							>
								<BoxerPortrait look={entry.look} size={56} />
							</span>
							<span class="min-w-0 flex-1">
								<span class="block leading-tight font-bold" dir="auto"
									>{index + 1}. {CONTENDER_NAMES[entry.id]()}</span
								>
								<span class="mt-0.5 block text-xs leading-snug opacity-80" dir="auto">
									{open ? CONTENDER_QUIPS[entry.id]() : m.boxfight_ladder_locked()}
								</span>
							</span>
							<span
								class="absolute end-1 top-1 grid size-5 place-items-center rounded-full border-2 border-ink {index <
								game.beaten
									? 'bg-khaki'
									: 'bg-paper'}"
								aria-hidden="true"
							>
								{#if index < game.beaten}
									<IconCheck class="size-3" />
								{:else if open}
									<IconSwords class="size-3" />
								{:else}
									<IconLock class="size-3" />
								{/if}
							</span>
							<span class="sr-only">
								{index < game.beaten
									? m.boxfight_ladder_beaten()
									: next
										? m.boxfight_ladder_next()
										: ''}
							</span>
						</button>
					</li>
				{/each}
			</ol>
			<h3 class="mt-4 text-sm font-bold">{m.boxfight_sparring()}</h3>
			<div class="mt-1.5 flex flex-wrap gap-2">
				{#each DIFFICULTIES as difficulty (difficulty)}
					<button
						type="button"
						class="btn-chunky px-3 py-1.5 text-sm"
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
				{#each mates as mate (mate.id)}
					{@const presence = game.atRing[mate.id]}
					<div
						class="mt-2 flex flex-wrap items-center gap-2 rounded-[10px_5px_11px_6px] border-2 border-ink p-2 {presence ===
						'free'
							? 'bg-khaki/40'
							: 'bg-sand/50'}"
					>
						<span
							class="size-2.5 shrink-0 rounded-full border border-ink {presence === 'free'
								? 'bg-khaki'
								: presence === 'busy'
									? 'bg-explosion-yellow'
									: 'bg-ink/25'}"
							aria-hidden="true"
						></span>
						<span class="min-w-0 flex-1 text-sm">
							<strong class="block truncate" dir="auto">{mate.name}</strong>
							<span class="block text-xs leading-snug opacity-80">
								{presence === 'free'
									? m.boxfight_member_ready()
									: presence === 'busy'
										? m.boxfight_member_busy()
										: m.boxfight_member_away()}
							</span>
						</span>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-3 py-2 text-sm"
							disabled={presence !== 'free'}
							onclick={() => challenge(mate.id)}
						>
							<IconSwords class="size-4" aria-hidden="true" />
							{m.boxfight_challenge({ name: mate.name })}
						</button>
					</div>
				{:else}
					<p class="mt-2 text-sm opacity-80">{m.boxfight_friend_need_squad()}</p>
				{/each}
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
	<GameShell title={m.mode_boxfight_name()} immersive landscape confirmLeave={!game.showResult}>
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

		<div class="relative h-full min-h-0 flex-1" data-tutorial="ring" data-playfield>
			<BoxfightCanvas {game} {names} {looks} bottomInset={controlsHeight} />
			<div class="hud pointer-events-none absolute z-10">
				<BoxfightHud {game} {names} kits={[looks[0].kit, looks[1].kit]} />
			</div>

			{#if game.phase === 'count' && !game.showResult}
				<div
					class="pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center gap-1.5 px-4 text-center"
					style:bottom="{controlsHeight + 14}px"
				>
					{#if imDown}
						<button
							type="button"
							class="mash btn-chunky pointer-events-auto touch-none bg-tie-red px-8 py-3 text-2xl text-paper"
							onpointerdown={() => game.pressMove('jab')}
							onclick={(event) => event.detail === 0 && game.pressMove('jab')}
						>
							{m.boxfight_get_up()}
						</button>
						<p class="text-xs font-bold text-white drop-shadow-[0_1px_0_#000]">
							{m.boxfight_get_up_hint()}
						</p>
					{:else}
						<p
							class="font-display text-xl font-bold text-white drop-shadow-[0_2px_0_#000]"
							role="status"
						>
							{m.boxfight_down({ name: rivalName })}
						</p>
					{/if}
					<div class="h-3.5 w-56 overflow-hidden rounded-full border-2 border-ink bg-ink/70">
						<div class="h-full bg-explosion-yellow" style:width="{game.rise}%"></div>
					</div>
				</div>
			{/if}

			<!-- Two thumbs: movement and defence on the left, punches and the super on the right -->
			<div
				class="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-between gap-2 px-[max(0.6rem,env(safe-area-inset-left))] pt-1 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
				bind:clientHeight={controlsHeight}
				data-tutorial="controls"
				role="group"
				aria-label={m.boxfight_controls_label()}
			>
				<div class="flex gap-1.5">
					{@render hold('left', m.boxfight_left(), IconArrowLeft, 'bg-paper', false)}
					{@render hold('right', m.boxfight_right(), IconArrowRight, 'bg-paper', false)}
					{@render hold('block', m.boxfight_block(), IconShield, 'bg-sky', true)}
					{@render tap(m.boxfight_dodge(), IconDodge, 'bg-sky', () => game.pressDodge())}
				</div>
				<div class="flex gap-1.5">
					{@render punch('jab', m.boxfight_jab(), IconFist)}
					{@render punch('hook', m.boxfight_hook(), IconSwords)}
					{@render punch('grapple', m.boxfight_grapple(), IconSlam)}
					{@render tap(
						m.boxfight_super(),
						IconZap,
						mySuper >= SUPER_COST ? 'ready bg-tie-red text-paper' : 'bg-ink/60 text-paper/60',
						() => game.pressMove('super'),
						mySuper < SUPER_COST
					)}
				</div>
			</div>

			{#if game.mode === 'friend' && game.peerPaused && !game.paused && !game.showResult}
				<div class="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-ink/45">
					<p
						class="sticker px-5 py-3 text-lg font-bold"
						style:--tilt="-1.5deg"
						role="status"
						dir="auto"
					>
						{m.boxfight_friend_paused({ name: rivalName })}
					</p>
				</div>
			{/if}
		</div>

		<!-- The ring is played sideways: held upright, the fight waits behind the rotate card -->
		<RotateHint onportrait={(upright) => upright && game.setPaused(true)} />

		{#if game.paused}
			<PauseOverlay onResume={() => game.setPaused(false)} hint="">
				{#if game.mode === 'ai'}
					<button
						type="button"
						class="btn-chunky px-3 py-2"
						onclick={() => {
							void enterLandscape();
							game.retry();
						}}
					>
						{m.boxfight_restart()}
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
		onRetry={() => game.retry()}
	>
		{#if nextContender}
			{@const id = nextContender}
			<button
				type="button"
				class="btn-chunky w-full justify-center gap-2 bg-explosion-yellow px-3 py-2"
				onclick={() => startContender(id)}
			>
				<BoxerPortrait look={contenderOf(id).look} size={36} />
				<span dir="auto">{m.boxfight_ladder_fight_next()}: {CONTENDER_NAMES[id]()}</span>
			</button>
		{:else if game.contender && game.matchWinner !== 0}
			<p class="text-center text-sm font-semibold" dir="auto">
				{CONTENDER_QUIPS[game.contender]()}
			</p>
		{/if}
		<button
			type="button"
			class="btn-chunky mt-2 w-full justify-center px-3 py-1.5 text-sm"
			onclick={quitToSelect}
		>
			{m.boxfight_to_lobby()}
		</button>
	</GameOverModal>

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
					{game.friendStatus === 'gone'
						? m.boxfight_friend_left({ name: rivalName })
						: game.matchWinner === null
							? m.boxfight_draw()
							: game.matchWinner === mySide
								? m.boxfight_win()
								: m.boxfight_lose()}
				</h2>
				<p class="mt-1 font-display text-lg font-bold" dir="auto">
					{m.boxfight_tally({ mine: game.tally[0], theirs: game.tally[1], name: rivalName })}
				</p>
				<div class="mt-4 flex flex-col gap-2">
					{#if game.friendStatus !== 'gone'}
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

<style>
	/* The health bars share the top row with the shell's buttons */
	.hud {
		top: calc(0.45rem + var(--top-inset, 0px));
		left: calc(var(--hud-left) + 6.4rem);
		right: calc(var(--hud-right) + 6.6rem);
	}
	@media (max-width: 559px) {
		.hud {
			top: var(--hud-top);
			left: 0.6rem;
			right: 0.6rem;
		}
	}
	.pad {
		display: flex;
		width: clamp(3.1rem, 8.2vw, 4.6rem);
		height: clamp(3.1rem, 15vh, 4rem);
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
		border: 3px solid var(--color-ink);
		border-radius: 16px 10px 18px 12px;
		box-shadow: 0 4px 0 var(--color-ink);
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.pad:active:not(:disabled) {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--color-ink);
	}
	.pad:focus-visible {
		outline: 3px solid var(--color-paper);
		outline-offset: 2px;
	}
	.ready {
		animation: ready 420ms ease-in-out infinite alternate;
	}
	.mash {
		animation: mash 160ms ease-in-out infinite alternate;
	}
	.rung:not(:disabled) {
		transition: transform 120ms;
	}
	.rung:not(:disabled):hover {
		transform: translateY(-2px) rotate(-0.6deg);
	}
	.rung .dark :global(canvas) {
		filter: brightness(0) opacity(0.6);
	}
	@keyframes ready {
		to {
			box-shadow:
				0 4px 0 var(--color-ink),
				0 0 16px 4px var(--color-explosion-yellow);
		}
	}
	@keyframes mash {
		to {
			transform: scale(1.06) rotate(-1.5deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.ready,
		.mash {
			animation: none;
		}
	}
</style>
