/*
 * The Telegram account store: whether the game runs as a Mini App and, if so, who the player is
 * and what they bought. The Telegram account is taken from the launch at once (name and photo for
 * display); the bot's `me` endpoint then confirms it and adds the purchases. Outside Telegram it
 * stays empty and the game keeps running on the local profile alone.
 */
import { localStore } from '#lib/services/storage.js';
import {
	call,
	endpointCode,
	launchUser,
	loadTelegram,
	openInvoice,
	parseClaimGift,
	parseMe,
	postContestBoard,
	postGroupScore,
	rememberSession,
	requestWriteAccess,
	sessionToken,
	toCallError,
	type CatalogueItem,
	type PendingLookGift,
	type GroupBoardRow,
	type GroupGame,
	type GroupOvertaken,
	type PurchaseConsent,
	type TelegramInvite,
	type TelegramUser
} from '#lib/services/telegram.js';
import { giftCodeFor } from '#lib/game/avatar/unlocks.js';

/** How a purchase ended, from the player's point of view */
export type PurchaseResult =
	/** The bot booked it and the wallet shows it */
	| 'done'
	/** Paid, but the bot has not booked it yet; it will show up shortly */
	| 'processing'
	| 'cancelled'
	| 'failed'
	/** The player has to tick the consent box first */
	| 'consent'
	/** Too many invoices in a minute */
	| 'busy';

/** How claiming a wrapped look ended; every outcome is shown to the player */
export type LookGiftClaim =
	/** A new gift look was added to the device's local gift codes */
	| { status: 'ok'; part: string; value: string; from: number | null; giftCode: string }
	/** Already claimed on the bot, not addressed to this player, or already redeemed here */
	| { status: 'used' }
	/** The bot claimed a look that has no local gift code, so it cannot be applied */
	| { status: 'unknown' }
	/** The bot could not be reached or answered with something unexpected */
	| { status: 'error' };

/** Tries after a paid invoice before saying the purchase is still being processed */
const BOOKING_POLLS = 6;
const BOOKING_POLL_MS = 1000;

/**
 * The account check is retried this often after a network failure: the bot's functions sleep on a
 * cold start, and a single missed call must not leave the game without the player's account.
 */
const ME_RETRIES = 2;
const ME_RETRY_MS = 700;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The last list of looks the bot said this player owns */
const OWNED_KEY = 'telegram:owned-looks';

/** The gift codes redeemed on this device, shared with the career store and the avatar editor */
const GIFT_CODES_KEY = 'career:gift-codes';

const stringList = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((entry) => typeof entry === 'string');

function storedOwned(): string[] {
	const stored = localStore().read<unknown>(OWNED_KEY, []);
	return Array.isArray(stored)
		? stored.filter((sku): sku is string => typeof sku === 'string')
		: [];
}

function storedGiftCodes(): string[] {
	const stored = localStore().read<unknown>(GIFT_CODES_KEY, []);
	return stringList(stored) ? stored : [];
}

/** Set once Telegram's "allow messages" dialog was shown on this device, so it is asked only once */
const WRITE_ACCESS_KEY = 'telegram:write-access-asked';

export type TelegramStatus =
	/** A normal browser visit, or the Telegram script could not be loaded */
	| 'browser'
	| 'checking'
	| 'verified'
	/** Telegram refused the identity; reopening the Mini App from the bot fixes it */
	| 'rejected'
	/** The endpoint failed or returned something unexpected */
	| 'error';

/**
 * Why the account could not be confirmed. `unreachable` means this build has no way to call the bot
 * at all (no Serverless bridge, no API URL), which no retry can fix; `failing` is a call that can
 * still succeed on the next try.
 */
export type TelegramProblem = 'unreachable' | 'refused' | 'failing' | null;

