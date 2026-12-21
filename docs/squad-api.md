# Friends and raid squads: bot server contract

The Mini App lets a player see their friends, who of them is online, and team up with up to two of them for a raid. Everything here is served by the Telegram bot's server; the game only lists and asks. This document is the contract the client in `src/lib/services/squad.ts` and `src/lib/stores/squad.svelte.ts` is written against.

## Identity and transport

- Endpoints are named calls made through `call(name, input)` in `src/lib/services/telegram.ts`: either `Telegram.WebApp.Serverless.call(name, input)` or `POST ${VITE_TELEGRAM_API_URL}/api/<name>` with the JSON body as input and the raw initData in the `x-telegram-init-data` header. The server checks the initData signature and takes the player's Telegram user id from it; the client never sends its own id.
- Replies use the existing envelope: `200 { "ok": true, "result": <reply> }`; `401` for a refused identity; `400 { "ok": false, "description": "...", "parameters": { "code": "<CODE>" } }` for a refusal by the endpoint (the client reads `parameters.code`).
- All ids are strings on the wire (Telegram user ids are sent as decimal strings, so the client never has to care about 53-bit limits). Field names are `snake_case`. Times are Unix timestamps in **milliseconds** (`expires_at`).
- The client validates every reply and treats anything malformed as a failed call, so extra fields are fine but missing or mistyped ones are not.

## Referral link, friend, squad

Three different things the game keeps apart, in its texts and in where they live:

- **Referral link** (`me.invite`, profile): a `t.me/<bot>?start=r<id>` link for people who have never used the bot. The inviter earns a revival token per new player, up to a cap. It is a growth reward; it does not join a squad. Someone who starts the bot through it also becomes the inviter's friend.
- **Friend** (`friends`, profile): a symmetric relation the bot keeps. It only decides who can see whose presence and who can be invited to a squad. Friends are made by the referral link, by joining a squad through a squad link, or by whatever else the bot decides (see below). The profile lists them with online and in-a-raid status and nothing more.
- **Squad** (`squad_*`, raid lobby only): up to 3 players going into one raid together. A squad exists in the raid alone: it is formed, invited to, joined by link and left in the raid lobby. Invites reach a player wherever they are as a toast, which leads to the raid lobby.

## What a friend is

Telegram gives Mini Apps no access to contacts. A friend is a relation the bot keeps itself, for example:

- someone who started the bot through the player's invite link (and the other way round), or
- a relation the bot created on purpose (for example by a `/friend` command or after a shared group game).

The relation is symmetric. The server decides who is a friend; the client only lists what `friends` returns.

## Presence

- A player is **online** while the Mini App is open: a `presence` heartbeat or an open squad WebSocket within the last **60 s**.
- The client sends `presence` every **30 s** while the app is open and visible, and once right away when it starts.
- `in_raid` is reported by the client in the heartbeat and shown to friends as "in a raid". It does not block invites; it is only a hint.
- When presence or `in_raid` of a friend changes, the server should push a `presence` event to that player's friends who have a socket open (see below). Without the push, clients refresh the list every 30 s anyway.

### Privacy

Presence and friend relations are new personal data the bot stores (who is a friend of whom, when someone last had the app open, whether they are in a raid, the avatar look they shared). Keep presence only in memory or with a short TTL, never expose it to non-friends, and the privacy notice (`legal_privacy_telegram_body`) needs a line about it before release.

## Squad rules

