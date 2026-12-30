import { describe, expect, it } from 'vitest';
import {
	TelegramCallError,
	endpointCode,
	fromApiReply,
	groupGameFromUrl,
	parseGroupBoard,
	parseOvertaken,
	parseWebLogin,
	inviteShareUrl,
	isTelegramLaunch,
	parseClaimGift,
	parseMe,
	startRoute,
	telegramAppLink,
	toCallError,
	toLaunchUser
} from './telegram';

const USER = { id: 279058397, first_name: 'Vlad', username: 'vlad' };
const INIT_DATA = new URLSearchParams({
	user: JSON.stringify(USER),
	auth_date: '1662771648',
	hash: 'c501b71e775f74ce10e377dea85a7ea24ecd640b223ea86dfe453e0eaed2e2b2'
}).toString();

describe('a Telegram Mini App launch', () => {
	it('is recognised by the launch parameters in the hash', () => {
		const hash = `#tgWebAppData=${encodeURIComponent(INIT_DATA)}&tgWebAppVersion=8.0`;
		expect(isTelegramLaunch(hash)).toBe(true);
		expect(isTelegramLaunch(hash.slice(1))).toBe(true);
	});

	it('is not a normal browser visit', () => {
		expect(isTelegramLaunch('')).toBe(false);
		expect(isTelegramLaunch('#top')).toBe(false);
		expect(isTelegramLaunch('#tgWebAppData=')).toBe(false);
	});
});

describe('endpoint errors', () => {
	it('keep the platform error types and fold the rest into UNKNOWN', () => {
		expect(toCallError({ type: 'UNAUTHORIZED' }).type).toBe('UNAUTHORIZED');
		expect(toCallError({ type: 'ENDPOINT_ERROR', message: 'no such sku' })).toMatchObject({
			type: 'ENDPOINT_ERROR',
			message: 'no such sku'
		});
		expect(toCallError(new Error('network')).type).toBe('UNKNOWN');
		expect(toCallError('weird').type).toBe('UNKNOWN');
		const own = new TelegramCallError('UNAVAILABLE');
		expect(toCallError(own)).toBe(own);
	});

	it('carry the code an endpoint refused with', () => {
		const refused = toCallError({
			type: 'ENDPOINT_ERROR',
			message: 'Consent to immediate delivery is required',
			parameters: { code: 'CONSENT_REQUIRED' }
		});
		expect(endpointCode(refused)).toBe('CONSENT_REQUIRED');
		expect(endpointCode(toCallError({ type: 'ENDPOINT_ERROR' }))).toBeNull();
		expect(endpointCode(toCallError({ type: 'UNAUTHORIZED', parameters: { code: 'X' } }))).toBe(
			null
		);
		expect(endpointCode(new Error('network'))).toBeNull();
	});
});