class TelegramStore {
	status = $state<TelegramStatus>('browser');
	/**
	 * Why the account could not be confirmed, for the screens that offer a way out: the build cannot
	 * reach the bot at all, Telegram refused the launch, or the call simply failed (then it retries).
	 */
	problem = $state<TelegramProblem>(null);
	user = $state<TelegramUser | null>(null);
	/** Revival tokens bought with Stars, as the server counts them */
	wallet = $state({ revives: 0 });
	pro = $state(false);
	proUntil = $state<string | null>(null);
	/** Whether the player already agreed to immediate delivery, which a purchase needs */
	consented = $state(false);
	/** Admins get the statistics page */
	admin = $state(false);
	/** The wording the player agrees to before the first purchase, and the legal links */
	consent = $state<PurchaseConsent | null>(null);
	/** What the bot sells, as the server prices it */
	catalogue = $state<CatalogueItem[]>([]);
	/**
	 * Skus of the looks bought with Stars. Kept on the device as well, so a bought look stays
	 * open while the bot cannot be reached; the bot's list replaces it on every check.
	 */
	owned = $state<string[]>(storedOwned());
	/** Gift codes earned by claiming wrapped looks, included in the account on every device */
	giftCodes = $state<string[]>(storedGiftCodes());
	/** The invite link and how many friends joined through it */
	invite = $state<TelegramInvite | null>(null);
	/** True while an invoice is open or a payment is being booked */
	busy = $state(false);
	/** Set when the launch came from a chat's game message; its runs go onto that chat's scoreboard */
	groupGame = $state<GroupGame | null>(null);
	/** The chat's leaderboard after the last reported run, for the result sheet */
	groupBoard = $state<GroupBoardRow[] | null>(null);
	groupBoardStatus = $state<'idle' | 'loading' | 'ready' | 'failed'>('idle');
	/** The player the last reported run overtook in that chat, for the result sheet's animation */
	groupOvertaken = $state<GroupOvertaken | null>(null);
	/** The daily contest's board after the last read or reported run */
	contestBoard = $state<GroupBoardRow[] | null>(null);
	contestBoardStatus = $state<'idle' | 'loading' | 'ready' | 'failed'>('idle');
	contestOvertaken = $state<GroupOvertaken | null>(null);
	/** The contest game the loaded board belongs to, so it is not fetched twice */
	#contestBoardGame = '';
	/** Claim codes already settled on the bot this visit, left out of a late `me` answer */
	#claimedGiftCodes = new Set<string>();

	#started = false;
	/** Whether this visit was launched as a Mini App, which is what Telegram-only offers need */
	#fromMiniApp = $state(false);
	/** The last streak report the bot accepted, so an unchanged streak is not sent again */
	#streakSent = '';

	get inTelegram(): boolean {
		return this.#fromMiniApp;
	}

