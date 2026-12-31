<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname, RouteId } from '$app/types';
	import '../app.css';
	import { APP_NAME } from '#lib/config.js';
	import { streakDeadline } from '#lib/game/career/profile.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { accountGiftCode } from '#lib/game/giftcode/config.js';
	import { lookGiftCode } from '#lib/game/avatar/gifting.js';
	import { recoverStaleChunk } from '#lib/services/staleBuild.js';
	import { groupGameFromUrl, launchStartParam, startRoute } from '#lib/services/telegram.js';
	import { boxfightCodeOf } from '#lib/game/boxfight/online.js';
	import { squadCodeOf, squadLinkOf, squadStartParam } from '#lib/services/squad.js';
	import { MODES } from '#lib/modes/registry.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import { GROVE_INVITE_EVENT, GROVE_ROOM_KEY, groveRoomOf } from '#lib/services/groveWorld.js';
	import { localStore } from '#lib/services/storage.js';
	import { clipPreload } from '#lib/sound/preload.svelte.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { appearance } from '#lib/stores/appearance.svelte.js';
	import { cloudSave } from '#lib/stores/cloudSave.svelte.js';
	import CloudImportDialog from '#lib/components/CloudImportDialog.svelte';
	import AppFooter from '#lib/components/AppFooter.svelte';
	import AppRail from '#lib/components/AppRail.svelte';
	import AppTopbar from '#lib/components/AppTopbar.svelte';
	import CrossoverToast from '#lib/components/CrossoverToast.svelte';
	import JuiceLayer from '#lib/components/JuiceLayer.svelte';
	import SquadInviteToast from '#lib/components/SquadInviteToast.svelte';
	import { receive } from '#lib/stores/crossover.svelte.js';
	import { ARCHIVE_COINS } from '#lib/game/crossover/gifts.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { telemetry } from '#lib/services/telemetry.js';

	let { children } = $props();

	const inPlay = $derived(page.url.pathname.startsWith('/play'));

	// The registry already type-checks every href against RouteId, one route at a time
	const resolveRoute = resolve as (route: RouteId) => ResolvedPathname;

	const account = telegram();
	// Opened by the Play button of a chat's game message: its runs count on that chat's leaderboard.
	// Set before the page's own script runs, so a game can already leave out what does not belong there.
	account.groupGame = groupGameFromUrl(page.url);
	const careerState = career();
	const look = appearance();

	// Keeps <html data-theme> and the browser chrome colour in step with the chosen light or dark
	// theme. The boot script in app.html paints the first frame.
	$effect(() => {
		const dark = look.dark;
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		document.documentElement.dataset.pro = String(account.pro);
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', dark ? '#0e1628' : '#e8e1bc');
	});

	// Inside Telegram a pull down belongs to the app (it can close on older clients), not to the
	// browser's pull-to-refresh
	$effect(() => {
		document.documentElement.toggleAttribute('data-telegram', account.inTelegram);
	});

	// Inside Telegram the bot learns when the streak breaks, to remind the player two hours before;
	// this runs again after every claim, which moves the deadline a day on
	$effect(() => {
		if (account.status !== 'verified') return;
		const profile = careerState.profile;
		void account.syncStreak(profile.streak, streakDeadline(profile));
	});

	// Every route change is a diagnostic event, so opening any of the modes is recorded without
	// touching 50 game pages. The log stays on this device; see /telemetry.
	$effect(() => {
		telemetry.track('page_view', { path: page.url.pathname });
	});

	onMount(() => {
		// The app is up: take the slow-start splash away
		document.getElementById('boot-splash')?.remove();
		telemetry.track('app_open');
		// Gifts from the games for the career: the Fake News coins of a full mail archive
		receive('career', (ids) =>
			ids.includes('hackers-archive') && careerState.grantCoins(ARCHIVE_COINS) > 0
				? ['hackers-archive']
				: []
		);
		// Voice clips are fetched while the player is still on the start screen; a muted player
		// starts the same prefetch when they turn sound on.
		if (!soundManager().muted) clipPreload().start();
		// Early, while the URL hash still holds the Mini App launch parameters
		void account.start();
		// A `startapp=shop` or `startapp=profile` link opens that page instead of the start screen
		void launchStartParam().then(async (param) => {
			// Inside Telegram the progress is mirrored to the account; a transfer link from the
			// browser (`startapp=import_<code>`) offers taking that browser's progress over
			void cloudSave().start(param);
			// A boxfight link (`startapp=boxfight_<code>`) joins the squad and opens the ring lobby
			const boxfight = boxfightCodeOf(param);
			if (boxfight) {
				squad().offerJoin(boxfight);
				if (page.url.pathname !== resolve('/play/boxfight')) void goto(resolve('/play/boxfight'));
				return;
			}
			// A shared squad link (`startapp=squad_<game>_<code>`, or `?join=<code>` in dev)
			// offers joining that squad, in the game it was shared from
			const link = squadLinkOf(
				param,
				MODES.map((mode) => mode.id)
			);
			if (link) {
				squad().offerJoin(link.code);
				const mode = link.game ? MODES.find((entry) => entry.id === link.game) : undefined;
				const target =
					mode?.status === 'playable' ? resolveRoute(mode.href) : resolve('/play/raid');
				if (page.url.pathname !== target) void goto(target);
				return;
			}
			// A dev link (`?join=<code>`) carries no game: the page it opened is the right one
			const join = page.url.searchParams.get('join');
			const joinCode = join ? squadCodeOf(squadStartParam(join)) : null;
			if (joinCode) {
				squad().offerJoin(joinCode);
				return;
			}
			// A grove room someone shared (`startapp=grove_<CODE>`): the grove joins it on opening
			const groveRoom = groveRoomOf(param);
			if (groveRoom) {
				localStore().write(GROVE_ROOM_KEY, groveRoom);
				if (page.url.pathname === resolve('/play/grove')) {
					window.dispatchEvent(new CustomEvent(GROVE_INVITE_EVENT, { detail: groveRoom }));
				} else void goto(resolve('/play/grove'));
				return;
			}
			// A cosmetic someone sent: claim it and open the dress-up screen to see it
			const lookCode = lookGiftCode(param);
			if (lookCode) {
				void account.claimGift(lookCode).then(() => {
					if (page.url.pathname !== resolve('/profile')) void goto(resolve('/profile'));
				});
				return;
			}
			// A gift link (`startapp=MN5`) credits the code to the account and opens the depot, which
			// shows the outcome
			const gift = accountGiftCode(param);
			if (gift) {
				void account.redeemGift(gift).then((result) => {
					if (result.status === 'ok' || result.status === 'used') {
						account.giftNotice = {
							status: result.status,
							revives: result.revives,
							proUntil: result.proUntil
						};
					}
				});
				void goto(resolve('/shop'));
				return;
			}
			const route = startRoute(param);
			if (route && page.url.pathname === resolve('/')) {
				void goto(resolve(route));
				return;
			}
			// The version history is a page, not a sheet: a returning player lands on it once per
			// release from the start screen. Opening the page marks the newest release as seen.
			// Loaded here, not at the top, so the changelog stays out of every page's first bundle.
			const [{ days }, { unseenDays }, { lastSeenDay, markDaySeen }] = await Promise.all([
				import('#lib/releases.js'),
				import('#lib/changelog.js'),
				import('#lib/changelogSeen.js')
			]);
			const lastSeen = lastSeenDay();
			if (!lastSeen) {
				if (days[0]) markDaySeen(days[0].date);
			} else if (
				!account.groupGame &&
				page.url.pathname === resolve('/') &&
				unseenDays(days, lastSeen).length
			) {
				void goto(resolve('/changelog'), { replaceState: true });
			}
		});
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.register('/service-worker.js', {
				type: import.meta.env.DEV ? 'module' : 'classic'
			});
		}
		// A deploy can leave this page asking for chunks the new build no longer has, which makes
		// games fail to start; one reload picks up the new build instead of a dead button
		const onPreloadError = (event: Event) => {
			event.preventDefault();
			recoverStaleChunk();
		};
		window.addEventListener('vite:preloadError', onPreloadError);
		return () => window.removeEventListener('vite:preloadError', onPreloadError);
	});
</script>

<svelte:head>
	<title>{APP_NAME}</title>
</svelte:head>

{#if inPlay}
	<div class="min-h-dvh">
		{@render children()}
	</div>
{:else}
	<div class="app-shell">
		<AppRail />
		<div class="app-frame">
			<AppTopbar />
			<div class="app-content">
				{@render children()}
				<AppFooter />
			</div>
		</div>
	</div>
{/if}

<CloudImportDialog />
<CrossoverToast />
<JuiceLayer />
<!-- Keeps the squad line (and with it the player's presence) open for the whole app, and
     shows a friend's invite wherever the player is -->
<SquadInviteToast />