- A squad has at most **3 members including the leader**.
- The **leader is the inviter**: a player who is not in a squad and invites a friend becomes the leader of a new squad once the first invite is accepted (until then there is no squad, only an outgoing invite).
- Only the leader may invite (`NOT_LEADER` otherwise) or kick.
- Capacity counts members plus the leader's still-open outgoing invites: inviting when `members + open invites >= 3` fails with `SQUAD_FULL`. Accepting into a squad that is full by then also fails with `SQUAD_FULL`.
- The invitee must be a friend (`NOT_FRIENDS`) and online (`NOT_ONLINE`).
- Invites **expire after 60 s**. Inviting the same friend again while an invite is open renews it and returns the same invite id.
- Accepting an invite while already in another squad leaves that squad first.
- Leaving: a member who leaves is removed. If the leader leaves, the member who joined first becomes leader. A squad left with a single member is dissolved (that player's open outgoing invites stay valid and recreate a squad on acceptance).
- A player who goes offline (no presence and no socket for 60 s) is removed from their squad as if they had left.

## Shapes

```ts
// A friend as listed by `friends` and as the sender of an invite
Friend = {
  id: string;              // non-empty
  name: string;            // display name, usually the Telegram first name
  photo_url?: string;      // https only; anything else is ignored
  look?: object;           // the avatar they wear, an AvatarLook (src/lib/game/avatar/look.ts)
  online: boolean;
  in_raid: boolean;
}

SquadMember = {
  id: string;
  name: string;
  photo_url?: string;
  look?: object;           // the avatar they wear, as sent with `avatar_set`
}

Squad = {
  id: string;
  leader_id: string;       // must be one of members[].id
  members: SquadMember[];  // 1..3 entries, in joining order, leader included
}

// An invite the player received
SquadInvite = {
  id: string;
  from: Friend;
  expires_at: number;      // ms since epoch
}

// An invite the player sent and nobody answered yet
OutgoingInvite = {
  id: string;
  to_id: string;
  expires_at: number;
}
```

## Endpoints

| Name                | Input                                    | Result                                                                                      | Error codes                                                                 |
| ------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `friends`           | `{}`                                     | `{ friends: Friend[] }`                                                                     | none                                                                        |
| `squad_state`       | `{}`                                     | `{ you: string, squad: Squad \| null, invites: SquadInvite[], outgoing: OutgoingInvite[] }` | none                                                                        |
| `presence`          | `{ in_raid: boolean }`                   | `{}`                                                                                        | none                                                                        |
| `avatar_set`        | `{ look: object }`                       | `{}`                                                                                        | `BAD_LOOK`                                                                  |
| `squad_invite`      | `{ friend_id: string }`                  | `OutgoingInvite`                                                                            | `NOT_FRIENDS`, `NOT_ONLINE`, `SQUAD_FULL`, `NOT_LEADER`, `ALREADY_IN_SQUAD` |
| `squad_respond`     | `{ invite_id: string, accept: boolean }` | `{ squad: Squad \| null }` (the joined squad on accept, `null` on decline)                  | `INVITE_EXPIRED`, `SQUAD_FULL`                                              |
| `squad_leave`       | `{}`                                     | `{}`                                                                                        | `NOT_IN_SQUAD`                                                              |
| `squad_kick`        | `{ member_id: string }`                  | `{ squad: Squad \| null }`                                                                  | `NOT_LEADER`, `NOT_IN_SQUAD`                                                |
| `squad_link`        | `{}`                                     | `{ code: string, expires_at: number }`                                                      | `NOT_LEADER`                                                                |
| `squad_join`        | `{ code: string }`                       | `{ squad: Squad }` (the joined squad)                                                       | `INVITE_EXPIRED`, `SQUAD_FULL`, `ALREADY_IN_SQUAD`                          |
| `squad_join_friend` | `{ friend_id: string }`                  | `{ squad: Squad }` (the joined squad)                                                       | `NOT_FRIENDS`, `NOT_ONLINE`, `SQUAD_FULL`                                   |

- `avatar_set` stores the avatar look the player wears, so friends, squad members and invites carry it as `look`. The server treats it as an opaque object of bounded size (4 KiB) and the client validates it (`parseLook` in `src/lib/game/avatar/look.ts`); an entry with a look the client cannot draw is shown without it. It is optional: a player who never shared one keeps just name and photo.
- `you` in `squad_state` is the player's own id as the server knows it, so the client can tell itself apart from the other members.
- `invites` lists only unexpired invites addressed to the player; `outgoing` only unexpired invites the player sent.
- `INVITE_EXPIRED` covers every invite that can no longer be accepted: expired, cancelled, unknown, or the inviter is no longer a leader.
- `ALREADY_IN_SQUAD`: the friend is already a member of the player's squad.
- `NOT_IN_SQUAD`: leaving without a squad, or kicking someone who is not a member.
- `squad_link` gives the leader (or a player without a squad, who would lead it) a code to share. The code matches `[A-Za-z0-9_-]{4,40}`, stays the same for the same player while it is valid, and is valid for 1 hour (asking again extends it). The game shares it as `https://t.me/<bot>?startapp=squad_<code>` through Telegram's share sheet; opening that link launches the Mini App with the start parameter `squad_<code>`, and the game offers joining in the raid lobby.
- `squad_join` works like accepting an invite from the link's owner, but without the friend requirement: anyone with the link may join. The server should make the two players friends on joining, so they find each other in the friends list later. `INVITE_EXPIRED` covers unknown and expired codes, an owner who is offline or no longer leads their squad; `SQUAD_FULL` counts members plus the owner's open invites; `ALREADY_IN_SQUAD` when the owner opens their own link.
- `squad_join_friend` joins the squad of a friend from the friends list: if the friend leads or belongs to one, the player joins it like accepting an invite (capacity counts members plus the leader's open invites, `SQUAD_FULL` when it is full); if the friend has no squad, one led by the friend is created with the player in it. `NOT_ONLINE` when the friend has no presence, `NOT_FRIENDS` when the relation is missing or the id is the player's own. The friend needs to accept nothing; a successful join pushes the changed squads to everyone touched.
- Every successful change (invite, respond, leave, kick, presence timeout) pushes the matching realtime events to everyone affected.

## Realtime: `${VITE_TELEGRAM_API_URL}/ws/squad`

A WebSocket (the client turns `https://` into `wss://`). Messages are JSON text frames.

### Handshake

1. The client opens the socket and sends `{ "type": "hello", "initData": "<raw initData>" }` as its first message. A client signed in with a kept session instead (opened outside the Mini App) sends `{ "type": "hello", "initData": "", "session": "<session token>" }`; the server accepts either.
2. The server checks the signature exactly like the `x-telegram-init-data` header. On success it answers `{ "type": "welcome", "you": "<user id>" }`; on failure it closes with code `4001`. The client treats `4001` as final and does not reconnect until the app is reopened.
3. An open socket counts as presence.

The client reconnects with exponential backoff (1 s doubling up to 30 s, with jitter) and fetches `squad_state` and `friends` again after each reconnect, so the server need not replay missed events. The client sends `{ "type": "ping" }` every 25 s; the server answers `{ "type": "pong" }` (or ignores it, the ping only keeps proxies from closing the socket).

### Server to client

| Message                                                                                                    | When                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `{ type: "welcome", you: string }`                                                                         | after a valid `hello`                                                                    |
| `{ type: "squad", squad: Squad \| null }`                                                                  | the player's squad changed (someone joined, left, was kicked, leader changed, dissolved) |
| `{ type: "invite", invite: SquadInvite }`                                                                  | the player received an invite                                                            |
| `{ type: "invite_gone", invite_id: string, reason: "accepted" \| "declined" \| "expired" \| "cancelled" }` | an invite the player sent or received can no longer be answered                          |
| `{ type: "presence", friend_id: string, online: boolean, in_raid: boolean }`                               | a friend's presence changed                                                              |
| `{ type: "relay", from: string, payload: unknown }`                                                        | a squad mate sent game data                                                              |
| `{ type: "pong" }`                                                                                         | answer to `ping`                                                                         |

The client also refreshes `squad_state` whenever it gets `squad`, `invite` or `invite_gone`, so these events may be sent without exact ordering guarantees.

### Client to server

| Message                                            | Meaning                                                                                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{ type: "hello", initData: string }`              | first message, see handshake                                                                                                                                               |
| `{ type: "relay", payload: unknown, to?: string }` | game data for the squad: delivered to every **other** member of the sender's squad, or only to member `to` when given. Dropped silently when the sender is not in a squad. |
| `{ type: "ping" }`                                 | keep-alive                                                                                                                                                                 |

The server must not interpret `payload`. It should cap a frame at 16 KiB and a sender at about 40 relay frames per second (drop excess frames rather than close the socket), and stamp `from` itself from the authenticated socket, never trusting the client.

## In-raid relay (game data inside `payload`)

The games define and validate their own messages; the server only forwards them. Raid Zone (like the other shared games) runs over the co-op session in `src/lib/game/coop/session.svelte.ts`, with its messages in `src/lib/game/raid/online.ts`. For orientation:

- **Nobody hosts.** Deploying into a hunt, boss fight or defense opens the raid to the squad at once: every client sends a frame about 12 times per second (`{ kind: "raid", t: "f", m: matchId, i: { map, mode, seed }, n, ok, me?, s?, a? }`). Squad mates in the lobby hear the frames and get a "Join" button; joining puts them into the same raid. At most 3 players share one raid. The campaign stays single-player.
- **One device keeps the world**: the one that deployed, and after it leaves the synced player whose id sorts first. It runs the real simulation (enemies, bosses, enemy fire, loot, waves, the vote, timers) and adds the world snapshot `s` to its frames. Everyone else mirrors the snapshot and smooths the enemies between frames.
- **Each player owns their raider.** `me` carries position, aim, health, level, held weapon and a shot counter; the keeper lets enemies hunt every raider who is up, the others draw mates with their names.
- **Acts** (`a`, optionally addressed with `to`): a mirroring player's damage goes to the keeper as numbered hit batches (each applied once; the snapshot confirms the newest per player); the keeper sends a mate the hits they took, the kills credited to them and the loot they picked up first; defense votes go to the keeper.
- A player dying, leaving or pausing does not end the raid for the others; the world never stands still while mates are in it. When the keeper leaves (a `{ t: "bye" }` frame or silence for about 2.6 s), the next player takes the world over from the last snapshot. A defense lost or cashed out, or a boss fight won or out of time, ends the raid for everyone; each player banks a cashed-out pot.
- Progress (profile, loadout, stash, gold, quests, season, XP) stays on each player's own device.

Snapshots stay well under the frame cap (about 9 KB in a crowded raid); mates' acts are paced so a burst of loot never makes a frame too big.

## Dev mode (no server)

`squad.ts` ships a fake backend (`src/lib/services/squadDev.ts`) that implements the same rules between browser tabs of one machine via `BroadcastChannel('ww3-squad-dev')` and `localStorage`. It is used when the app runs under `vite dev` outside Telegram, or with `?squad=dev` in the URL. Each tab gets a random identity; the friends list is the other open tabs plus two friends who are always offline.
