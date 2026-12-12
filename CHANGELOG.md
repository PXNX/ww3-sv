# Changelog

All notable changes to the game, one section per UTC day. Entries are grouped by change type and by
the part of the game they touch; `scripts/changelog.ts` folds the day's Conventional Commits into its
section. The in-app version history and public `/changelog` page read this file.

## 2026-12-12

### New
#### modelhearing
- A hearing room with bench, gallery and press row

#### energiewende
- A transition landscape with turbines, pylons and barge

#### alignment
- A reward lab with the model in its tank

#### gpugrid
- A data-centre hall with live racks and coolant

#### petrobras
- An offshore platform over the Atlantic with a boardroom briefing

#### tug
- A muddy frontline with trench edge, duckboards and knots

#### dragonstack
- The Shanghai basin with ship, quay and gantry crane

#### venezuela
- A Lake Maracaibo coast with plaza, parrot and capybara

#### raid
- A staging bunker with war table, weapon rack and radio

#### droneworks
- A hangar cross-section with assembly line and strike siren

#### sabotage
- A plant yard and workshop wall around the job

#### veto
- The Security Council chamber with mural, booths and press row

#### fury
- A seaside bird HQ with pier, lighthouse and boardwalk

#### gpsliar
- A spoofing van on the harbor quay under satellite orbits

#### grove
- Silicon pines, capacitor mushrooms and a soldering cabin
- Hardware kinds, boosters, a server farm and a home server
- Worlds gated by the Telegram player level

#### dronewall
- A fortified outpost with swarm, turret and debrief strip

#### warroom
- A bunker panorama with map table, situation board and clocks

#### beachhead
- A chart sea, island trim and landing scenes

#### minefield
- A stormy mined strait with periscope, sweeper and lighthouse

#### maple
- A sugar-shack diner with moose host, stove and snow window

#### dome
- An immersive field, neutral missile paths and ground-first keyboard aim

#### ui
- A small share icon in the corner of the result sheet
- The loading screen shows the bomb with a live fuse

#### leakpatrol
- The West Wing with hot files

#### shootdown,runcomrade
- Immersive full-screen play

#### telegram
- Keep the Mini App login for the session

#### changelog
- The full history since the first commit, always as a page

#### hackers
- Cipher variants for the breach and a slimmer breach screen
- The grove home server buys desktop time

### Fixed
#### blend
- Keep the gauge band gradient parseable

#### petrobras
- Keep the hatch gradient parseable

#### minefield
- Derive the depth ticks and chain links

#### dragonstack
- Stop the ship animation when motion is reduced

#### chess,curling
- Keyboard paths and focus for desktop

#### ui
- The tutorial wizard leaves Enter and Space to real controls
- A real dialog for pause, bigger taps in tutorial and result sheet
- Give the pause dialog a focusable root

#### desktop
- Key handling, focus and height fits across six modes
- Tab order, keyboard skills and dialog focus across four modes
- Merge arrows, pipeline tab stop and focus details
- Start reachability, board height caps and ghost aim
- Sheet focus, arrow trim and a wider centrifuge column

#### beachhead
- Label the resource and builder controls

## 2026-12-11

More catalogue art: Maginot, Pfand, Pipeline, Meat Grinder, Iron Dome, Recon, Run Comrade, Red Square, Slice, Border Shift, Centrifuge, Chess, Chip Fab and Whack

### New
#### bordershift
- A border post with checkpoint, inspection and radio
- Checkpoint vehicles and inspection polish

#### centrifuge
- A centrifuge hall with beacon, chyron and set
- The panic set wired into the field

#### chess
- Carved pieces, a richer board and cards
- Board finish

#### chipfab
- A fab floor with shortage gauge and module jackets
- The lithography bay and gauge wiring

#### dome
- A night skyline and richer interception art

#### maginot
- A fort scene with a surrender clock

#### meatgrinder
- A grimmer front line in the render

#### pfand
- Bottles, cart and machine in the deposit hall

#### pipeline
- A refinery console with gauges, landmarks and scenery

#### recon
- A richer recon canvas and render

#### redsquare
- A parade scene with general, columns and finale
- The square, the general and the marching columns

#### runcomrade
- Scenery and particles along the run
- The chase, particles and HUD polish

#### slice
- A scene behind the slice
- Cross-section faces and the blade ribbon

#### whack
- Impact effects and richer art

#### agifoundry
- A foundry floor with GPU racks, coolant and the AGI eye

#### firewall
- A Shenzhen checkpoint with tunnels, censors and GPU crates

#### slider
- A press parlour with clock, trophies and microphone

#### vault
- A marble bank hall with a vault door and alarm

#### leakpatrol
- A night refinery with pipes, truck and gauge
- Drifting water and scene alignment polish

#### shuffle
- A shadow-fleet harbor with radar

#### rareearth
- An open-pit mine with haul trucks, magnet and port crane

#### blocks
- A toy workshop with shelf and metronome
- Spacing polish for the workshop props

#### hackers
- Hand-drawn scenery for every camera feed

#### purrpentagram
- A candle-lit parlour with cat, crystal ball and tarot

#### merge
- A shipyard harbor with dry dock, crane and tugboat

#### blend
- A terminal yard with tanks, manifold and quality gauge

#### feedtuner
- A ranking control room with dials, ticker and stamp press

### Fixed
#### pipeline
- Keep the hazard-stripe gradients parseable

#### runcomrade
- Drop the redundant canvas role

#### rareearth
- Derive the magnet glow from its element prop

## 2026-12-10

An art pass across the catalogue: more modes get hand-drawn scenes

### New
#### tycoon
- A pumping derrick, an honest badge and harder reset points
- A living oil field, staged crises and an achievements wall

#### gpugrid
- A real cluster board with racks, fans and heat

#### feedtuner
- The timeline as a post card with meters

#### alignment
- The model in its lab, with meters and weight cards

#### modelhearing
- A hearing room around the testimony

#### blend
- A loading terminal with a gauge, bubbling pumps and a tank

#### wordle
- A sanctions desk with a stamp press and a customs officer

#### maze
- A blueprint office with props, lamps and a B-38 counter

#### parking
- A harbor with lighthouse, crane and foam-wake ships

#### tug
- A muddy frontline with standards, soldiers and a war drum

#### veto
- A council chamber with seated delegates, clock and gavel

#### sondage
- An election-night map table, candidate and studio gauge

#### petrobras
- A boardroom and a feed eye with tension meters

#### dragonstack
- A dusk Shanghai port with skyline, crane and water

#### fleethunt
- A Black Sea ops chart with radar and ship silhouettes

#### beltroad
- A maritime atlas with rhumb lines and harbor seals

#### falklands
- A South Atlantic chart with fleets, fronts and the talks fork

#### killswitch
- A mission-control constellation over the refinery

#### suez
- A desert canal with excavator, queue moods and a freeing celebration

#### droneworks
- A hangar floor with belts, stations and a budget ledger

#### flamingo
- A dawn steppe with weather, particles and a living bird

#### shootdown
- A dawn airspace with radar scope and layered explosions

#### grain
- A black sea crossing with wheat coast and port skyline

#### convoy
- A night ocean with lighthouse, poster ships and depth-charge blooms

#### balloon
- A parallax cross-country drift with wind chips and photo spots

#### curling
- A polar rink with icebergs, seals and sweeping effects

### Fixed
#### ui
- Rejoin gradient strings that svelte-check cannot parse

## 2026-12-09

A cleanup pass: Minefield and Pipeline playable again, AGI Foundry and Meat Grinder redrawn, About folded into the settings, and fixes across a dozen modes

### New
#### settings
- Fold the About page into the settings

#### agifoundry
- A full art and layout pass, plus combat fixes
- Keep a running shift when the page is left

#### meatgrinder
- A full art and layout pass, plus cue and particle fixes

#### modes
- Start screens, shared result sheets and revives for the newest modes

#### profile
- One service record page for career and play stats
- Service record without the career card, titled as the player's own

#### grove
- Silicon Grove, a foraging mode for graphics cards
- Walk one big map of the chip regions with weather and day and night
- Stores, selling, backpack gear, natural terrain and shared worlds
- The night needs a lamp, sold in five strengths
- Walking together feels like one world
- Portals between towns, and techbros with quests
- A far bigger world, growing VRAM and a story
- One shop per gear, and riddles to hunt down
- Landscape HUD, a portal map and wilder country

#### bot
- Grove presence rooms for friends walking together

### Fixed
#### minefield
- Restore the game page lost to the lobby redirect loop

#### pipeline
- Restore the game page lost to the lobby redirect loop

#### app
- Shell, admin, telemetry and message cleanup

#### firewall
- Honest heat preview, translated labels and reduced motion

#### dragonstack
- Misses break the streak, keyboard and sound fixes

#### merge
- No repeat goal bonuses after a reload, overlay banners
- A touch tap only previews the revive area

#### blocks
- Keep the grid mounted, revive re-checks game over

#### tug
- Restart resumes the loop, surges keep their spacing

#### maginot
- Bricks push the ball out, paddle only bounces from above

#### pfand
- Cap the bottle pace so long runs stay winnable