	/**
	 * Loads Telegram only for a Mini App launch, then asks who the player is. A device that logged
	 * in once keeps a session token and stays signed in without a launch.
	 */
	async start(): Promise<void> {
		if (this.#started) return;
		this.#started = true;
		const app = await loadTelegram();
		this.#fromMiniApp = Boolean(app?.initData);
		if (!app && !sessionToken()) return;
		this.user = (await launchUser()) ?? this.user;
		await this.refresh();
		if (this.status === 'verified') await this.#keepSession();
	}

	/**
	 * Tells the bot when the daily-reward streak breaks, so it can send a reminder two hours before.
	 * The first time a streak is reported, Telegram asks the player whether the bot may message them.
	 */
	async syncStreak(streak: number, deadline: Date | null): Promise<void> {
		if (this.status !== 'verified') return;
		const expiresAt = deadline && streak > 0 ? Math.floor(deadline.getTime() / 1000) : null;
		const key = `${streak}:${expiresAt}`;
		if (key === this.#streakSent) return;
		this.#streakSent = key;

		let writeAccess = false;
		const storage = localStore();
		if (expiresAt !== null && !storage.read<boolean>(WRITE_ACCESS_KEY, false)) {
			storage.write(WRITE_ACCESS_KEY, true);
			writeAccess = await requestWriteAccess();
		}
		try {
			await call('streak', { streak, expires_at: expiresAt, write_access: writeAccess });
		} catch {
			// A missed report only costs one reminder; try again on the next change
			this.#streakSent = '';
		}
	}

	/** True when runs of this mode count on the leaderboard of the chat the game was opened from */
	isGroupGame(mode: string): boolean {
		return this.groupGame?.mode === mode;
	}

	/**
	 * Hands a finished run to the bot when the game was opened from a chat's game message, so it
	 * lands on that chat's leaderboard (Telegram then posts a new best in the chat itself), and keeps
	 * the leaderboard the bot answers with for the result sheet. Other modes and plain launches send
	 * nothing.
	 */
	/** Reads the contest board for a game, once per game */
	async loadContestBoard(game: string): Promise<void> {
		if (this.#contestBoardGame === game && this.contestBoardStatus !== 'failed') return;
		this.#contestBoardGame = game;
		this.contestBoardStatus = 'loading';
		try {
			const board = await postContestBoard(game);
			this.contestBoard = board.rows;
			this.contestOvertaken = null;
			this.contestBoardStatus = 'ready';
		} catch {
			this.contestBoardStatus = 'failed';
		}
	}

	/** Enters a finished run into the contest board and keeps the ranked list around the player */
	async reportContestScore(game: string, score: number): Promise<void> {
		this.#contestBoardGame = game;
		this.contestBoardStatus = 'loading';
		this.contestOvertaken = null;
		try {
			const board = await postContestBoard(game, score);
			this.contestBoard = board.rows;
			this.contestOvertaken = board.overtaken;
			this.contestBoardStatus = 'ready';
		} catch {
			this.contestBoardStatus = 'failed';
		}
	}

	async reportGroupScore(mode: string, score: number): Promise<void> {
		const game = this.groupGame;
		if (!game || game.mode !== mode || !Number.isFinite(score)) return;
		this.groupBoardStatus = 'loading';
		this.groupOvertaken = null;
		try {
			const result = await postGroupScore(game, Math.max(0, Math.floor(score)));
			this.groupBoard = result.rows;
			this.groupOvertaken = result.overtaken;
			this.groupBoardStatus = 'ready';
		} catch {
			// A run that does not reach the chat only misses that one entry on its scoreboard
			this.groupBoardStatus = 'failed';
		}
	}

	item(sku: string): CatalogueItem | undefined {
		return this.catalogue.find((entry) => entry.sku === sku);
	}

	/** The single bought revival, for the one-tap offer on the result sheet */
	get reviveItem(): CatalogueItem | undefined {
		return this.catalogue.find((entry) => !entry.subscription && entry.revives === 1);
	}

	/** The bundle of several revivals at a lower price per token, offered in the shop */
	get revivePackItem(): CatalogueItem | undefined {
		return this.catalogue.find((entry) => !entry.subscription && entry.revives > 1);
	}

	get proItem(): CatalogueItem | undefined {
		return this.catalogue.find((entry) => entry.subscription);
	}

	/** The cosmetics on sale, in the bot's order */
	get lookItems(): CatalogueItem[] {
		return this.catalogue.filter((entry) => entry.look !== null);
	}

	owns(sku: string): boolean {
		return this.owned.includes(sku);
	}

	/**
	 * Buys an item with Stars: asks the bot for an invoice, opens it, and after a `paid` sheet
	 * waits for the bot to book the payment. `agreed` carries the consent checkbox for a player who
	 * has not agreed to the current terms yet.
	 */
	async buy(sku: string, agreed = false): Promise<PurchaseResult> {
		if (this.busy) return 'busy';
		this.busy = true;
		try {
			const before = {
				revives: this.wallet.revives,
				proUntil: this.proUntil,
				owned: this.owned.length
			};
			let url: string;
			try {
				({ url } = await call<{ url: string }>('invoice', { sku, consent: agreed }));
			} catch (error) {
				const code = endpointCode(error);
				if (code === 'CONSENT_REQUIRED') return 'consent';
				if (code === 'RATE_LIMITED') return 'busy';
				// Bought on another device since the last check: show it as owned
				if (code === 'ALREADY_OWNED') {
					await this.#load();
					return 'done';
				}
				return 'failed';
			}
			if (agreed) this.consented = true;

			const status = await openInvoice(url);
			if (status === 'cancelled') return 'cancelled';
			if (status === 'failed') return 'failed';

			for (let attempt = 0; attempt < BOOKING_POLLS; attempt += 1) {
				await wait(BOOKING_POLL_MS);
				await this.#load();
				if (
					this.wallet.revives > before.revives ||
					this.proUntil !== before.proUntil ||
					this.owned.length > before.owned
				) {
					return 'done';
				}
			}
			return 'processing';
		} catch {
			return 'failed';
		} finally {
			this.busy = false;
		}
	}

	/** Cosmetic gifts waiting to be claimed, from the bot */
	giftedLooks = $state<PendingLookGift[]>([]);
	/** The outcome of the last claimed cosmetic gift, for the dress-up screen to show */
	giftClaimNotice = $state<LookGiftClaim | null>(null);
	/** Whether the one-time Starter Pack has been bought */
	starterBought = $state(false);
	/** The outcome of an account gift code redeemed from a link, shown once in the supply depot */
	giftNotice = $state<{ status: 'ok' | 'used'; revives: number; proUntil: string | null } | null>(
		null
	);

	/** Redeems an account gift code with the bot; 'error' when the bot cannot be reached */
	async redeemGift(code: string): Promise<{
		status: 'ok' | 'used' | 'unknown' | 'error';
		revives: number;
		proUntil: string | null;
	}> {
		try {
			const result = await call<{
				status?: unknown;
				revives?: unknown;
				pro_until?: unknown;
				wallet?: { revives?: unknown; pro?: unknown; pro_until?: unknown };
			}>('redeem', { code });
			const revives = typeof result?.revives === 'number' ? result.revives : 0;
			const proUntil =
				typeof result?.pro_until === 'string'
					? result.pro_until
					: typeof result?.wallet?.pro_until === 'string'
						? result.wallet.pro_until
						: null;
			if (typeof result?.wallet?.revives === 'number')
				this.wallet = { revives: result.wallet.revives };
			if (proUntil) this.proUntil = proUntil;
			if (typeof result?.wallet?.pro === 'boolean') this.pro = result.wallet.pro;
			return { status: result?.status === 'used' ? 'used' : 'ok', revives, proUntil };
		} catch (error) {
			return {
				status: endpointCode(error) === 'UNKNOWN_GIFT' ? 'unknown' : 'error',
				revives: 0,
				proUntil: null
			};
		}
	}

	/** Uses one revival bought with Stars; false when there is none or the bot cannot be reached */
	async spendRevive(mode: string): Promise<boolean> {
		if (this.wallet.revives <= 0) return false;
		try {
			const result = await call<{ wallet?: { revives?: unknown } }>('spend', { mode });
			const revives = result?.wallet?.revives;
			this.wallet = {
				revives: typeof revives === 'number' ? revives : Math.max(0, this.wallet.revives - 1)
			};
			return true;
		} catch (error) {
			// The server says the wallet is empty: show that rather than a stale count
			if (endpointCode(error) === 'NO_REVIVES') this.wallet = { revives: 0 };
			return false;
		}
	}

	/** Wraps a cosmetic as a gift for a friend (or for anyone when to is null) */
	async giftLook(
		to: number | null,
		part: string,
		value: string
	): Promise<{ code: string; link: string | null } | null> {
		try {
			return await call('gift_look', { to, part, value });
		} catch {
			return null;
		}
	}

	/** Claims a cosmetic someone sent to this account and unlocks it on this device */
	async claimGift(code: string): Promise<LookGiftClaim> {
		const result = await this.#claimGift(code);
		this.giftClaimNotice = result;
		return result;
	}

	async #claimGift(code: string): Promise<LookGiftClaim> {
		try {
			const claimed = parseClaimGift(await call<unknown>('claim_gift', { code }));
			if (!claimed) return { status: 'error' };
			this.#settleGift(code);
			const giftCode = giftCodeFor(claimed.part, claimed.value);
			if (!giftCode) return { status: 'unknown' };
			if (!this.#applyGiftCode(giftCode)) return { status: 'used' };
			return { status: 'ok', ...claimed, giftCode };
		} catch (error) {
			if (endpointCode(error) === 'GIFT_UNAVAILABLE') {
				this.#settleGift(code);
				return { status: 'used' };
			}
			return { status: 'error' };
		}
	}

	#settleGift(code: string): void {
		this.#claimedGiftCodes.add(code);
		this.giftedLooks = this.giftedLooks.filter((gift) => gift.code !== code);
	}

	/** Adds the gift code this device redeemed, following the career store's list; false if already there */
	#applyGiftCode(code: string): boolean {
		const storage = localStore();
		const retrieved: unknown = storage.read(GIFT_CODES_KEY, []);
		const redeemed = stringList(retrieved) ? retrieved : [];
		if (redeemed.some((entry) => entry.toUpperCase() === code.toUpperCase())) {
			this.giftCodes = redeemed;
			return false;
		}
		const next = [...redeemed, code];
		storage.write(GIFT_CODES_KEY, next);
		this.giftCodes = next;
		return true;
	}

	/** Merges the gift codes claimed on the account into the device list and the reactive state */
	#syncGiftCodes(codes: readonly string[]): void {
		const storage = localStore();
		const retrieved: unknown = storage.read(GIFT_CODES_KEY, []);
		const redeemed = stringList(retrieved) ? retrieved : [];
		const merged = [...redeemed];
		for (const code of codes) {
			if (!merged.some((entry) => entry.toUpperCase() === code.toUpperCase())) merged.push(code);
		}
		if (merged.length !== redeemed.length) storage.write(GIFT_CODES_KEY, merged);
		this.giftCodes = merged;
	}