describe('the me endpoint', () => {
	const REVIVE = { sku: 'revive_1', title: 'Revival', stars: 25, revives: 1, subscription: false };
	const body = {
		user: USER,
		wallet: { revives: 3 },
		pro_until: null,
		pro: false,
		consented: true,
		catalogue: [REVIVE]
	};

	it('accepts the documented shape', () => {
		expect(parseMe(body)).toEqual({
			user: { id: USER.id, username: 'vlad', firstName: 'Vlad', photoUrl: null },
			revives: 3,
			pro: false,
			proUntil: null,
			consented: true,
			admin: false,
			consent: null,
			catalogue: [
				{ ...REVIVE, look: null, weekly: false, oneTime: false, gift: false, proDays: 0 }
			],
			owned: [],
			giftCodes: [],
			invite: null,
			giftedLooks: [],
			starterBought: false
		});
		expect(
			parseMe({ ...body, user: { id: 1, first_name: 'A', username: null } })?.user.username
		).toBeNull();
		expect(parseMe({ ...body, admin: true })?.admin).toBe(true);
		expect(parseMe({ ...body, admin: 'yes' })?.admin).toBe(false);
		expect(parseMe({ ...body, pro: true, pro_until: '2026-11-27T00:00:00Z' })?.proUntil).toBe(
			'2026-11-27T00:00:00Z'
		);
	});

	it('reads the consent wording and keeps only https links', () => {
		const consent = {
			version: '2026-10-27',
			text: 'Ich stimme ausdrücklich zu …',
			terms: 'https://app1.tgcloud.ai/legal/agb.html',
			withdrawal: 'javascript:alert(1)'
		};
		expect(parseMe({ ...body, consented: false, consent })?.consent).toEqual({
			...consent,
			withdrawal: ''
		});
		expect(parseMe({ ...body, consent: { version: '1', text: '' } })?.consent).toBeNull();
	});

	it('reads the looks on sale and the ones owned', () => {
		const hat = {
			sku: 'look_tinfoil',
			title: 'Tinfoil hat',
			stars: 50,
			revives: 0,
			subscription: false,
			look: { part: 'hat', value: 'tinfoil' }
		};
		const me = parseMe({ ...body, catalogue: [REVIVE, hat], owned: ['look_tinfoil', 3] });
		expect(me?.catalogue[1].look).toEqual({ part: 'hat', value: 'tinfoil' });
		expect(me?.owned).toEqual(['look_tinfoil']);
	});

	it('keeps owned as SKU strings and reads pending look gifts and claimed gift codes', () => {
		const me = parseMe({
			...body,
			owned: ['look_tinfoil', { part: 'hat', value: 'tinfoil' }, '', 7, null],
			giftCodes: ['SKY', 3, '', null],
			giftedLooks: [
				{ code: 'Ab12Cd34', part: 'shirt', value: 'flamingo', from: 42 },
				{ code: '', part: 'shirt', value: 'flamingo', from: 42 },
				{ code: 'NoFrom', part: 'shirt', value: 'flamingo' },
				{ code: 'BadFrom', part: 'shirt', value: 'flamingo', from: 1.5 },
				null,
				'gift'
			]
		});
		expect(me?.owned).toEqual(['look_tinfoil']);
		expect(me?.giftCodes).toEqual(['SKY']);
		expect(me?.giftedLooks).toEqual([
			{ code: 'Ab12Cd34', part: 'shirt', value: 'flamingo', from: 42 }
		]);
	});

	it('treats a missing consent or catalogue as none', () => {
		const bare = { user: USER, wallet: { revives: 0 }, pro_until: null, pro: false };
		expect(parseMe(bare)).toMatchObject({ consented: false, catalogue: [] });
	});

	it('rejects anything else', () => {
		expect(parseMe({ ...body, catalogue: [{ ...REVIVE, stars: 0 }] })).toBeNull();
		expect(parseMe({ ...body, catalogue: [{ ...REVIVE, sku: '' }] })).toBeNull();
		expect(parseMe({ ...body, catalogue: 'all' })).toBeNull();
		expect(parseMe({ ...body, consented: 'yes' })).toBeNull();
		expect(parseMe(null)).toBeNull();
		expect(parseMe({ ...body, wallet: { revives: -1 } })).toBeNull();
		expect(parseMe({ ...body, wallet: { revives: 1.5 } })).toBeNull();
		expect(parseMe({ ...body, user: { id: 1 } })).toBeNull();
		expect(parseMe({ ...body, user: { id: '1', first_name: 'A' } })).toBeNull();
		expect(parseMe({ ...body, pro: 'yes' })).toBeNull();
		expect(parseMe({ ...body, pro_until: 5 })).toBeNull();
	});
});

describe('claiming a wrapped look', () => {
	it('reads the claimed look and who sent it', () => {
		expect(
			parseClaimGift({
				status: 'ok',
				part: 'shirtColor',
				value: '#00a8ff',
				from: 42
			})
		).toEqual({ part: 'shirtColor', value: '#00a8ff', from: 42 });
		expect(parseClaimGift({ status: 'ok', part: 'shirt', value: 'flamingo' })).toEqual({
			part: 'shirt',
			value: 'flamingo',
			from: null
		});
	});

	it('refuses answers that are not a claimed gift', () => {
		const ok = { status: 'ok', part: 'shirt', value: 'flamingo', from: 42 };
		expect(parseClaimGift(null)).toBeNull();
		expect(parseClaimGift({ ...ok, status: 'used' })).toBeNull();
		expect(parseClaimGift({ ...ok, status: undefined })).toBeNull();
		expect(parseClaimGift({ ...ok, part: '' })).toBeNull();
		expect(parseClaimGift({ ...ok, value: 3 })).toBeNull();
		expect(parseClaimGift({ ...ok, from: '42' })).toEqual({
			part: 'shirt',
			value: 'flamingo',
			from: null
		});
	});
});