#### blend
- Disable pump buttons at their limits

#### redsquare
- Draw the salute's narrower band

#### raid
- A finished campaign is not a boss clear, translated campaign text
- Campaign text follows the current language

#### chipfab
- Show hearts beyond the starting lives

#### hackers
- Documents can be reread, back button names the folder

#### runcomrade
- Debris no longer reshuffles the course

#### shootdown
- Wrecks no longer reshuffle the sky

#### whack
- Revive actually resumes the run

#### admin
- Fill the missing figures in the bot's stats report

#### gameover
- A free revive is not called a purchase
- Size the revive button to its label

#### bot
- Keep the grove look payload small and index the presence sweep

#### grove
- Keep the map steady while walking

## 2026-12-08

### New
#### hackers
- Classified documents to find on the bank desktop

#### redsquare
- Column traits for the parade

### Fixed
#### hackers
- Logging off from the terminal banks the run

#### ui
- Use logical text alignment in the last two headers

## 2026-12-07

Massed armies and a calmer start page

### New
#### meatgrinder
- Send real armies that grind against each other in massed combat
- Charge an airstrike and a heat multiplier with the carnage

#### blocks
- Lean the tray toward pieces with room to go and pieces that finish a line
- The dragged piece tips into a flick and springs back
- A start beat: the board drops in and a Ready? sticker fades over it
- A refused placement shakes its notice and buzzes

#### changelog
- Show the history as a list of days

#### agifoundry
- A new lab defence mode with GPUs, walls and AGI research
- Swing at saboteurs and celebrate every AGI level
- Runners and brutes join the waves
- A wave banner and a glowing lab while training
- A Regulator boss every fifth wave

#### raid
- A proper campaign briefing, mission HUD and reward dialog

#### purr
- More clue kinds, drawn fresh every night

#### gameover
- Show the contest board around you with avatars and an overtake dash

#### ui
- Align the last two left-aligned headers to the start, for right-to-left languages
- Compact result actions with share only for a new best
- Telegram's own haptic engine inside the Mini App, with vibration as the fallback
- Result stars that slam in one by one with a sparkle
- Reward coins that fly into the wallet chip on the result sheet
- New shared sounds for a crunch, a climbing combo, a coin and a level up

#### news
- Headlines fitted to the game, the result and the countries in it

#### tutorial
- Key caps in tutorials and no key hints under games

#### update
- A non-closable update sheet that fetches and restarts by itself

#### contest
- A ranked daily contest board around the player

#### chipfab
- A cleaner HUD with stage pills, stat chips and a stage banner
- The day's twist now reaches Chip Fab too, shown next to the stage pill
- Tint the field by stage and label it in the corner
- Give the merged modules a little depth
- A scanline texture on the wafer stage
- A live landing column and a preview of the next layer's width
- Landed layers bounce into place and kick up dust

#### dragonstack
- A new Shanghai crane stacker: swing the container, time the release, keep the edges
- Perfect drops regrow the stack after a streak, and three misses end the shift
- A shift-start beat when a new stack begins

#### tug
- A new frontline tug of war: pull on the drum beat, build a combo, hold the line

#### runcomrade
- Smashed obstacles tumble off the course instead of vanishing

#### balloon
- The wind comes in gusts now, and the basket swings under the envelope

#### shootdown
- Downed drones tumble to the ground as wrecks instead of vanishing

#### redsquare
- Columns now bring traits: a quick march, a drifting march, or a salute worth double

#### pfand
- A new Pfand return machine: catch the deposit bottles in the cart

#### fury
- A moment of slow motion when a dome breaks or several pieces collapse at once

#### blend
- A new crude-blending terminal: trim two pumps to keep the mix in spec while the tank loads

#### maginot
- A new Maginot breakout: hold the line, break the wall and beat the surrender timer

#### modifiers
- A daily twist for arcade runs: rush hour, night fog, one crane or golden cargo

### Fixed
#### hackers
- Logging off from the terminal now banks what the run earned instead of doing nothing
- Spicy classified documents to find and read on the bank's desktop
- Load saves from before the cable upgrade

#### app
- A game that fails to load its code after a deploy now reloads once into the new build
- A boot splash on slow starts, instead of a blank page

#### home
- Keep the start page from going blank

#### stores
- Make the pause button work again in seven games

#### recon
- Keep the last sortie at 55 seconds or more

#### tycoon
- Name the endgame upgrades

#### modes
- List the chip fab tech guests again

#### motion
- Keep the animation a tap caused under reduced motion

#### blocks
- Remove the score overlays

## 2026-12-06

Sharper drags and a smarter revival

### New
#### merge
- A revival clears a chosen 3×3 section of the board, previewed on hover or focus
- Show a floating score pop animation when merges increase score

#### blocks
- Celebrate perfect clears with a sparkly banner and +250 bonus

#### profile
- Add a play statistics summary card with total time, sessions, and top modes

#### stats
- Track per-mode play sessions and total play time locally
- Show personal play statistics on the telemetry page

#### admin
- Add admin telemetry for per-mode play time, sessions, and active players
- Add daily play-time chart and per-mode totals across users

#### firewall
- Show a bouncy streak badge for consecutive successful deliveries/proxy runs

#### whack
- Add a celebratory combo burst animation and sparkles icon for high streak multipliers

### Improved
#### blocks
- Clamp dragged pieces to the board so edge drops land where the preview shows
- Grow the drag ghost out of the tray piece and keep it selected when a drag ends off the board
- Remove the floating placement score so feedback stays on clears
- Show a floating score pop when placements increase score
- Animate newly dealt tray pieces with a springy drop-in
- Animate the no-room tray badge so blocked pieces are easier to notice
- Animate cascade meter segments and pulse next-clear bonus when a streak is active
- Add a small landing settle bounce on non-clearing piece placements
- Animate selected tray piece with a gentle bob for clearer selection feedback
- Add a sparkly combo burst badge for multi-line clears and cascades
- Shake the board when a placement clears lines for more satisfying feedback

#### merge
- Remove the submarine; triple merges still count for the triple objective
- Bump the board when a move merges multiple ships
- Show a New best badge during a run when score passes the previous best
- Style mine-drop notices as danger and submarine defuse as positive feedback
- Pulse board border when a mine is imminent
- Animate mega-tanker celebration ship with a joyful floating bob
- Highlight combo/clear/submarine notices with a warm burst animation
- Make mine-clear burst animation more explosive and satisfying
- Pulse the next-mine countdown in red when a mine is imminent
- Pulse submarine button when a mine can be cleared
- Add revive celebration banner with chime and haptic feedback

#### firewall
- Color the suspicion bar green when safe and red when danger rises
- Pulse proxy action when suspicion is high and a proxy is available
- Pop the proxies counter when proxy count increases
- Pulse high-heat crate cards with a red danger border
- Pop the delivered counter when a delivery succeeds
- Color-code the last action chip (delivered/seized/proxy/wait)
- Add a distinct blue flash when a proxy is spent for a successful delivery
- Make high catch streaks glow hot for stronger streak feedback
- Highlight delivered counter green when quota is reached
- Pulse the wait action when suspicion is high to suggest the safe move
- Flash green on successful delivery (and red on bust) for clearer run feedback
- Intensify suspicion meter danger glow at critical levels
- Add springy physics to delivery score pop

#### home
- Nudge the continue button icon to draw attention
- Show a total play-time chip linking to diagnostics
- Show playable game count on the random game button
- Add a playful dice wiggle animation to the random game button

#### whack
- Show a floating -1 pop when a life is lost
- Intensify high-streak combo badge with hot red glow at multiplier 3+
- Make hurt shake stronger with quadratic decay for more physical hit feedback
- Add a playful pulsing animation to the start button
- Add revive celebration banner with chime and haptic feedback

#### ui
- Pulse revive button on game over to make recovery action more visible
- Allow sharing score cards from any completed run (not only new bests)
- Replace emoji glyphs with fluent-emoji icons

### Fixed
#### home
- Remove the diagnostics link from the start screen, settings already has it
- Remove redundant random game button (Surprise me already covers random play)

#### profile
- Resolve played mode names safely and label the telemetry table's last-played column

#### blocks
- Keep revive/combo/perfect-clear feedback as overlays so the board never shifts layout

#### ci
- Use Rust 1.88 for the bot Docker build

## 2026-12-05

Home fix and revive feedback · Game-over random pick · GFW firewall mode, revivals, and random game

### New
#### ui
- Add a random game button on the game-over screen

#### firewall
- Add selectable Great Firewall mode (Nvidia/China contraband mix) with a pure Silicon Run variant

#### blocks
- Add revive option to continue after a blocked board

#### chess
- Add revive option to step back to the last playable position

#### merge
- Add revive option to clear space and keep a run going

#### whack
- Add revive option to continue after game over

#### home
- Add a random game button for quick pick-up play

### Improved
#### blocks
- Add chime and haptic feedback when reviving a run

#### bot
- Rewrite the Telegram bot service in Rust (tokio/axum/sqlx) with the same Mini App API contract

### Fixed
#### home
- Restore home screen rendering after a broken featured card experiment