	/**
	 * Signs this device in with the session a confirmed sign-in from outside Telegram handed out;
	 * the token is kept, so the browser or installed app stays signed in on later visits.
	 */
	async signIn(token: string): Promise<void> {
		rememberSession(token);
		this.#started = true;
		await this.refresh();
	}

	async refresh(): Promise<void> {
		const app = await loadTelegram();
		this.#fromMiniApp = Boolean(app?.initData);
		if (!app && !sessionToken()) return;
		this.status = 'checking';
		await this.#load();
	}

	/**
	 * Keeps the device signed in: the bot renews the session token, or hands out one after a
	 * Telegram login, so opening the app in a browser later still reaches the account.
	 */
	async #keepSession(): Promise<void> {
		try {
			const reply = await call<{ token?: unknown }>('session', {
				token: sessionToken() ?? ''
			});
			if (typeof reply?.token === 'string' && reply.token) rememberSession(reply.token);
		} catch {
			// A missed renewal only shortens the session; this visit is already signed in
		}
	}

	async #load(): Promise<void> {
		for (let attempt = 0; ; attempt += 1) {
			try {
				const me = parseMe(await call('me'));
				if (!me) {
					this.status = 'error';
					this.problem = 'failing';
					return;
				}
				// The bot's answer confirms the account; the photo only comes with the launch
				this.user = { ...me.user, photoUrl: me.user.photoUrl ?? this.user?.photoUrl ?? null };
				this.wallet = { revives: me.revives };
				this.pro = me.pro;
				this.giftedLooks = me.giftedLooks.filter((gift) => !this.#claimedGiftCodes.has(gift.code));
				this.starterBought = me.starterBought;
				this.proUntil = me.proUntil;
				this.consented = me.consented;
				this.admin = me.admin;
				this.consent = me.consent;
				this.catalogue = me.catalogue;
				this.owned = me.owned;
				localStore().write(OWNED_KEY, me.owned);
				this.#syncGiftCodes(me.giftCodes);
				this.invite = me.invite;
				this.status = 'verified';
				this.problem = null;
				return;
			} catch (error) {
				const type = toCallError(error).type;
				if (type === 'UNAUTHORIZED') {
					// A dead session (expired or revoked) is forgotten; a refused launch is kept, so
					// the screens can say to reopen the app from the bot
					if (!this.#fromMiniApp) {
						rememberSession(null);
						this.status = 'browser';
						this.problem = null;
						return;
					}
					this.status = 'rejected';
					this.problem = 'refused';
					return;
				}
				if (type === 'UNAVAILABLE') {
					this.status = 'error';
					this.problem = 'unreachable';
					return;
				}
				// A sleeping function or a flaky connection: try again before giving up
				if (attempt >= ME_RETRIES) {
					this.status = 'error';
					this.problem = 'failing';
					return;
				}
				await wait(ME_RETRY_MS * (attempt + 1));
			}
		}
	}
}

let shared: TelegramStore | undefined;

/** The app-wide Telegram store (created on first use) */
export function telegram(): TelegramStore {
	shared ??= new TelegramStore();
	return shared;
}