describe('a startapp link', () => {
	it('opens the profile or the shop and nothing else', () => {
		expect(startRoute('profile')).toBe('/profile');
		expect(startRoute('shop')).toBe('/shop');
		expect(startRoute('toString')).toBeNull();
		expect(startRoute('../admin')).toBeNull();
		expect(startRoute(null)).toBeNull();
	});
});

describe("a game page opened from a chat's game message", () => {
	const session = '0123456789abcdef0123456789abcdef';
	const at = (path: string) => new URL(path, 'https://ww3-sv.vercel.app');

	it('carries the mode and the session', () => {
		const game = { mode: 'blocks', session };
		expect(groupGameFromUrl(at(`/play/blocks?game_session=${session}`))).toEqual(game);
		expect(groupGameFromUrl(at(`/play/blocks/?game_session=${session}#tgShareScoreUrl=x`))).toEqual(
			game
		);
	});

	it('knows every arcade mode offered in groups', () => {
		for (const mode of ['convoy', 'flamingo', 'whack', 'veto', 'grain']) {
			expect(groupGameFromUrl(at(`/play/${mode}?game_session=${session}`))).toEqual({
				mode,
				session
			});
		}
	});

	it('ignores any other page or session', () => {
		for (const path of [
			'/play/blocks',
			`/?game_session=${session}`,
			`/play/blocks?game_session=${session.slice(1)}`,
			`/play/blocks?game_session=${session.toUpperCase()}`,
			// Levels would mix on one board, so these are not Telegram games
			`/play/minefield?game_session=${session}`,
			`/play/wordle?game_session=${session}`
		]) {
			expect(groupGameFromUrl(at(path))).toBeNull();
		}
	});
});

describe('opening the game in Telegram', () => {
	it('links to the bot with a start parameter', () => {
		expect(telegramAppLink()).toBe('https://t.me/game_ww3_bot');
		expect(telegramAppLink('profile')).toBe('https://t.me/game_ww3_bot?startapp=profile');
	});
});

describe('the account the Mini App was opened with', () => {
	it('takes name, username and photo from the launch', () => {
		expect(toLaunchUser({ ...USER, photo_url: 'https://t.me/i/userpic/320/vlad.jpg' })).toEqual({
			id: USER.id,
			username: 'vlad',
			firstName: 'Vlad',
			photoUrl: 'https://t.me/i/userpic/320/vlad.jpg'
		});
	});

	it('drops a photo that is not https and refuses a launch without an id', () => {
		expect(
			toLaunchUser({ id: 1, first_name: 'A', photo_url: 'javascript:alert(1)' })?.photoUrl
		).toBeNull();
		expect(toLaunchUser({ first_name: 'A' })).toBeNull();
		expect(toLaunchUser(null)).toBeNull();
	});
});

describe("the bot's own server", () => {
	it('unwraps a successful answer', () => {
		expect(fromApiReply(200, { ok: true, result: { a: 1 } })).toEqual({ a: 1 });
	});

	it('reports refusals like the Serverless bridge', () => {
		const refused = () =>
			fromApiReply(400, { ok: false, description: 'No', parameters: { code: 'NO_REVIVES' } });
		expect(refused).toThrow(TelegramCallError);
		try {
			refused();
		} catch (error) {
			expect(endpointCode(error)).toBe('NO_REVIVES');
		}
		expect(() => fromApiReply(401, { ok: false })).toThrow(
			expect.objectContaining({ type: 'UNAUTHORIZED' })
		);
		expect(() => fromApiReply(502, null)).toThrow(expect.objectContaining({ type: 'UNKNOWN' }));
	});
});