## 2026-12-04

Firewall and Meatgrinder HUD pop feedback · HUD pop feedback for dome raid and best scores · Suez and Balloon HUD pop feedback · Meatgrinder squads and HUD juice · Botutil Rust service, haptics, and UI juice

### New
#### firewall
- Pop in delivered and proxy counters
- Animate crate card entrance
- Pulse swept tunnels for urgency

#### meatgrinder
- Pop in wave and base HP HUD values
- Render squads of soldiers instead of number bubbles
- Add send burst particles at gate
- Add pop animation to wave banner

#### dome
- Highlight combo multiplier and pop blackout alert

#### ui
- Pop in best-score updates across games
- Add subtle pop-in glow and sticker press feedback
- Add subtle button glow and hazard dot sway
- Balance heading text wrapping

#### raid
- Pop in wave and boss HUD updates

#### suez
- Pop in queue and excavator status changes

#### balloon
- Pop in photo count on change

#### runcomrade
- Pop in boost and shield HUD badges

#### bot
- Extract invite and catalogue pure utilities into a Rust REST service (`services/botutil-rs`) with Python fallback client
- Extract invite and catalogue utilities to rust REST service

#### energiewende
- Add haptic feedback on grid damage

#### centrifuge
- Add haptic feedback on hurt

#### bordershift
- Add haptic feedback on wrong decision

#### chipfab
- Add haptic feedback on shortage hit

#### leakpatrol
- Add haptic feedback on flood

#### petrobras
- Add haptic feedback on wrong decision

#### rareearth
- Add haptic feedback on hurt

#### redsquare
- Add haptic feedback on miss

#### vault
- Add haptic feedback on heart loss

#### veto
- Add haptic feedback on wrong or timeout

#### whack
- Show live combo multiplier in HUD

#### slice
- Pop and highlight live streak multiplier

### Improved
#### firewall
- Pop in delivered and proxy counters
- Animate crate card entrance and pulse swept tunnels for urgency

#### meatgrinder
- Pop in wave and base HP HUD values
- Render squads of soldiers with helmets instead of number bubbles
- Add send-burst particles when dispatching soldiers
- Add pop animation to the wave-clear banner

#### ui
- Pop in best-score updates across game headers
- Make score pop-ins brighter and bouncier, add score glow, sticker press feedback, yellow button hover glow, gentle hazard-dot sway, and balanced heading wrapping

#### dome
- Highlight combo multiplier and pop blackout alert

#### raid
- Pop in wave and boss HUD updates

#### suez
- Pop in queue and excavator status changes

#### balloon
- Pop in photo count on change

#### runcomrade
- Pop in boost and shield HUD badges on appearance

#### whack
- Show live combo multiplier in HUD

#### slice
- Pop and highlight the live streak multiplier

#### energiewende
- Add haptic feedback on grid damage

#### centrifuge
- Add haptic feedback on hurt

#### bordershift
- Add haptic feedback on wrong decisions

#### chipfab
- Add haptic feedback on shortage hits

#### leakpatrol
- Add haptic feedback on floods

#### petrobras
- Add haptic feedback on wrong decisions

#### rareearth
- Add haptic feedback on hurt

#### redsquare
- Add haptic feedback on misses

#### vault
- Add haptic feedback on heart loss

#### veto
- Add haptic feedback on wrong or timeout

#### bot
- Add Rust unit tests, Python fallback unit tests, and Python E2E tests for the botutil service

#### web
- Add Playwright smoke E2E config, firewall crate-effect tests, and meatgrinder wave-bonus test

## 2026-12-03

Haptic feedback and hurt shake polish · Firewall contraband crates, Purr Pentagram fix, and combat juice · Raid Campaign moves into Raid Zone as the Outpost campaign map · Raid Campaign: walkable linear story missions on a raid map

### New
#### meatgrinder
- Add base-hit red flash overlay
- Add kill and wave sound cues
- Grant bonus soldiers on wave clear
- Add floating wave-clear score pop
- Add haptic feedback for combat events
- Add kill particles shake and wave banner
- A 3-lane defense game: Soviet soldiers march down toward your base, and you send your ready soldiers up through gates that add, multiply, subtract, or divide them to hold the line
- Add Meat Grinder gate-run game

#### whack
- Add screen shake on hurt
- Add haptic feedback on hits and mistakes

#### firewall
- Make tiktok and temu crates affect gameplay
- Winnie crate attracts extra censor sweep
- Add floating score pop on delivery
- Scale possession chance with suspicion
- Add haptic feedback for crate outcomes
- Add Alice Huang spy and ghost leather jacket possession
- Add tiktok temu and winnie crates
- Add delivery shake and pop feedback
- Add Great Firewall GPU smuggling mode

#### slice
- Add screen shake on hurt

#### games
- Add hurt shake to balloon gpsliar suez venezuela
- Add background images to meatgrinder and firewall

#### flamingo
- Add crash screen shake

#### runcomrade
- Add screen shake on hurt
- Add haptic feedback on hurt

#### raid
- Add screen shake on hurt
- Fold story mode into linear campaign outpost

#### suez
- Add haptic feedback on overflow

#### balloon
- Add haptic feedback on hit
- Photos are now scored on altitude, framing and weather, shown after each snap, so lining up a good shot pays more than a drive-by
- A forecast strip before launch shows the first two wind patterns to help plan the climb

#### venezuela
- Add haptic feedback on hurt

#### avatar
- Gift unlocked cosmetics to friends: your own agent carries the parcel to them in a little animation; a shareable link works for anyone, and the bot credits the look once per account
- Four free cosmetics from gift codes: `FLAMINGO` (a full pink flamingo suit), `SKY`, `ORANGE` and `SLATE` shirt colours
- Every game now opens at least one agent cosmetic when you play it, and the catalogue starts with only a small basic set unlocked

#### alignment
- Recalibration charges, a visible model mood and a streak bonus for steady answers
- A new AI-control game: reward precise, creative or pleasing answers across eight prompts and keep the model helpful without letting it drift
- Dario Amodei joins as an Anthropic guest, very serious about safety and even more serious about the invoice

#### gpugrid
- Emergency coolant charges that drop the heat on every rack
- A new Novideo scheduling game: send compute jobs to three racks, keeping them cool enough to avoid three thermal alarms

#### feedtuner
- Fact-checks that trade reach for a much bigger drop in outrage
- A new Meta ranking game: promote, hold or demote posts while keeping reach up and outrage down

#### modelhearing
- A filibuster action that talks a witness down without spending a briefing
- A new hearing game: Amodei argues to ban Chinese AI models while Huang, dating a Chinese spy, demands unlimited access; spend five briefings to hold the policy dial in the compromise band

#### shop
- A `PRO6M` gift code that grants six months of Pro and five revival tokens once per Telegram account, redeemable from a bot link, a Mini App link or the supply depot
- Pro players get a warm gold wash and a slow sheen on the page, and the gift confirmation names the exact date Pro runs to

#### warroom
- Pro grants a second council directive every day, so a campaign can move faster without changing what a directive costs

#### fleethunt
- Pro adds a few extra shots and one more sonar scan to each day's supply, so a hunt lasts longer

#### convoy
- Ship choice before a run: the tanker is balanced, the corvette trades a heart for speed and a narrower silhouette, and the tug is slow but efficient and starts with an escort

#### vault
- A heist timer: the vault locks when time runs out even with hearts left; matches buy time, the bonus pair buys more, and mismatches cost it
- The banker glances towards the side of the grid hiding the gold-and-cheese pair until it is found

#### tycoon
- Delivery contracts: a time-limited barrel target that pays a cash reward and a small permanent output bonus, offered again after each run
- Pro extends away-time earnings to a 24-hour shift credited at full speed
- The bank now shows the active contract's progress and time, and toasts announce new, completed and missed contracts

#### beachhead
- Squad synergies: boats carrying complementary troops hit harder — combined arms, fire support, field medics and breach-and-clear — with the active ones listed in the landing party sheet

#### hackers
- Add casebook story, epilogues and cast mail

#### purrpentagram
- Add lookalikes, relational clues and story epilogues

#### story
- Add daily story campaign mode

#### raidcampaign
- Add linear story raid campaign mode

### Improved
#### firewall
- Make TikTok deliveries distract censors (-heat) and Temu deliveries slip in an extra proxy
- Winnie crates attract an extra censor sweep while on the board
- Add floating score pop on delivery
- Scale ghost-jacket possession and suspicion danger pulse with rising suspicion
- Add haptic feedback for crate outcomes
- Add Chinese spy Alice Huang, a floating ghost leather jacket that drifts around and possesses Jensen Huang, animated character scene, and playful spy/dialogue reactions
- Add an atmospheric cyber background image
- Add TikTok server, Temu knockoff, and banned Winnie-the-Pooh/Xi Jinping contraband crates with special reactions and alerts
- Add delivery shake and pop feedback on crate outcomes

#### meatgrinder
- Add base-hit red flash overlay for clearer damage feedback
- Add kill and wave-clear sound cues
- Grant bonus soldiers on wave clear
- Add floating wave-clear score pop
- Add haptic feedback for combat events
- Add an atmospheric battlefield background image
- Add kill particles, base-hit shake, and a wave-clear banner for punchier combat feedback

#### whack
- Add screen shake on hurt for stronger hit feedback
- Add haptic feedback on hits and mistakes
- Follow-up chains: every third hit queues one more talking head in the same podium a moment later, worth a bonus if you catch it before the statement ends

#### slice
- Add screen shake on hurt for stronger hit feedback

#### balloon
- Add screen shake on hurt for stronger hit feedback
- Add haptic feedback on hits

#### gpsliar
- Add screen shake on hurt for stronger hit feedback

#### suez
- Add screen shake on hurt for stronger hit feedback
- Add haptic feedback on overflow damage
- A slow tide cycle: at high water the wedged ship moves more easily but the waiting queue grows faster; at low water the queue eases off

#### venezuela
- Add screen shake on hurt for stronger hit feedback
- Add haptic feedback on hurt

#### flamingo
- Add crash screen shake
- Keep the flamingo head visible at the top of the screen by raising the top clamp

#### runcomrade
- Add screen shake on hurt for stronger hit feedback
- Add haptic feedback on hurt

#### raid
- Add screen shake on hurt for stronger hit feedback
- Fold Story Mode into Raid Campaign: play Zelensky, Merz, and Musk story dialogs as linear mission briefings on the Outpost run
- Redesign the campaign Outpost as a linear map with authored enemy groups, arena checkpoints, and character objectives

#### story
- Remove Story Mode as a separate game; its campaign now lives inside Raid Zone

#### falklands
- Two reconnaissance sorties: the next few zones are scouted and hazard damage is halved

#### leakpatrol
- Floods now push water into neighbouring rooms, so one lost room puts the next one at risk

#### hackers
- Three proxy hops per contract: burn one to knock 18 points off the trace meter when the firewall is closing in

#### dome
- Three selectable interceptors: a fast one for late leakers, a heavy one with a wide blast for clusters (costing two rounds), and the balanced standard shot

#### bordershift
- A queue-control meter: correct calls give the post more nerve and the next convoy waits longer; wrong calls cost control and speed the queue up

#### recon
- Strikes backed by more sensor readings now pay a bonus; firing at an unread contact is reckless and raises escalation

#### home
- A single one-tap Continue button on the start screen, with the last game's icon, opens the game you played last
- A single wallet strip in the supply depot (coins, revives and ads left), with Pro kept to its own card
- A short "why did that happen?" hint on lost result sheets, chosen by the game's play style
- A one-time Starter Pack in the depot: five revives, seven days of Pro and a week without ads
- Gift a month of Pro: one Stars purchase produces a shareable link the recipient claims once
- One cosmetic every week at a fixed 30% discount, with the price set by the bot
- Your own agent appears on the result sheet: the worn look sparkles on a win and droops on a loss

### Fixed
#### purrpentagram
- Fix random errors when a riddle uses a "between purrs" or lookalike clue by adding the missing translations

#### flamingo
- Prevent head clipping into obstacles and top cutoff
- Stabilize purr pentagram clues and flamingo top clamp

#### raid
- Move campaign into outpost map with missions and dialogs

#### hackers
- Add casebook mail thread and lore wiring

#### story,purrpentagram
- Restore missing i18n keys and rename story back to Raidzone

#### meatgrinder
- Redesign as 3-lane soviet defense with gates

#### story
- Restore Story Mode name to avoid Raid Zone confusion

## 2026-12-01

### Fixed
#### chess
- A bare Putin king can no longer escape with a draw

## 2026-11-28

Interactive how-to-play walkthroughs in every game, with spotlights on the controls they describe.

### New
#### beachhead
- The two commanders are now animated 3D renders from Blender: the Azov commander raises his pistol
- Add squad synergies that boost complementary landing troops

#### changelog
- An in-app version history sheet and a public changelog page
- Entries grouped by change type and by the part of the game they touch

#### shop
- Agent looks for Telegram Stars: a tinfoil hat, laser eyes, a gold shirt and neon pink hair, bought once
- Redeem the Pro gift code through the account and show the result
- Show the Pro gift duration and give Pro players a gold sheen
- Unify wallet strip and add result-sheet hints
- Surface starter pack, pro gifts and the weekly deal

#### flamingo
- The Crimea bridge is now a big target: fly into it to bring a span down for 150 points

#### telegram
- Search games from any chat in Telegram's inline mode: type `@game_ww3_bot games Flamingo` and open a

#### tutorials
- Every game's how-to-play screen is now an interactive walkthrough instead of a wall of text: one
- The wizard has a progress bar, Back, Skip and Next, works with the arrow keys and Escape, and the

#### whack
- Add follow-up chains with a bonus for the second card

#### slice
- Add formation volleys in later waves

#### suez
- Add a tide cycle that changes pull strength and queue growth

#### balloon
- Score photo composition and show a wind forecast

#### avatar
- Add halo, cowboy hat, star eyes, beard and clown nose looks
- Unlock looks by best score and sell three new ones for Stars
- Draw the flamingo suit and gate most options behind play
- Gift cosmetics to friends with an animated delivery
- Make the worn look react on result sheets

#### alignment
- Add AI reward-tuning game for Altman and Amodei
- Give Amodei a voice on the result sheet and add the preview
- Add model mood, recalibration and streak bonus

#### gpugrid
- Add Novideo GPU scheduling game
- Add emergency coolant charges

#### feedtuner
- Add Meta feed ranking game
- Add fact-checks that trade reach for calm

#### modelhearing
- Add the Amodei versus Huang Chinese-model hearing game
- Add a filibuster action

#### warroom
- Give Pro a second council directive each day

#### fleethunt
- Give Pro extra daily ammo and a scan

#### convoy
- Add ship classes with distinct hull, speed and fuel traits

#### vault
- Add heist timer and a banker glance toward the bonus pair

#### tycoon
- Add time-limited delivery contracts with a permanent output bonus
- Give Pro a 24-hour full-speed offline shift

#### maze
- Add breadcrumb trail and blocked-move feedback

#### merge
- Add three scored run objectives

#### bot
- Add PRO6M gift code granting six months of Pro
- Add five revival tokens to the PRO6M gift and report its end date
- Record and claim cosmetic gifts, with start-link support
- Add starter pack, pro gifts and a fixed weekly cosmetic deal

#### theme
- Add Amodei as an Anthropic guest with portrait and flag

#### killswitch
- Add swarm relay chains that drop a whole group with one cut

#### recon
- Reward corroborated strikes and penalise reckless shots

#### bordershift
- Add queue control that buys patience on correct calls

#### assets
- WebP mascot, stickers and emoji packs

#### dome
- Add swift and heavy interceptor types

#### hackers
- Add proxy hops that buy back trace

#### leakpatrol
- Spread flood water into adjacent rooms

#### falklands
- Add reconnaissance sorties that soften hazard damage

#### purrpentagram
- Give the cats a tiny AI-lab brand mark on their rear

#### giftcode
- Add four free cosmetics including the flamingo suit

#### preview
- Capture card screenshots for the four AI modes

#### home
- Add one-tap Continue for the last played game

### Improved
#### slice
- Later waves mix in formation volleys: crossing pairs and V shapes whose arcs are laid out for

#### merge
- Three optional run goals, drawn each game and paid out on completion: reach a ship tier, clear

#### maze
- A faint breadcrumb trail shows the route already walked, with the last step picked out
- Bumping into a wall or a locked door now flashes that edge, so a blocked move reads at a glance

#### telegram
- The legal links in the bot (purchase consent, `/impressum`, `/agb`, `/widerruf` and `/datenschutz`) now open the

#### tutorials
- Steps spotlight the control they actually describe — the board and cards in Chess, the armory in

### Fixed
#### runcomrade
- Every obstacle you hit now costs a heart, and runs get faster and busier sooner

#### telegram
- Telegram Stars purchases go through again: revival tokens, Pro and agent looks can be bought in the
- Games opened from a group chat drop the back button and use a slimmer banner, and their playfields fit
- The score in a game's banner is readable again

#### tutorials
- Tutorial steps work from the very first visit, before the game is started: tapping the highlighted
- Closing the walkthrough in Curling, Shuffle, Slider and Tycoon resumes the game again instead of

#### shop
- Distinguish bot failures from unknown gift codes

#### bot
- Stack the Pro gift on top of an active subscription

#### home
- Keep one Continue button and show the game's icon

## 2026-11-27

### New
#### telegram
- Link the legal pages on the game website

#### tutorial
- Add shared interactive spotlight tutorial wizard

## 2026-11-25

### New
#### telegram
- Search games from Telegram inline mode

#### beachhead
- Render the commanders as animated Blender sprites

### Fixed
#### telegram
- Open Telegram Stars purchases without the operator-data gate

## 2026-11-24

### New
#### bot
- Sell agent looks for Stars, link the legal pages and add a Telegram contact

#### flamingo
- Make the Crimea bridge a big target to strike
- Redraw the Kerch bridge as an arched viaduct and vary time of day and weather