describe('the invite link', () => {
	const ME = {
		user: USER,
		wallet: { revives: 0 },
		pro: false,
		pro_until: null,
		invite: {
			link: 'https://t.me/game_ww3_bot?start=r5',
			friends: 2,
			cap: 10,
			revives_per_friend: 1
		}
	};

	it('comes with me', () => {
		expect(parseMe(ME)?.invite).toEqual({
			link: 'https://t.me/game_ww3_bot?start=r5',
			friends: 2,
			cap: 10,
			revivesPerFriend: 1
		});
	});

	it('is dropped when it does not lead to Telegram', () => {
		const elsewhere = { ...ME, invite: { ...ME.invite, link: 'https://evil.test/?start=r5' } };
		expect(parseMe(elsewhere)?.invite).toBeNull();
		expect(parseMe({ ...ME, invite: undefined })?.invite).toBeNull();
	});

	it('is shared through the Telegram share sheet', () => {
		const invite = parseMe(ME)!.invite!;
		expect(inviteShareUrl(invite, 'Play with me')).toBe(
			'https://t.me/share/url?url=https%3A%2F%2Ft.me%2Fgame_ww3_bot%3Fstart%3Dr5&text=Play%20with%20me'
		);
	});
});

describe("the leaderboard of a chat's game", () => {
	it('keeps the rows Telegram ranked, with the player marked', () => {
		const leaderboard = [
			{ position: 1, name: 'Cleo', score: 900, me: false },
			{ position: 5, name: 'Ada', score: 40, me: true }
		];
		expect(parseGroupBoard({ new_best: false, leaderboard })).toEqual(leaderboard);
		expect(parseGroupBoard({ leaderboard: [{ position: 2, score: 1, me: false }] })).toEqual([
			{ position: 2, name: '', score: 1, me: false }
		]);
		expect(parseGroupBoard({ leaderboard: [] })).toEqual([]);
	});

	it('refuses anything else', () => {
		for (const value of [
			null,
			{},
			{ leaderboard: 'x' },
			{ leaderboard: [null] },
			{ leaderboard: [{ position: 0, name: 'A', score: 1, me: false }] },
			{ leaderboard: [{ position: 1, name: 'A', score: -1, me: false }] },
			{ leaderboard: [{ position: 1, name: 'A', score: 1 }] }
		]) {
			expect(parseGroupBoard(value)).toBeNull();
		}
	});

	it('knows whom the run overtook, for the rush past them', () => {
		expect(parseOvertaken({ overtaken: { name: 'Ada', score: 300 } })).toEqual({
			name: 'Ada',
			score: 300
		});
		expect(parseOvertaken({ overtaken: { score: 3 } })).toEqual({ name: '', score: 3 });
		for (const value of [
			null,
			{},
			{ overtaken: null },
			{ overtaken: { name: 'Ada', score: -1 } }
		]) {
			expect(parseOvertaken(value)).toBeNull();
		}
	});
});

describe('a sign-in from outside Telegram', () => {
	const reply = {
		code: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
		secret: 'f'.repeat(64),
		link: 'https://t.me/game_ww3_bot?start=login_ABCDEFGHJKLMNPQRSTUVWXYZ',
		expires_at: 1_800_000_000_000
	};

	it('reads the code, the secret and the deep link', () => {
		expect(parseWebLogin(reply)).toEqual({
			code: reply.code,
			secret: reply.secret,
			link: reply.link,
			expiresAt: reply.expires_at
		});
	});

	it('refuses answers that are not a sign-in', () => {
		expect(parseWebLogin(null)).toBeNull();
		expect(parseWebLogin({ ...reply, code: 'no spaces' })).toBeNull();
		expect(parseWebLogin({ ...reply, secret: '' })).toBeNull();
		expect(parseWebLogin({ ...reply, link: 'https://evil.example/login' })).toBeNull();
		expect(parseWebLogin({ ...reply, expires_at: 'soon' })).toBeNull();
	});
});