#### shop
- Sell agent looks for Telegram Stars
- Sell a pack of five revival tokens for Telegram Stars

#### legal
- Add the Telegram contact to the imprint

#### home
- Move the leader picker above the game list and drop the filter chip

#### fury
- Add strait, dawn and autumn backdrops and weather for every theme

- Litfass house adverts, MN5 gift code, one-time purchase consent and an admin statistics page

### Fixed
#### bot
- Cover agent looks in the consent, AGB, Widerruf and Datenschutz
- Name the legal links in the reader's language
- Name the legal links in English for every reader
- Show every player of the chat on the group game leaderboard

#### runcomrade
- Every obstacle hit costs a heart, and runs get harder

#### telegram
- Fit group games to Telegram's game browser and keep them readable

#### dome
- Grow the sky on portrait screens so the playfield fills the height

#### balloon
- Stack the wind layers into a taller sky on portrait screens

#### ui
- Show only the icon on game header buttons on narrow screens

## 2026-11-23

### New
#### changelog
- Group entries by type and scope

## 2026-11-17

A mission-board home screen, small new toys in several modes and a fresh art pass.

### New
#### home
- The start screen is now a mission board, with games grouped by playstyle and a leaner profile
- Game cards stay on a dark stage and the start screen no longer scrolls sideways

#### physics
- A shared fixed-step physics world that every game mode builds on
- Particle effects and joyful feedback shared across all modes

#### convoy
- A fuel meter that tankers refill by driving through barrels

#### maze
- A shared daily building with its own best time

#### slider
- A rival campaign the press conference can push back

#### flamingo
- A rare Crimea bridge that is worth a lot of points

#### parking
- One hint per level, now finished

#### telegram
- A mock login with a fake bot database for local development

#### ui
- A refreshed game frame without sideways scrollbars

#### assets
- The canonical brand bomb for the PWA, regenerated game cards and missing link previews

#### telemetry
- A local-only event log with an in-app dashboard

### Fixed
#### flamingo
- Crashes into the Crimea bridge are labelled

#### dark
- Better contrast and readability in the night theme

## 2026-11-16

### New
#### telemetry
- Local-only event log with an in-app dashboard

#### ui
- Refresh the shared game frame and kill sideways scrollbars

#### home
- Rethink the start screen as a mission board

#### juice
- Shared particle physics and joyful feedback for every mode

#### physics
- Shared fixed-step planck world for game modes

#### cards
- Regenerate every card without the game shell

#### assets
- Use the canonical brand logo for PWA and fill missing OG images

#### convoy
- Add a fuel meter that barrels refill

#### maze
- Add a shared daily building with its own best

#### slider
- Add a rival campaign the press conference can push back

### Fixed
#### home
- Drop the tagline and the mode search

#### hackers
- Rename the effect() helper that shadowed the Svelte rune

#### dark
- Improve contrast and readability of the night theme

#### slider
- Rename the local state that broke every $state rune

## 2026-11-11

Crossovers between the games, group play with chat leaderboards and a full Beachhead base builder.

### New
#### beachhead
- A sea-map base builder: place, move and upgrade buildings and defences, train troops and heroes, socket crystals and raid other players' islands
- Hero screens for the Azov commander and Prigozhin, with troop and support skills upgraded in the lab
- Round timers, rising prices, bigger storage, expeditions with reward chests and a defence test for your own base

#### hackers
- A green terminal with a boot sequence and typed output, contracts against systems from the other modes and a bank of DogeLite
- Hardware and software shops, favourites, a mail archive and terminal easter eggs
- Other players' dossiers, a firewall log with a hack-back button and thefts taken from their banks

#### telegram
- Group games with chat leaderboards across sixteen more arcade modes
- A rewritten bot with payments, invites, streak reminders and its own server for raids and hacks between players
- When a group run beats someone's best, your agent runs past them on the result sheet's leaderboard

#### crossover
- Gifts between the games: Prigozhin's hammer for the raids, crystals for Beachhead, Fake News and DogeLite from hacking
- The Matrix coat for finding the whole hacker network

#### cloud
- Mirror progress to your Telegram account, with a transfer link that carries browser progress over

#### rivals
- A server contract and a validated client for raiding and hacking other players

### Fixed
#### rivals
- Skip a rival entry the client cannot read instead of dropping the whole list

#### bot
- An invite link makes two players friends, and the bot answers the friends and presence calls the app already makes

## 2026-11-10

### New
#### beachhead
- A 22 × 22 home island with room for every building and 40 defences, moving bases from the small island towards the middle
- Mines up to the headquarters level plus one, and each gun its own allowance that grows with the headquarters
- A base builder menu, with the headquarters level on a round badge, resources as a row of bars, sky blue dock buttons, and a picked building's name and level floating above it with round info and upgrade buttons under it
- An upgrade window with the building on a lit tile, every number as a bar with the next level's gain in green, and the build time beside a big green button with the price
- Drag a picked building or mine to move it instead of a separate arrange mode with arrows, drop the level badge and the prices under the tag, plain one-colour buttons again, and springy tags, hopping resource numbers and a burst of stars on upgrade
- A player's own buildings look in a raid and in the defence test just as they do in the home base, at their level
- A sea map in the manner of a base builder, with the activity log as a panel of tinted rows down the left edge, island names and level badges that float over every island, the resources top right, the troops ready to land bottom left and a big home button bottom right
- The cottages stand on the grid like every other building, so they can be picked up and moved
- A new building from the store waits on the island to be dragged to its spot and built with a button, and the store shows each kind of building once with how many of it stand
- One upgrade button everywhere, green with an arrow when it can be paid and grey with a lock instead when the resources are short
- Proper hero screens for the Azov commander and Prigozhin, drawn as in battle with their attack and skill as bars, and the troop screens on the same layout; the Azov commander gets his own battle figure with a raised pennant

### Fixed
#### icon
- Serve the Telegram globe bomb under new icon names, so home screens that kept an older icon fetch the bomb again

## 2026-11-06

### New
#### cloud
- Mirror progress to the Telegram account, hint browser players to continue in Telegram and carry their progress over with a transfer link

#### hackers
- A bonus round on the bank's desktop after every contract, with the cast's silly folders, sticky-note clues, free apps, coin piles and a DogeLite vault lock
- Bank owners from the cast, programs, mail and camera tabs on the desktop, a network of systems from the other modes, a mail archive and terminal easter eggs

#### crossover
- Gifts between the games (Prigozhin's hammer for the raids, crystals for the beachhead, Fake News and DogeLite from hacking) and the Matrix coat for finding the whole hacker network

#### telegram
- Offer sixteen more arcade modes as group games with chat leaderboards (convoy, merge, shootdown, flamingo, slice, whack, runcomrade, dome, leakpatrol, killswitch, veto, shuffle, centrifuge, rareearth, balloon, grain)
- When a group run beats another player's best, show the player's own agent rushing past them to the new place on the result sheet's leaderboard

#### bot
- Rewrite the Telegram bot with python-telegram-bot and PostgreSQL, keeping its commands, payments, invites, streak reminders, legal pages and the game's endpoints, and offer all seventeen group games

## 2026-11-05

### New
#### beachhead
- A plain sea log on the chart, one line per event, tap to fly to the island it happened on
- Raid other players' bases from the chart in Telegram, lose stock to their raids, revenge flags and raid lines in the sea log

#### rivals
- The bot server contract and a validated client for raiding and hacking other players

### Fixed
#### hackers
- Pin the keypad and log so the contract never shifts, keep the shell above the on-screen keyboard, add tap commands and a title bar

## 2026-11-04

The five-mode pass: the new arcades made playable, animated and translated.

### New
#### games
- New modes: Grain Corridor, Shadow Fleet Shuffle, Iceberg Curling, Starlink Kill Switch, Recon, Iron Dome, Falklands, Fleet Hunt, GPS Liar and Purrpentagram
- Curling gets two stones per end with sweep, curl, gambles, hazards and scored rings
- Slice is reworked into an approval-rating survival game with rallies, scandals and a press conference
- Warroom gets a crisis desk, council directives, escalating pacts and a ranked result screen
- Grain Corridor, Shadow Fleet Shuffle and Kill Switch get canvas playfields, waves and star ratings

#### hackers
- A fullscreen green terminal with a boot sequence, typed output, glitches and flashes
- A persistent profile with a bank, hardware and favourites, plus a shop for software and upgrades

#### recon
- FPV, satellite and UAV views with their own zoom, HUD and camera controls
- Thermal vision, artillery barrages, ground orders, moving contacts and hidden bunkers

#### sound
- Sounds and haptics for the remaining effects and every mode in the pass

#### pwa
- A new-version nudge that appears as a bottom sheet

#### i18n
- Missing strings for the new modes in all six languages

## 2026-11-03

### New
#### beachhead
- Takebacks, fortifications and radar chart
- Multiple upgradable warehouses per resource
- Azov commander, dojo and card drops
- Orc visuals and cloud borders
- Land on the bottom-left beach of the isometric battle view
- Orc lands in the north and a cloud-covered sea chart
- Proper resource icons for logs, rock, iron ingots and gold coins
- Retrain fallen troops with gold and drop the star ratings
- Full-screen landscape base builder interface with icon HUDs
- Make buildings cost twice as much and take five times as long
- A little builder hammers at every building under construction
- Limit every stockpile to what its warehouses hold
- Buildings and boats grow with their level and boats show their waiting troops
- Put your own base in the middle of the sea chart
- Give the home island a forest for wood and a mountain with an iron mine
- Train the support skills at the training ground
- Open the training ground to see and upgrade troop and skill levels
- A detail screen for the Azov commander
- Tapping a builder hints that Pro unlocks a second building slot
- A defence test mode that attacks your own base
- Slope the home island into the water on the attacking side
- Fifteen more islands in icy, jungle and desert biomes with fitting defences
- Enforce landscape on every screen
- Declutter the islands on the sea chart
- Limit every attack to three minutes
- Collect hero shards from every conquest to promote the commander
- Tap a resource in the HUD for its production and storage
- Cottages that pay gold taxes and a quarry ditch that digs stone
- A bunker that keeps 20% to 80% of the stockpile out of raiders' reach
- Defensive guns for your own base, unlocked by the headquarters level
- Pinch to zoom and drag to pan the sea chart, your island and the battle
- Move the mountain and its quarry to the back of the island
- Show how long an upgrade takes next to its price
- A victory screen in the manner of a base raid, with the time of the attack
- See what troops, guns and buildings look like before upgrading them
- Crystals that overcharge buildings and lift the whole base
- A crystal sheet to slot, merge and see every crystal
- Missiles and shells set off mines, each mine goes off its own way, and the Neptune strike is tighter
- Double and fourfold attack speed, fourfold for Pro only
- Move the achievements to a trophy button in the top left
- An EMP support skill that switches off defences, trained at the training ground
- Czech hedgehogs on every beach slow the tanks as they land
- Watch an ad to cut a tenth of a build's time
- Upgradable cottages, sawmill, quarry and iron mine
- Expeditions that return a chest of random rewards, started from the sea chart
- A store with category tabs, and only mines and hedgehogs can be removed
- A calmer selection chip and a detail sheet that opens on tap
- A log on the left of the sea chart with the next island to fall and the traffic at sea
- Show Prigozhin next to the Azov commander, with the troop's attack and ability animated
- Take the dotted lines between the islands off the sea chart
- No highscore, share or next attack; loot top left, timer and speed in the centre, and a give up button
- Make recruiting and retraining troops five times as expensive
- Troop levels are researched over time, and the lab shows details only when a troop is tapped
- Stack tanks, personnel carriers and howitzers in shaded layers so vehicles have height and visible sides instead of lying flat
- Placed defences have levels up to six that raise health and damage, limited by the headquarters level
- Tapping a defence opens its upgrade page, and the upgrade window shows only the next level in a smaller picture
- The expedition chest stays closed and throws out one reward per tap with an animation
- Show the resource bar and the help button only on the home island, not on the map
- Short vibrations on clicks, errors, rewards and explosions through the shared haptic setting
- Compact sea log with tappable chips, avatars and colours for lost, raided and defended bases
- Group the store into resources, guns, obstacles with the mines, and buildings, and open a building's upgrade page from it
- Mines cost three times as much and every defence of a kind can be upgraded in one tap
- The upgrade page shows only the target level, unlocks as pictures, unchanged stats, and the build time inside the upgrade button
- Warehouses, bunker, extra cottages and later boats are built from the store, the headquarters stores a little, defence upgrades run on builders with times, and the upgrade popup is narrow
- Support skills are researched in the lab like troops with a detail page and stat gains, and the heroes leave the training ground
- A boat under construction carries nobody, buildings gain health with their level, and upgrading all of a kind moves from the popup to the store
- Crystals show on buildings and defences and can be socketed from the popup, the lab appears in the builder bar, and builders work beside defences being upgraded
- A hammer sound for the builders, knocking in time with the swing

- (beachhead): Isometric base building

#### sound
- Link-snap, wave-horn and energy-empty effects

#### killswitch
- Eight waves with fast, swarm, hardened drones and news helicopters, link energy, precision cuts, stars and an unlimited-plan post

#### grain
- Ships, hold and ports, waves with drifting mines, patrol boats and mine fields, minesweepers and stars

#### shell
- An optional terminal back button, and terminal looks for the pause card and the result sheet

#### hackers
- Terminal sounds, haptics and flash and warning signals in the game store
- Fullscreen green terminal with boot sequence, typed output, glitch and flashes

### Fixed
#### beachhead
- Drop the paved slabs under buildings and draw the selection ring under them
- Put the victory sunburst in the stylesheet so the panel compiles
- Keep the picture sharp while zooming
- The defence test attacks your base from the correct side
- Redraw canvases sharp only after a zoom gesture pauses, so zooming no longer stutters
- Build tanks, personnel carriers and howitzers from shaded solids instead of stacked layers, and keep the zoomed canvases within a pixel budget so zooming during an attack no longer lags

## 2026-11-02

### New
#### hackers
- Own hardware and target selection in the rules - CPU mines more, RAM slows every trace creep, GPU takes a bigger siphon share - createGame accepts the profile's hardware and target index, contract wins advance it, trace-outs keep it - tests for costs, multipliers, storage guard and the target list
- Persistent profile with bank, hardware and favourites - finished runs bank their DogeLite, hardware is bought from it before a run - hardware feeds mining, trace creep and siphon share in the store - favourites and hardware survive reloads via local storage, profile guards bad data - tests for banking, hardware costs and favourite toggling
- Boot terminal as the start screen - shell with help, neofetch, targets, hardware, hack <ip> and clear - targets program lists addresses, stars favourites to keep them on top and starts a run - hardware program buys CPU, RAM and GPU levels from the bank - game-over sheet gets a way back to the terminal, strings in all six languages
- Add the hardware-boosted miner and siphon values
- Profile holds botnet + data - addBotnetNode guard, default with botnet, isProfile validates nodes
- Botnet rules file with nodes, data, download speed by cable
- Terminal shop + botnet commands + full-screen dark vibe
- Resolve recon conflict, keep hackers only
- Terminal full-screen + logoff + time tracking

#### config
- Rebalance producers (C=12, E=1.07, growth=1.12) and COST_GROWTH=1.12

#### economy
- Rewrite test expectations from producerDef baseCps instead of magic numbers

#### state
- Derive test expectations from producerDef instead of hardcoded constants

#### stores
- Fix test expectations using producerDef baseCps and OFFLINE_EFFICIENCY

#### recon
- Platform view selector on the play page and tutorial text
- View labels and platform tutorial text
- Tighter sortie time and harder decoy/cover/cold rates
- Mute structure colors so buildings blend with terrain
- Add radar/mortar/drone/supply contacts + barns/pylons/bridges
- Render new structures and new contact sprites
- Contacts move during active sortie
- Artillery barrage + ground orders (attack/defend)
- Enemies chase civilian cars, soldiers move to buildings
- Warehouses, bunkers, river + bigger varied terrain
- City building blocks, substations, farm/forest variety
- Buildings near soldiers highlighted targets

#### grain
- Store, canvas component and page shell

#### tycoon
- Multiplier tap-breakdown + 10 new progression upgrades
- Achievements either give game bonus or unlock clothing (monocle/cylinder)
- Ultra-expensive click + global upgrades (ultimate/immortal)
- Way more expensive click_eternal (50Q) + global_eternal (2.5Q)

#### combat
- Contacts move during active sortie
- Artillery barrage + ground orders (attack/defend)

#### components
- AchievementUnlock animation + reusable ClothingUnlock card

#### profile
- Group profile/hardware/botnet into feature dirs (hackers, profile, common)

#### sabotage
- Add 9 new levels + airport drone/plane theme
- Restore airport levels (before broken map fix)
- Restore airport levels from original feature commit

#### common
- Move non-game dirs (common, profile) out of game/; settings folder ready
- Back button returns to the game's level select

#### beachhead
- Island assault engine and expanded defences
- Shore base campaign and island income
- Shore base, island map and campaign UI
- Playable mode with map, base and assault screens
- Support skills, projectile physics and fullscreen helpers
- Skill bar, casting UI and livelier battle effects
- Resource economy and specialised landing troops

### Fixed
#### hackers
- Compute shop prices from reactive upgrade levels
- Shop shows the hardware-boosted miner and siphon values - drop the unused last-deposit field
- Remove leftover conflict markers from recon file

#### tycoon
- Parse error at hud breakdown mult; fix(sabotage): external edit kept
- Revert broken external edit (kind undefined runtime)
- Parse error at hud breakdown mult (line 232)
- Guard undefined owned in breakdown mult
- Guard missing reward.kind in ACHIEVEMENTS_BY_REWARD
- Guard undefined reward in achievementReward

#### recon
- Leftover conflict marker <

#### tycoon/sabotage
- Parse error + airport levels verified; both pages rebuilt clean

#### sabotage
- Revert broken airport levels (bad map rows + render)
- Remove broken airport levels (bad row lengths)
- Restore clean levels/render/text from pre-airport base

#### maze
- Start a level from the size choice on the game page

## 2026-11-01

### New
#### game-over
- Forfeit support for remaining modes (rareearth, runcomrade, shootdown, slice, suez, vault, veto, whack)
- Forfeit onQuit wiring for remaining mode pages + maple store
- Batch E (maple/venezuela/fury/purrpentagram/chess/blocks/merge) forfeit + pages

#### curling
- Full canvas playfield (stone physics, sweep, seals, penguin, 8-end scoring)
- Store forfeit + sealPositions + page fix

#### hackers
- Software upgrades (cost, buy, siphon, miner income, log events)
- Software shop in the terminal - HackersShop lists all five tools with level, effect and price - shop toggle in the trace bar, miner and wallet chips while installed - shop strings for all six languages
- Siphoned total on the game-over card - new stat key in all six languages

#### i18n
- Hackers software upgrade / siphon messages (en/de/fa/ru/uk/ar)

#### recon
- View-aware camera clamp, inView and setView
- Expose platform view in the game store (view, chooseView)
- Render the scope at each view's zoom with its own HUD
- Map drag and tap input through the active view's zoom

#### grain
- Pure corridor rules for the Black Sea run

### Fixed
#### curling
- Render import, canvas seed, store forfeit, page constructor

## 2026-10-31

A wave of rebuilt classics and a first set of brand-new modes.

### New
#### recon
- Procedural terrain and solvable sorties that scale with the sortie number
- A sortie engine with lock-on, strikes, collateral damage, AA fire and scoring

#### hackers
- Hermit Hackers rebuilt around breaking into a system, with a retro terminal and a crypto wallet

#### killswitch
- Starlink Kill Switch rebuilt as a canvas reaction game

#### games
- Shadow Fleet Shuffle, plus fresh cards for every new mode on the play page

#### tycoon
- Producer tiers, new events, a turbo perk and a fullscreen offline earnings overview

### Fixed
#### i18n
- Missing Oil Tycoon translations in all six languages

## 2026-10-30

### New
#### chipfab
- Event cards, nv/openai orders, gold layers, micro events, more engaging
- Remove meta/spacex from leaders, keep nvidia/openai

#### spacex
- Killswitch mode scaffold (rocket/starlink, drone links)
- Killswitch page + field scaffold

#### todos
- Curling, hackers, sabotage scaffold (engaging physics/animations)
- Shuffle/slider/grain scaffolds with mechanics, physics and animations
- Shuffle slider grain fully engaged mechanics + animations

#### hackers
- Full crypto/wallet/installation/breaker mode (kim/nk, retro terminal, brute force, lights out, siphon/worm)
- Rebuild Hermit Hackers around breaking into a system

#### recon
- Satellite/globalhawk/reaper imagery analysis mode (military target ID, camera switch, danger meter)
- Fpv drone camera + shell/artillery strikes (dropShell mechanics)
- Direct units attack/defend/destroy commands (FPV drone mode)
- Bunkers with foliage/buildings + open to reveal hidden targets
- Thermal vision, burn/napalm, radar/air def awareness, no open button
- SAR camera, synthetic aperture radar, structures (fuel/factory/power/work/hangar), moving people, thermal
- Replace the mockup state with a sensor and contact model
- Procedural terrain for the scope map
- Generate solvable sorties that scale with the sortie number
- Sortie run rules for lock-on, strikes, collateral, AA damage and scoring
- Canvas renderer and English text module

#### tycoon
- Green buy button when producer upgrade available (upgradeReady)
- Fullscreen animated welcome-back overview (offline production)
- Tier upgrade shows Double production/speed + glowing wave over producer card when ready
- Only double production tiers; -2% speed per upgrade; extra click multipliers (3x,4x,5x)
- 3 new events (strike, leak, bonus) + bonus=double crit rate 20s
- Tier upgrades now every 100 levels (100/200/300...)
- Last tier at 1000 gives +2% overall production
- Add turbo perk (+100% speed per level, 3 levels) for faster production
- Add 3 mega global upgrades + 1 god click upgrade, very high price

#### gpsliar
- Tankers + submarine attack fields (subTimer/subAttack/subDiverted)

- Add all new mode cards to registry + styles (shuffle/slider/grain/curling/sabotage/killswitch shown on root page)

#### shuffle
- Implement shadow fleet shuffle

#### killswitch
- Rebuild Starlink Kill Switch as a canvas reaction game

### Fixed
- Close open svg tag in CentrifugeDial (pre-existing build break)
- Killswitch field without unused export
- Clean svelte pages for shuffle/slider/grain/killswitch/hackers (no nested tags)
- Slider extra closing tag
- Add missing oil tycoon translations\n\nAdd message keys for the click, global and event upgrades plus the\nevents upgrade effect that were defined in the game config but missing\nfrom every language file, so the Oil Tycoon mode is fully translated in\nen, de, fa, ru, uk and ar

#### registry
- Remove duplicate IconRadar import

#### recon
- Clean up thermal button syntax + SAR camera, structures, people

#### tycoon
- Button colors — green tier upgrade / yellow level / greyed out if unaffordable
- White button for level up, yellow for tier upgrade, greyed when unaffordable
- Grey out with 40% opacity on correct color (white/yellow) instead of grey bg
- Btn-disabled DaisyUI class when unaffordable, no shadow/click
- PerkEffect guards undefined level (turbo/nationalize 500)
- Guard undefined perks[id] (turbo key missing from old saves) prevents nationalize 500
- Guard undefined perks[id] in sync to prevent nationalize 500
- Nationalize tab crash, producer scaling from platform16 on, crisis resolution crash

## 2026-10-29

Telegram sign-in, a custom agent, the raid and Oil Tycoon.

### New
#### telegram
- A bot with Stars payments, invites, streak reminders and legal pages
- Mini App sign-in, with the Telegram profile and streak passed to the bot
- Group games with chat leaderboards, starting with Block Puzzle

#### profile
- A customizable cartoon agent and a profile page to dress it up
- Looks unlocked by playing, by streaks and by levelling, plus ready-made presets
- Invite friends from the profile and earn a revival token for each one who starts the bot

#### raid
- A mo.co-style HUD, leave and result screens, weapon pages and a minimap
- New weapons, skills and armour perks, elite bosses and sandstorms
- Squad links shared through Telegram and a season of rewards

#### tycoon
- Oil Tycoon with producers, upgrade tiers, achievements and avatar hats
- Producer countdowns and rates, critical taps and nationalisation

#### career
- Revivals bought with Telegram Stars, a daily reward and double XP for Pro players
- A near-miss offer of a revival instead of an advert

#### social
- Gift codes in a leaner shop, with referrals, squads and friends kept apart

#### legal
- Imprint, privacy, terms and withdrawal pages, each with its own link preview

#### brand
- A globe-bomb app icon and a Telegram splash icon

### Fixed
#### layout
- Game controls stay clear of Telegram's fullscreen buttons

## 2026-10-28

### New
#### brand
- Make the splash icon just the bomb, one small monochrome path
- Add a cream splash outline for dark mode

#### avatar
- Roll a random look from a play-cube button

#### theme
- Give the game a dark palette that follows the device

#### convoy
- Steer the tanker by tilting the phone

#### settings
- Gather look, language and sound on a settings page
- Language picker as DaisyUI dropdown; fix hints z-50 bottom

#### home
- Put the player under the title as a profile badge

#### legal
- Add imprint, privacy, terms and withdrawal pages

#### seo
- Give the legal pages their own link previews

#### about
- List the legal pages in the legal section

#### telegram
- Put Block Puzzle runs on the leaderboard of the group they were opened from

- Group leaderboards with Telegram games, starting with Block Puzzle
- Play games only in groups, and point private chats to one
- Send the chat's leaderboard back with every score, and post games with Telegram's Play button only

#### raid
- Mo.co style HUD, leave screen, result screen and weapon pages
- Restyled season rewards, a squad section in the lobby and squad links shared through Telegram
- Elite Pion, reserved minimap colours, dust devils, boss stars, defense and boss fight HUD

#### redsquare
- Air targets (drones / flamingo) over the square

#### warroom
- Division experience levels, combat scaling, daily growth and exercise action

#### blocks
- Play without bonus objectives when opened from a group's game message

### Fixed
#### brand
- Draw the splash bomb as one closed outline
- Build the splash outline from lines and cubic curves only

#### home
- Keep the top controls clear of Telegram's fullscreen bar

#### play
- Let the petrobras, redsquare and tycoon fields span the header

#### theme
- Give the dark palette readable slates and form tones

#### telegram
- Read the group game session from the game page's URL

- Open the game page from Play, with the session as the credential

#### warroom
- Use hasFreeSlot for empty industry state; format WarRoomIndustry

#### layout
- Take out the squad link lines that slipped into e711434

## 2026-10-27

The first public build: the game collection, the career and the Telegram bot.

### New
#### games
- Dozens of playable modes, from chess and maze to Beachhead and the supply convoys

#### bot
- Telegram play with friends, raids on Beachhead bases and hacking other players' rigs

#### career
- Personal records, streaks, coins and a shop across every mode

## 2026-10-26

### New
#### career
- Shared coins, levels, a daily streak and a supply depot across the games

#### blocks
- Objective cards and a cascade meter

#### whack
- Statement categories that turn reflex into reading

#### ui
- Call the career currency Fake News

## 2026-10-24

### New
#### raid
- Live events, sprint, daily quests, a landscape lobby with the season screen and full weapon pages

## 2026-10-23

### New
#### games
- Fill the whole screen in raid, magyar's birds, flamingo flight, convoy runner and gps liar
- Full screen landscape games, edge-to-edge playfields and tutorials instead of in-game hints

#### fleethunt
- Black Sea Fleet Hunt, buyable revivals in four games and monetization plans

#### home
- Game cards show a faint gameplay screenshot, a bigger icon and the title only
- Dark game cards with the logo and white title on the left

#### raid
- Crystals, a monthly season track, new enemies, weapons, armour perks, terrain and weapon detail pages

## 2026-10-22

### New
#### raid
- Two skills for every weapon and lint fixes without disables

## 2026-10-21

### New
#### tycoon
- Production cycles, a nationalization shop, more producers and achievement boosts

### Fixed
- Restore the build and close the remaining offline gaps

## 2026-10-15

### New
#### tycoon
- Add Oil Tycoon idle clicker mode

#### wordle
- Add Sanctions Wordle mode

#### maple
- Add Maple Reserve Heist mode

#### rareearth
- Add Rare Earth Squeeze mode

## 2026-10-14

### New
#### blocks
- Dash of light shoots along cleared rows and columns

#### sound
- FPV-style electric whine for the Run Comrade drone
- Play a recorded laugh when a piece is taken in chess
- Use a recorded FPV drone for the Run Comrade chase

#### seo
- Open Graph and Twitter tags for the start screen, about page and every game
- Per-game link preview images with the game's icon

#### centrifuge
- Full roulette bowl with a ring of NOTHING pockets and red SOMETHING
- Redraw the calm one as the scowling marker-style chud

#### games
- Fuller playfields and new El Presidente moves

#### purrpentagram
- Possessed cat, look clues, poetic riddle, result sheet, lively cats
- Horned cat rises in the finished star, gentler purr, purr hearts back

#### flamingo
- Wildberries warehouse and Yandex datacenter targets, Pantsir towers and drone nets, weather
- Bring barrage balloons back as a top obstacle next to drone nets; drop focus ring on try again button

#### suez
- Add Suez Stuck mode

#### chipfab
- Add Chip Fab Rush mode
- Jason Huang of Novideo replaces The Jacket; RAM and GPU price tags, stronger relief from big modules

#### vault
- Add Gold & Cheese Vault mode

#### veto
- Add Security Council Veto mode

#### balloon
- Add Wandering Balloon mode

#### dome
- Add Iron Dome Juggler mode

#### gpsliar
- Add GPS Liar mode

#### leakpatrol
- Add Leak Patrol mode

### Fixed
- Add the missing Suez preview image and clear the lint errors on main

#### vault
- Rename the banner class so daisyUI's .toast no longer stretches it

## 2026-10-13

### New
#### venezuela
- Add El Presidente platformer mode

#### sondage
- Add Sondage Surge mode

#### home
- Leader flags and filter, result-sheet character, update hint
- Add leaders and result character to Sondage Surge and El Presidente
- Country-based leaders, Kim and Maduro, draggable result sheet

#### centrifuge
- Roulette-wheel dial, ゴゴゴ scares and suited chud, closer to the nothing ever happens meme

### Fixed
#### purrpentagram
- Petting by holding, clearer riddle progress and cats

## 2026-10-10

### New
#### beltroad
- Add Belt & Road: Fill Grid mode

#### chess
- Drop the hint under the cards and sit the hand closer to the board
- Confirm leaving a running game and selling a defense, fade out the welcome clip, stop sound on leaving

#### maze
- Add Bureaucracy Maze mode

#### purrpentagram
- Add Purr Pentagram riddle mode

#### energiewende
- Add Energiewende Panic mode

#### dronewall
- 7 new maps incl. scrolling big ones, elite levels, weather, new units and powers

#### centrifuge
- Add Centrifuge Spin mode

### Fixed
#### fury
- Trigger the bird ability on a mouse click outside the canvas

## 2026-10-08

### New
#### runcomrade
- Add Run Comrade endless runner mode
- Glance-back, weather, drone maneuver sounds and scared-face cameo

#### dronewall
- Bigger field, four maps, new enemies, Azov and Leopard melee units

#### chess
- Show a tapped card in full in a dialog with a button to use it

## 2026-10-07

### New
#### i18n
- Add Ukrainian and Russian locales, drop switcher focus ring

#### games
- Difficulty picker, animated oil flow, bigger shootdown, blocks blast

#### theme
- Add SVG caricatures for mascot poses and cameo portraits
- Redraw characters in the freeonis style, add Vance and more cameo jokes
- Give the mascot a neck back and add angry and sad Putin portraits

#### fury
- Random levels, three new birds, new structures, hills and changing backgrounds
- Phoenix and parrot, levels built around the new birds, ability sounds
- Play a recorded Ukraine welcome clip on a three-star win

#### chess
- Playing-card hand, filled pieces, Ukraine and USA cards, sharper Putin
- Putin laughs when he takes a piece, board and cards fit without scrolling
- Show Zelensky as the player opposite Putin

#### dronewall
- Add Drone Wall tower defense mode
- Auto-collected Soviet helmets, x1/x2/x4 speed, FPV swarms, aircraft and Patriots

#### parking
- Add Tanker Parking sliding-block puzzle mode

#### home
- Show every cameo in the header, fix Tanker Parking level select from the win panel

#### slice
- Add Radar Slice swipe mode

#### blocks
- Sweep a subtle blast along cleared lines and add place/clear sounds
- Puff a little dust off cleared cells

#### cameos
- Country flags behind every character, drop coffee, croissant and striped cloth
- Drop Putin's table, keep him small with his torso at the bottom edge

#### whack
- Add Whack-a-Spokesperson mode

#### gameover
- Show the mascot in a random game-over pose

### Fixed
#### build
- Migrate service worker to SvelteKit 3 modules

#### theme
- Slim down the mascot neck and lower the chin so it looks normal

#### lint
- Drop the svelte.config.js import removed by the SvelteKit 3 migration

#### blocks
- Move sweep gradients into CSS so formatting cannot break the template

#### pwa
- Drop SVG manifest icon and keep service worker install from failing on a single asset

#### cameos
- Extend Erdogan's torso to the bottom edge of his portrait

## 2026-10-06

### New
#### lives
- Add LivesBar with deep red hearts and use it in convoy, shootdown and minefield

#### shared
- Add pause overlay, cameo slot, daily seeds, About note and message helpers

#### drag
- Direct-manipulation touch controls for Blocks and Convoy with a shared pointer drag helper

#### i18n
- Add Arabic locale with Baloo Bhaijaan 2 font

## 2026-09-30

### New
#### convoy
- Let a single touch drag cross several lanes smoothly

#### pipeline
- Trim the mobile UI to essentials and fit the board without scrolling

## 2026-09-29

### New
#### sound
- Add recorded clips for mines, Patriot, Shahed, refinery hits and losses
- Add slingshot, impact and break sounds to Magyar's Birds, play the flamingo fart on the crash

#### games
- Show tutorial only on first play, trim mobile chrome

#### fury
- Rename to Magyar's Birds, add landmarks, rework pelican

#### blocks
- Make the board, tray pieces and dragged piece bigger
- Smoother touch dragging, ripple animation for cleared cells, keep dragging over illegal spots

#### merge
- Earn submarines with triple merges, show a how-to-play screen instead of permanent text

#### pwa
- Show install hint, drop redundant Shahed buttons, fit Magyar's Birds and Blocks without scrolling

#### convoy
- Widen the strait to five lanes and let the shore narrow in

### Fixed
#### assets
- Redraw flamingo bird SVGs, drop scratch preview renders

#### fury
- Style the placeholder dome after Red Square's onion domes
- Dome mirror symmetry, revert variable-height towers to canvas

#### pwa
- Add manifest, service worker and icons so World War 3 is installable

## 2026-09-28

### New
- Add shared services and game-over cameo
- Add shared placeholder sprites

#### blocks
- Add Block Puzzle mode
- Drag pieces onto the board, SVG assets, explosion sprite

#### minefield
- Add Minefield mode

#### merge
- Add Merge Tankers mode

#### convoy
- Add Convoy Runner mode

#### shootdown
- Add Shahed Shootdown mode

#### pipeline
- Add Pipeline Panic mode

#### flamingo
- Add Flamingo Flight mode

#### sound
- Add synthesized sound effects with mute toggle

#### fury
- Add Feathered Fury mode

#### assets
- Add mascot idle art and convert canvas placeholders to SVG

### Fixed
- Stop tracking local agent worktrees
- Let Tailwind utilities override the playful button and card styles

#### convoy
- Keep the mascot intro line gender-neutral

#### shootdown
- Keep the German blimp line gender-neutral
