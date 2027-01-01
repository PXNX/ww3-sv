# Changelog

All notable changes to the game, one section per UTC day. Entries are grouped by change type and by
the part of the game they touch; `scripts/changelog.ts` folds the day's Conventional Commits into its
section. The in-app version history and public `/changelog` page read this file.

## 2027-01-01

Stop opening the version history automatically after updates

### Fixed

#### maginot

- Keep the start card readable on short landscape screens

#### ui

- Restore the settings back link on legal pages
- Improve admin and telemetry dashboard accessibility

#### games

- Tighten the compact header on short landscape screens
- Harden focus management in game overlays

#### a11y

- Improve shop and profile accessibility
- Improve settings, legal and login accessibility
- Improve restored home page accessibility

#### storage

- Skip change notifications when storage is unavailable

#### changelog

- Stop opening version history automatically after updates

## 2026-12-31

Hardened gifts, smoother idle boards and cleaner translations

### Fixed

#### bot

- Harden session errors, gift recipients and init data validation

#### i18n

- Correct remaining Arabic, German, Persian, Russian and Ukrainian copy

#### a11y

- Keep Blocks and Sondage cells at 32px on small screens

## 2026-12-30

Gift looks follow your account, touch targets improve and assets get lighter

### New

#### bot

- Implement look gifts and fix owned looks and pending gifts

### Fixed

#### grove

- Prefer harvesting a card in reach over opening a nearby shop

#### games

- Keep every game board left-to-right in RTL layouts
- Mirror Grove HUD badges and pin fixed RTL scene compositions
- Keep touch targets at least 32px on narrow and short screens

#### raid

- Say the shared raid keeps running and enlarge the weapon link
- Let players join a squad mate's raid from the results screen
- Mirror squad effects and events and drain queued acts

#### ui

- Return focus after the interactive tutorial

#### warroom

- Render the map canvas at device resolution

#### avatar

- Claim gifted looks and show pending gifts
- Give gift claims dedicated copy in every locale

#### i18n

- Fix Persian spacing and leftover English fragments
- Complete Persian half-spaces and guard them with tests

#### gifts

- Keep claimed look gifts across devices

#### wordle

- Reflow the on-screen keyboard on narrow phones

## 2026-12-23

Purr Pentagram grows grooming, wards and charms; Silicon Grove adds a find streak and region rewards

### New

#### purrpentagram

- Add grooming, wards and charms across a multi-night run

#### grove

- Add a find streak that pays more with each good cut
- Pay a reward for completing each region's index

### Fixed

#### coop

- Follow the player id when it arrives after the match starts

## 2026-12-21

Steel Arena with squad mates: tanks glide smoothly instead of jumping around

### New

#### games

- Add a shared co-op session for squads with keeper handover and a join button

#### steelarena

- Play squad matches in one shared arena that anyone can start or join
- Slow bullets down a bit
- Add assault, sniper and mortar enemy hulls

#### popthebubble

- Add squad co-op in one shared bubble field
- Let squad mates swallow each other in the shared field
- Let the bubble grow much larger with the view zooming out
- Fill the size ring per growth step and cap the size at 1000

#### grove

- Add squad co-op in one shared open map

#### raid

- Let squad mates join a running hunt, boss fight or defense in one shared world

#### bot

- Add a Telegram deep-link sign-in for the web and the installed app
- Store and return shared avatar looks with friends and squads

#### site

- Sign in with Telegram from the browser or the installed app

#### squad

- Draw game avatars with cosmetics instead of Telegram photos
- Join a friend's squad from the friends list

#### shop

- Show a short consent line with legal links instead of the full text

#### boxfight

- Rename the mode to Punchline and rearrange the in-ring HUD

#### beachhead

- Trim the battle result panels to their content

### Fixed

#### games

- Keep in-game HUDs clear of the floating controls

#### steelarena

- Glide squad mates and mirrored tanks between timed positions instead of jumping

#### squad

- Stay in the current game after accepting a join

#### flamingo

- Give the bird art room for its head and beak

## 2026-12-20

Steel Arena's combat console moves to the top of the HUD, and squad presence and invites now reach the player anywhere in the app

### New

#### steelarena

- Move the combat console to the top and slim it down
- Compact the combat console into a single row
- Share a match with the squad and draw mates in the arena
- Let only the squad leader start a match

#### bot

- Serve the squad endpoints and the squad relay socket
- Give friends and squad members their Telegram picture
- Accept a session token in the squad socket handshake

#### raid

- Tell friends when the player is in a raid

#### auth

- Keep a device signed in with a session after a Telegram login

#### cloud

- Ask before the account copy replaces a browser's progress

#### squad

- Keep the squad button on the in-game HUD

#### games

- Draw the player's agent as the tank driver and the bubble's face

#### popthebubble

- Warp the avatar inside the bubble film

#### home

- Open the squad from the start screen

#### login

- Add a sign-in page and point the account prompts at it

### Fixed

#### squad

- Keep the squad line open app-wide so presence and invites reach the player
- Open a shared squad link in the game it came from
- Keep the squad working in a browser signed in by session
- Let the squad slots wrap instead of spilling under the share button

#### raid

- Keep the touch controls clear of notches and the HUD cards legible in full screen

#### cloud

- Keep the device session out of progress snapshots

#### avatar

- Open a game's look once it was played, career reward or not

## 2026-12-19

A full roster audit: games fixed across the collection, richer admin diagnostics and more tests

### Improved

#### diagnostics

- The diagnostics page now shows sessions, active days, events per session, activity by hour and a per-game opens/ends/best table

#### games

- Beachhead's sea chart now tells a campaign story: every island is a chapter, from the rum pier to the Admiral's throne
- Tapping a Beachhead island opens a dossier with its picture, chapter, intel, stars, best score and tax - and the victory screen closes the chapter with its aftermath and a Next island button
- Border Shift's night has a story: the radio sends a transmission with every shift, every call leaves a line behind, and the morning press conference closes it
- El Presidente's seven levels are chapters now: a story brief before each run, an aftermath on the win panel, and the trail so far on the level select

### Fixed

#### games

- Chess's board sizes itself to the screen again: the squares were only a few pixels wide on phones
- The home page's game cards are no longer clipped at the top and bottom, and the category headings dropped their count badges
- Space and E keep working in Pop the Bubble while a button has focus
- Steel Arena's start card, hull picker and upgrade panel fill the screen again instead of being squeezed into the bottom console
- Blocks has separate New game and Menu buttons, and its decorative workshop scene is gone
- Beachhead wins save the stars the battle actually earned, and each island keeps its best score
- Boxfight guests see the result sheet, and a dodge only grants its short invulnerability
- Vault ends the run when the clock runs out instead of locking the field
- Warroom's result sheet shows the real kills and losses, and a refused exercise no longer changes the map
- Droneworks stops a building's production while it is being repaired
- Hackers resets the auto-cracker with a new contract, and proxies cannot be burned while paused
- Merge, chess, energiewende, shuffle, pfand and blend clean their timers up when the page closes
- Split and feed do nothing while Pop the Bubble is paused or finished
- Stricter save checks in AGI Foundry and Raid quests

## 2026-12-18

Rival raids and hacks work again, cloud saves reach the bot, Steel Arena opens, and small-phone layouts are fixed

### New

#### steelarena

- A new tank arena: grow a salvaged scout car into a rolling fortress, harvest the field and fight hostile armor and loitering drones
- Spend level points on damage, reload, shell speed, armor, repair and engine, and salvage a new hull at levels 8 and 20
- Two battles: all vs all, where the computer hulls fight each other too, or blue vs red team deathmatch
- Each team's spawn zone is guarded: flamingos strike red hulls near the blue zone, Gerans strike blue ones near the red zone, and extra XP grows inside both
- Two more stats to grow: shell health lets a shell punch through several targets, and ram damage turns your hull into a weapon
- Every three minutes on the field pays a small bonus of XP and Fake News
- Raise each stat's point limit separately with Fake News, up to 10 points a stat
- Three new hulls on the brawler branch: an assault breacher, an ambush hunter that camouflages while standing still, and a mine layer with no gun
- Every salvaged hull brings 5 upgrade points, and the upgrade panel is redrawn as stat cards with icons, pips and the stat-cap workshop in one place
- Ramming is a real attack: a rammed hull is pinned in place and its damage pops up as a number
- The Fake News wallet sits at the top of the upgrade panel
- The combat console is redrawn as a dark armored panel with a segmented hull bar and a separate experience bar
- Bot crews now have personalities - aggressive, cautious, flanking and sluggish - each with its own range, speed, reload and turret turn
- A Squad button on the start screen opens the raid's squad lobby

#### popthebubble

- A new Agar.io-style arena: your AI bubble grows on RAM and GPU chips, swallows smaller models and is swallowed by bigger ones
- Boost to dart away from a bigger bubble, and read your size, rank and models eaten in the console
- Steer with a joystick that appears wherever you press (or WASD), and nearby chips drift into your bubble like a vacuum
- The readout moves to the top edge and the boost becomes a thumb-sized button with a readiness ring
- Glowing soap-bubble hulls, drifting dust, a growth ring in the console and a red edge when a bigger model closes in
- Eating feels bigger: a swallow streak multiplies the score, with shockwave rings, score popups and a harder shake
- Rival bubbles wear the AI companies' marks from the cameo roster
- Split in two or throw RAM/GPU chips with the new buttons: both cost size, and a smaller bubble is always the faster one; the halves merge back after a while
- Rival models react at their own pace: greedy, cautious, reckless and sleepy personalities
- A Squad button on the start screen opens the raid's squad lobby
- A combat console along the bottom edge keeps hull, XP, kills and the team score in view, and the game plays sideways

### Improved

#### home

- The start screen loads its card flags and leader portraits lazily and skips off-screen cards while scrolling
- The daily panel, daily goal and contest buttons wrap neatly on small phones instead of cutting text
- Long game titles hyphenate instead of running past their cards
- Sideways screens get a two-pane start screen with the roster leading: a denser game grid, a one-row leader filter and tighter style groups, with player, daily dispatch and links in the side rail

#### play

- Bigger header buttons in every game, and bigger Dome interceptor and Tycoon multiplier buttons
- Meat Grinder and Killswitch keep their start and lane controls on screen on a sideways phone

#### sound

- The long voice lines load only in the games that play them, which saves memory on the first tap

#### i18n

- Newer leader names appear in Persian, Arabic and Cyrillic script, and Persian spelling is corrected

### Fixed

#### rivals

- Beachhead raids and hacker attacks find rivals again, and their logs show who attacked you
- Friends lists show names and who is online
- Cloud saves and transfer links work with the Telegram bot
- Redeeming a gift code updates the Pro end date right away

#### shop

- The crate button and the single-token label no longer get squeezed on small phones

#### site

- Back buttons stay clear of Telegram's full-screen controls
- The volume slider fills from the right side in Persian and Arabic, and the English legal texts read left to right
- The language picker is announced properly by screen readers, and changelog days are easier to tap

## 2026-12-17

Lighter on battery and data, and safer purchases

### Improved

#### performance

- Installing the app downloads about 4 MB less
- Sound stops using the processor while the app is in the background
- Game fields draw fewer pixels on very sharp screens
- Curling, AGI Foundry and Meat Grinder stop drawing while paused or over

### Fixed

#### shop

- A purchase is checked against its price before you pay, and a one-time item can no longer be bought twice
- Revive tokens can no longer be spent twice at the same moment

#### cloud

- An oversized save from a transfer link is refused instead of half-replacing your progress

## 2026-12-13

Lint and format with bun, boxfight plays in landscape, and the raid screens lose their artwork

### New

#### raid

- Overhaul the lobby and drop the bunker artwork
- Drop the decorative war table from the results screen

#### boxfight

- Play the ring in landscape with a rotate card

### Improved

#### home

- Rebalance the game groups and split off covert ops
- One icon colour on every game card, and titles that stay readable in dark mode

#### ui

- The loading bomb's fuse burns down instead of a progress bar
- Bigger tap targets in the daily panel, contest row and cloud-save hint

#### changelog

- Give every day a title instead of just the date

### Fixed

#### boxfight

- Drop an unused variable

## 2026-12-12

Boxfight: a new ring mode against the computer or a friend, with supermoves

### New

#### grove

- Enterable caves with an underground layer, stalagmites and stalactites
- Drop the decorative gear badge from the shop cards
- Worlds gated by the Telegram player level
- Hardware kinds, boosters, a server farm and a home server
- Silicon pines, capacitor mushrooms and a soldering cabin

#### hackers

- The grove home server buys desktop time
- Cipher variants for the breach and a slimmer breach screen

#### changelog

- The full history since the first commit, always as a page

#### telegram

- Keep the Mini App login for the session

#### shootdown,runcomrade

- Immersive full-screen play

#### ui

- The loading screen shows the bomb with a live fuse
- A small share icon in the corner of the result sheet

#### leakpatrol

- The West Wing with hot files

#### dome

- An immersive field, neutral missile paths and ground-first keyboard aim

#### maple

- A sugar-shack diner with moose host, stove and snow window

#### minefield

- A stormy mined strait with periscope, sweeper and lighthouse

#### beachhead

- A chart sea, island trim and landing scenes

#### warroom

- A bunker panorama with map table, situation board and clocks

#### dronewall

- A fortified outpost with swarm, turret and debrief strip

#### gpsliar

- A spoofing van on the harbor quay under satellite orbits

#### fury

- A seaside bird HQ with pier, lighthouse and boardwalk

#### veto

- The Security Council chamber with mural, booths and press row

#### sabotage

- A plant yard and workshop wall around the job

#### droneworks

- A hangar cross-section with assembly line and strike siren

#### raid

- A staging bunker with war table, weapon rack and radio

#### venezuela

- A Lake Maracaibo coast with plaza, parrot and capybara

#### dragonstack

- The Shanghai basin with ship, quay and gantry crane

#### tug

- A muddy frontline with trench edge, duckboards and knots

#### petrobras

- An offshore platform over the Atlantic with a boardroom briefing

#### gpugrid

- A data-centre hall with live racks and coolant

#### alignment

- A reward lab with the model in its tank

#### energiewende

- A transition landscape with turbines, pylons and barge

#### modelhearing

- A hearing room with bench, gallery and press row

#### boxfight

- The fight engine, AI and friend relay protocol
- The ring page, mode entry and six-language messages

### Fixed

#### tycoon

- Focusable dialog and tablist roots

#### desktop

- Pin tab stops, progressbar role and tycoon tab pattern
- Tab patterns, radio board picker and labelled groups
- Sheet focus, arrow trim and a wider centrifuge column
- Start reachability, board height caps and ghost aim
- Merge arrows, pipeline tab stop and focus details
- Tab order, keyboard skills and dialog focus across four modes
- Key handling, focus and height fits across six modes

#### ui

- Give the pause dialog a focusable root
- A real dialog for pause, bigger taps in tutorial and result sheet
- The tutorial wizard leaves Enter and Space to real controls

#### beachhead

- Label the resource and builder controls

#### chess,curling

- Keyboard paths and focus for desktop

#### dragonstack

- Stop the ship animation when motion is reduced

#### minefield

- Derive the depth ticks and chain links

#### petrobras

- Keep the hatch gradient parseable

#### blend

- Keep the gauge band gradient parseable

#### telegram

- Confirm before a pull-down closes the Mini App

#### app

- Lock pull-to-refresh only during a game and inside Telegram

## 2026-12-11

More catalogue art: Maginot, Pfand, Pipeline, Meat Grinder, Iron Dome, Recon, Run Comrade, Red Square, Slice, Border Shift, Centrifuge, Chess, Chip Fab and Whack

### New

#### feedtuner

- A ranking control room with dials, ticker and stamp press

#### blend

- A terminal yard with tanks, manifold and quality gauge

#### merge

- A shipyard harbor with dry dock, crane and tugboat

#### purrpentagram

- A candle-lit parlour with cat, crystal ball and tarot

#### hackers

- Hand-drawn scenery for every camera feed

#### leakpatrol

- Drifting water and scene alignment polish
- A night refinery with pipes, truck and gauge

#### blocks

- Spacing polish for the workshop props
- A toy workshop with shelf and metronome

#### rareearth

- An open-pit mine with haul trucks, magnet and port crane

#### shuffle

- A shadow-fleet harbor with radar

#### vault

- A marble bank hall with a vault door and alarm

#### slider

- A press parlour with clock, trophies and microphone

#### firewall

- A Shenzhen checkpoint with tunnels, censors and GPU crates

#### agifoundry

- A foundry floor with GPU racks, coolant and the AGI eye

#### slice

- Cross-section faces and the blade ribbon
- A scene behind the slice

#### runcomrade

- The chase, particles and HUD polish
- Scenery and particles along the run

#### redsquare

- The square, the general and the marching columns
- A parade scene with general, columns and finale

#### chipfab

- The lithography bay and gauge wiring
- A fab floor with shortage gauge and module jackets

#### chess

- Board finish
- Carved pieces, a richer board and cards

#### centrifuge

- The panic set wired into the field
- A centrifuge hall with beacon, chyron and set

#### bordershift

- Checkpoint vehicles and inspection polish
- A border post with checkpoint, inspection and radio

#### whack

- Impact effects and richer art

#### recon

- A richer recon canvas and render

#### pipeline

- A refinery console with gauges, landmarks and scenery

#### pfand

- Bottles, cart and machine in the deposit hall

#### meatgrinder

- A grimmer front line in the render

#### maginot

- A fort scene with a surrender clock

#### dome

- A night skyline and richer interception art

### Fixed

#### rareearth

- Derive the magnet glow from its element prop

#### runcomrade

- Drop the redundant canvas role

#### pipeline

- Keep the hazard-stripe gradients parseable

## 2026-12-10

An art pass across the catalogue: more modes get hand-drawn scenes

### New

#### curling

- A polar rink with icebergs, seals and sweeping effects

#### balloon

- A parallax cross-country drift with wind chips and photo spots

#### convoy

- A night ocean with lighthouse, poster ships and depth-charge blooms

#### tycoon

- A living oil field, staged crises and an achievements wall
- A pumping derrick, an honest badge and harder reset points

#### grain

- A black sea crossing with wheat coast and port skyline

#### shootdown

- A dawn airspace with radar scope and layered explosions

#### flamingo

- A dawn steppe with weather, particles and a living bird

#### droneworks

- A hangar floor with belts, stations and a budget ledger

#### suez

- A desert canal with excavator, queue moods and a freeing celebration

#### killswitch

- A mission-control constellation over the refinery

#### falklands

- A South Atlantic chart with fleets, fronts and the talks fork

#### beltroad

- A maritime atlas with rhumb lines and harbor seals

#### fleethunt

- A Black Sea ops chart with radar and ship silhouettes

#### dragonstack

- A dusk Shanghai port with skyline, crane and water

#### petrobras

- A boardroom and a feed eye with tension meters

#### sondage

- An election-night map table, candidate and studio gauge

#### veto

- A council chamber with seated delegates, clock and gavel

#### tug

- A muddy frontline with standards, soldiers and a war drum

#### parking

- A harbor with lighthouse, crane and foam-wake ships

#### maze

- A blueprint office with props, lamps and a B-38 counter

#### wordle

- A sanctions desk with a stamp press and a customs officer

#### blend

- A loading terminal with a gauge, bubbling pumps and a tank

#### modelhearing

- A hearing room around the testimony

#### alignment

- The model in its lab, with meters and weight cards

#### feedtuner

- The timeline as a post card with meters

#### gpugrid

- A real cluster board with racks, fans and heat

### Fixed

#### ui

- Rejoin gradient strings that svelte-check cannot parse

## 2026-12-09

A cleanup pass: Minefield and Pipeline playable again, AGI Foundry and Meat Grinder redrawn, About folded into the settings, and fixes across a dozen modes

### New

#### grove

- Landscape HUD, a portal map and wilder country
- One shop per gear, and riddles to hunt down
- A far bigger world, growing VRAM and a story
- Portals between towns, and techbros with quests
- Walking together feels like one world
- The night needs a lamp, sold in five strengths
- Stores, selling, backpack gear, natural terrain and shared worlds
- Walk one big map of the chip regions with weather and day and night
- Silicon Grove, a foraging mode for graphics cards

#### bot

- Grove presence rooms for friends walking together

#### agifoundry

- Keep a running shift when the page is left
- A full art and layout pass, plus combat fixes

#### profile

- Service record without the career card, titled as the player's own
- One service record page for career and play stats

#### modes

- Start screens, shared result sheets and revives for the newest modes

#### meatgrinder

- A full art and layout pass, plus cue and particle fixes

#### settings

- Fold the About page into the settings

### Fixed

#### grove

- Keep the map steady while walking

#### bot

- Keep the grove look payload small and index the presence sweep

#### gameover

- Size the revive button to its label
- A free revive is not called a purchase

#### admin

- Fill the missing figures in the bot's stats report

#### raid

- Campaign text follows the current language
- A finished campaign is not a boss clear, translated campaign text

#### merge

- A touch tap only previews the revive area
- No repeat goal bonuses after a reload, overlay banners

#### whack

- Revive actually resumes the run

#### shootdown

- Wrecks no longer reshuffle the sky

#### runcomrade

- Debris no longer reshuffles the course

#### hackers

- Documents can be reread, back button names the folder

#### chipfab

- Show hearts beyond the starting lives

#### redsquare

- Draw the salute's narrower band

#### blend

- Disable pump buttons at their limits

#### pfand

- Cap the bottle pace so long runs stay winnable

#### maginot

- Bricks push the ball out, paddle only bounces from above

#### tug

- Restart resumes the loop, surges keep their spacing

#### blocks

- Keep the grid mounted, revive re-checks game over

#### dragonstack

- Misses break the streak, keyboard and sound fixes

#### firewall

- Honest heat preview, translated labels and reduced motion

#### app

- Shell, admin, telemetry and message cleanup

#### pipeline

- Restore the game page lost to the lobby redirect loop

#### minefield

- Restore the game page lost to the lobby redirect loop

## 2026-12-08

Red Square column traits, classified documents in the bank desktop, and a logoff that banks the run

### New

#### redsquare

- Column traits for the parade

#### hackers

- Classified documents to find on the bank desktop

### Fixed

#### ui

- Use logical text alignment in the last two headers

#### hackers

- Logging off from the terminal banks the run

## 2026-12-07

Massed armies and a calmer start page

### New

#### meatgrinder

- Send real armies that grind against each other in massed combat
- Charge an airstrike and a heat multiplier with the carnage
- Massed armies grinding in real combat

#### blocks

- Lean the tray toward pieces with room to go and pieces that finish a line
- The dragged piece tips into a flick and springs back
- A start beat: the board drops in and a Ready? sticker fades over it
- A refused placement shakes its notice and buzzes
- Shake the notice when a placement is refused
- A start beat for the board
- Let the dragged piece wobble on a cosmetic spring
- Weight the tray toward flexible and line-finishing pieces

#### changelog

- Show the history as a list of days
- One section per UTC day instead of SemVer releases

#### agifoundry

- The Regulator boss every fifth wave
- A wave banner and a glowing lab while training
- Runners and brutes join the waves
- Swing at saboteurs and celebrate every AGI level
- A new lab defence mode with GPUs, walls and AGI research

#### purr

- More clue kinds, drawn fresh every night
- Deeper riddles with more clue kinds, and today's changelog

#### gameover

- Show the contest board around you with avatars and an overtake dash

#### ui

- Align the last two left-aligned headers to the start, for right-to-left languages
- Compact result actions with share only for a new best
- Telegram's own haptic engine inside the Mini App, with vibration as the fallback
- Result stars that slam in one by one with a sparkle
- Reward coins that fly into the wallet chip on the result sheet
- New shared sounds for a crunch, a climbing combo, a coin and a level up
- Fly reward coins into the wallet on the result sheet
- Slam result stars in one by one with a sparkle
- Compact result actions, fitted news and user-triggered motion
- Fetch updates live and calm down the result sheet

#### news

- Headlines fitted to the game, the result and the countries in it

#### tutorial

- Key caps in tutorials and no key hints under games
- Key caps in tutorials, no key hints under games

#### update

- A non-closable update sheet that fetches and restarts by itself
- Take the new build over automatically
- A non-closable update bottom sheet

#### chipfab

- The day's twist now reaches Chip Fab too, shown next to the stage pill
- A live landing column and a preview of the next layer's width
- Landed layers bounce into place and kick up dust
- Apply the daily twist to chip fab runs
- Bring the wafer stacker to life with landing, column and next-layer cues
- A scanline texture on the wafer stage
- Give the merged modules a little depth
- Tint the field by stage and label it in the corner
- A cleaner HUD with stage pills, stat chips and a stage banner

#### dragonstack

- A new Shanghai crane stacker: swing the container, time the release, keep the edges
- Perfect drops regrow the stack after a streak, and three misses end the shift
- A shift-start beat when a new stack begins
- A shift-start beat
- A crane-timing container stacker at the Port of Shanghai
- A swinging crane stacker engine

#### tug

- A new frontline tug of war: pull on the drum beat, build a combo, hold the line
- The Frontline Tug mode and its wiring
- A beat-timed frontline tug-of-war engine

#### runcomrade

- Smashed obstacles tumble off the course instead of vanishing
- Smash obstacles into tumbling debris

#### balloon

- The wind comes in gusts now, and the basket swings under the envelope
- Swinging basket and gusty wind

#### shootdown

- Downed drones tumble to the ground as wrecks instead of vanishing
- Downed drones fall as tumbling wrecks

#### redsquare

- Columns now bring traits: a quick march, a drifting march, or a salute worth double

#### pfand

- A new Pfand return machine: catch the deposit bottles in the cart
- The Pfand Pickup mode and its wiring
- A bottle-return catching engine

#### fury

- A moment of slow motion when a dome breaks or several pieces collapse at once
- Slow motion for a big collapse

#### blend

- A new crude-blending terminal: trim two pumps to keep the mix in spec while the tank loads
- The Heavy Crude Blend mode and its wiring
- A crude-blending terminal engine

#### maginot

- A new Maginot breakout: hold the line, break the wall and beat the surrender timer
- The Maginot Breakout mode and its wiring
- A surrender-timer breakout engine

#### modifiers

- A daily twist for arcade runs: rush hour, night fog, one crane or golden cargo
- A daily twist for arcade runs

#### straitmatch

- A flag memory match in the Strait
- A seeded memory-match engine

#### sound

- Add shared crunch, combo, coin and level-up effects

#### haptics

- Use Telegram's haptic engine inside the Mini App

#### contest

- A ranked daily contest board around the player

#### raid

- A proper campaign briefing, mission HUD and reward dialog

### Fixed

#### hackers

- Logging off from the terminal now banks what the run earned instead of doing nothing
- Spicy classified documents to find and read on the bank's desktop
- Load saves from before the cable upgrade
- Read saves from before the cable

#### app

- A game that fails to load its code after a deploy now reloads once into the new build
- A boot splash on slow starts, instead of a blank page
- Show a boot splash when the app is slow to start
- Reload once when a deploy leaves a game's code stale

#### home

- Keep the start page from going blank

#### stores

- Make the pause button work again in seven games
- Restore the pause toggle in seven games

#### recon

- Keep the last sortie at 55 seconds or more
- Keep the 55 second clock floor

#### tycoon

- Name the endgame upgrades

#### modes

- List the chip fab tech guests again

#### motion

- Keep the animation a tap caused under reduced motion

#### blocks

- Remove the score overlays
- Remove the cascade multiplier overlay
- Drop the remaining score overlays

#### maginot

- Pin the canvas aspect so its resize cannot loop

#### pfand

- Unique bottle ids so the field can key them
- Clear the remaining type errors across the games

#### changelog

- Import the day anchor used by the list

#### seo

- Add the Great Firewall preview image

#### tycoon,modes

- Name the endgame upgrades and return the tech guests

## 2026-12-06

Sharper drags and a smarter revival

### New

#### merge

- A revival clears a chosen 3×3 section of the board, previewed on hover or focus
- Show a floating score pop animation when merges increase score
- Revive clears a chosen 3x3 section, no submarines
- Bump board on multi-merge combos
- Show new-best badge during run
- Style mine-drop and defuse notices
- Pulse board when mine is imminent
- Animate mega-tanker celebration ship
- Highlight combo and clear notices
- Pulse mine countdown warning
- Make mine-clear burst more explosive
- Pulse submarine button when ready
- Add score pop animation on merges

#### blocks

- Celebrate perfect clears with a sparkly banner and +250 bonus
- Steadier drag and no floating placement score
- Show score pop on placements
- Animate fresh tray pieces
- Animate no-room tray badge
- Animate cascade meter when streak is active
- Add landing settle bounce on placement
- Animate selected tray piece
- Celebrate perfect clears with bonus
- Add combo burst on big clears
- Shake board on line clears

#### profile

- Add a play statistics summary card with total time, sessions, and top modes
- Show play statistics summary

#### stats

- Track per-mode play sessions and total play time locally
- Show personal play statistics on the telemetry page
- Add play-time statistics and admin telemetry

#### admin

- Add admin telemetry for per-mode play time, sessions, and active players
- Add daily play-time chart and per-mode totals across users

#### firewall

- Show a bouncy streak badge for consecutive successful deliveries/proxy runs
- Color suspicion bar by danger
- Pulse proxy action under high suspicion
- Warn on high-heat crates
- Pop proxies counter on gain
- Color-code last action feedback
- Pop delivered counter on delivery
- Add blue flash for proxy delivery
- Highlight quota when delivery goal met
- Make high catch streaks glow hot
- Pulse wait action when suspicion is high
- Flash green on successful delivery
- Add springy physics to score pop
- Intensify danger glow at critical suspicion
- Add catch-streak pop feedback

#### whack

- Add a celebratory combo burst animation and sparkles icon for high streak multipliers
- Show floating penalty on hurt
- Intensify high-streak combo badge
- Punch up hurt shake physics
- Add celebratory combo burst badge
- Animate start button with playful pulse

#### home

- Nudge continue button icon
- Show total play time shortcut
- Animate random game button

#### ui

- Pulse revive button on game over
- Allow sharing any completed run

#### revive

- Add revive celebration banners to whack and merge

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
- Drop the diagnostics link already in settings
- Remove redundant random game button

#### profile

- Resolve played mode names safely and label the telemetry table's last-played column

#### blocks

- Keep revive/combo/perfect-clear feedback as overlays so the board never shifts layout
- Keep feedback overlays out of layout

#### ci

- Use Rust 1.88 for the bot Docker build
- Use rust 1.88 for bot Docker build
- Stale story mode and telemetry/profile headers

#### ui

- Replace emoji glyphs with fluent-emoji icons

## 2026-12-05

Home fix and revive feedback · Game-over random pick · GFW firewall mode, revivals, and random game

### New

#### ui

- Add a random game button on the game-over screen
- Add random game button on game over

#### firewall

- Add selectable Great Firewall mode (Nvidia/China contraband mix) with a pure Silicon Run variant
- Add GFW mode for Nvidia/China smuggling run

#### blocks

- Add revive option to continue after a blocked board
- Add placement pop, cascade badge, and danger glow

#### chess

- Add revive option to step back to the last playable position

#### merge

- Add revive option to clear space and keep a run going

#### whack

- Add revive option to continue after game over

#### home

- Add a random game button for quick pick-up play
- Show playable game count on random button
- Add daily featured mission card
- Add whack revive and random game picker
- Add revivals for blocks, chess, and merge

#### bot

- Rewrite Telegram bot in Rust
- Add Rust bot service with core domain logic

#### maple

- Pop in delivered and tow HUD counts

### Improved

#### blocks

- Add chime and haptic feedback when reviving a run

#### bot

- Rewrite the Telegram bot service in Rust (tokio/axum/sqlx) with the same Mini App API contract

### Fixed

#### home

- Restore home screen rendering after a broken featured card experiment
- Restore home screen and add revive feedback

#### ui

- Remove redundant random-game button from game over

#### ci

- Lowercase bot image tag

## 2026-12-04

Firewall and Meatgrinder HUD pop feedback · HUD pop feedback for dome raid and best scores · Suez and Balloon HUD pop feedback · Meatgrinder squads and HUD juice · Botutil Rust service, haptics, and UI juice

### New

#### bot

- Extract invite and catalogue pure utilities into a Rust REST service (`services/botutil-rs`) with Python fallback client
- Extract invite and catalogue utilities to rust REST service

#### chipfab

- Pop in top module HUD on tier change
- Add haptic feedback on shortage hit

#### meatgrinder

- Pop in wave and base HP HUD values
- Add send burst particles at gate
- Render squads of soldiers instead of number bubbles
- Add pop animation to wave banner

#### firewall

- Pop in delivered and proxy counters
- Pulse swept tunnels for urgency
- Animate crate card entrance

#### raid

- Pop in wave and boss HUD updates

#### ui

- Pop in best-score updates across games
- Balance heading text wrapping
- Add subtle button glow and hazard dot sway
- Add subtle pop-in glow and sticker press feedback

#### dome

- Highlight combo multiplier and pop blackout alert

#### balloon

- Pop in photo count on change

#### suez

- Pop in queue and excavator status changes

#### runcomrade

- Pop in boost and shield HUD badges

#### slice

- Pop and highlight live streak multiplier

#### whack

- Show live combo multiplier in HUD

#### veto

- Add haptic feedback on wrong or timeout

#### vault

- Add haptic feedback on heart loss

#### redsquare

- Add haptic feedback on miss

#### rareearth

- Add haptic feedback on hurt

#### petrobras

- Add haptic feedback on wrong decision

#### leakpatrol

- Add haptic feedback on flood

#### bordershift

- Add haptic feedback on wrong decision

#### centrifuge

- Add haptic feedback on hurt

#### energiewende

- Add haptic feedback on grid damage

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

- A 3-lane defense game: Soviet soldiers march down toward your base, and you send your ready soldiers up through gates that add, multiply, subtract, or divide them to hold the line
- Add haptic feedback for combat events
- Add floating wave-clear score pop
- Grant bonus soldiers on wave clear
- Add kill and wave sound cues
- Add base-hit red flash overlay
- Add kill particles shake and wave banner
- Add Meat Grinder gate-run game

#### balloon

- Photos are now scored on altitude, framing and weather, shown after each snap, so lining up a good shot pays more than a drive-by
- A forecast strip before launch shows the first two wind patterns to help plan the climb
- Add haptic feedback on hit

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

#### venezuela

- Add haptic feedback on hurt

#### suez

- Add haptic feedback on overflow

#### runcomrade

- Add haptic feedback on hurt
- Add screen shake on hurt

#### raid

- Add screen shake on hurt
- Fold story mode into linear campaign outpost

#### firewall

- Add haptic feedback for crate outcomes
- Scale possession chance with suspicion
- Add floating score pop on delivery
- Winnie crate attracts extra censor sweep
- Make tiktok and temu crates affect gameplay
- Add delivery shake and pop feedback
- Add tiktok temu and winnie crates
- Add Alice Huang spy and ghost leather jacket possession
- Add Great Firewall GPU smuggling mode

#### whack

- Add haptic feedback on hits and mistakes
- Add screen shake on hurt

#### flamingo

- Add crash screen shake

#### games

- Add hurt shake to balloon gpsliar suez venezuela
- Add background images to meatgrinder and firewall

#### slice

- Add screen shake on hurt

#### raidcampaign

- Add linear story raid campaign mode

#### purrpentagram

- Add lookalikes, relational clues and story epilogues

#### story

- Add daily story campaign mode

#### hackers

- Add casebook story, epilogues and cast mail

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
- Stabilize purr pentagram clues and flamingo top clamp

#### flamingo

- Prevent head clipping into obstacles and top cutoff

#### raid

- Move campaign into outpost map with missions and dialogs

#### story

- Restore Story Mode name to avoid Raid Zone confusion

#### meatgrinder

- Redesign as 3-lane soviet defense with gates

#### story,purrpentagram

- Restore missing i18n keys and rename story back to Raidzone

#### hackers

- Add casebook mail thread and lore wiring

## 2026-12-01

Chess: a bare Putin king can no longer escape with a draw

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
- Surface starter pack, pro gifts and the weekly deal
- Unify wallet strip and add result-sheet hints
- Show the Pro gift duration and give Pro players a gold sheen
- Redeem the Pro gift code through the account and show the result

#### flamingo

- The Crimea bridge is now a big target: fly into it to bring a span down for 150 points

#### telegram

- Search games from any chat in Telegram's inline mode: type `@game_ww3_bot games Flamingo` and open a

#### tutorials

- Every game's how-to-play screen is now an interactive walkthrough instead of a wall of text: one
- The wizard has a progress bar, Back, Skip and Next, works with the arrow keys and Escape, and the

#### avatar

- Make the worn look react on result sheets
- Gift cosmetics to friends with an animated delivery
- Draw the flamingo suit and gate most options behind play
- Unlock looks by best score and sell three new ones for Stars
- Add halo, cowboy hat, star eyes, beard and clown nose looks

#### bot

- Add starter pack, pro gifts and a fixed weekly cosmetic deal
- Record and claim cosmetic gifts, with start-link support
- Add five revival tokens to the PRO6M gift and report its end date
- Add PRO6M gift code granting six months of Pro

#### home

- Add one-tap Continue for the last played game

#### preview

- Capture card screenshots for the four AI modes

#### modelhearing

- Add a filibuster action
- Add the Amodei versus Huang Chinese-model hearing game

#### feedtuner

- Add fact-checks that trade reach for calm
- Add Meta feed ranking game

#### gpugrid

- Add emergency coolant charges
- Add Novideo GPU scheduling game

#### alignment

- Add model mood, recalibration and streak bonus
- Give Amodei a voice on the result sheet and add the preview
- Add AI reward-tuning game for Altman and Amodei

#### giftcode

- Add four free cosmetics including the flamingo suit

#### purrpentagram

- Give the cats a tiny AI-lab brand mark on their rear

#### falklands

- Add reconnaissance sorties that soften hazard damage

#### leakpatrol

- Spread flood water into adjacent rooms

#### hackers

- Add proxy hops that buy back trace

#### dome

- Add swift and heavy interceptor types

#### assets

- WebP mascot, stickers and emoji packs

#### whack

- Add follow-up chains with a bonus for the second card

#### suez

- Add a tide cycle that changes pull strength and queue growth

#### bordershift

- Add queue control that buys patience on correct calls

#### recon

- Reward corroborated strikes and penalise reckless shots

#### killswitch

- Add swarm relay chains that drop a whole group with one cut

#### theme

- Add Amodei as an Anthropic guest with portrait and flag

#### fleethunt

- Give Pro extra daily ammo and a scan

#### warroom

- Give Pro a second council directive each day

#### tycoon

- Give Pro a 24-hour full-speed offline shift
- Add time-limited delivery contracts with a permanent output bonus

#### slice

- Add formation volleys in later waves

#### merge

- Add three scored run objectives

#### balloon

- Score photo composition and show a wind forecast
- Replace text tutorial with interactive spotlight wizard

#### vault

- Add heist timer and a banker glance toward the bonus pair

#### maze

- Add breadcrumb trail and blocked-move feedback

#### convoy

- Add ship classes with distinct hull, speed and fuel traits

#### tutorial

- Convert venezuela, veto, warroom, whack, wordle to interactive spotlight tutorials
- Convert slider, sondage, suez, tycoon, vault to interactive spotlight tutorials
- Convert redsquare, runcomrade, sabotage, shuffle, slice to interactive spotlight tutorials
- Convert petrobras, purrpentagram, raid, rareearth, recon to interactive spotlight tutorials
- Convert leakpatrol, maple, maze, merge, parking to interactive spotlight tutorials
- Convert energiewende, falklands, fleethunt, fury, gpsliar to interactive spotlight tutorials
- Convert chipfab, curling, dome, dronewall, droneworks to interactive spotlight tutorials
- Convert beachhead, beltroad, bordershift, centrifuge, chess to interactive spotlight tutorials

#### legal

- Render website legal documents in English only
- Use English-only legal texts in the bot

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

#### home

- Keep one Continue button and show the game's icon

#### bot

- Stack the Pro gift on top of an active subscription

#### shop

- Distinguish bot failures from unknown gift codes

#### tutorial

- Make spotlight taps work before the game starts and restore resume handlers

## 2026-11-27

A shared spotlight tutorial wizard, and the legal pages linked from Telegram

### New

#### tutorial

- Add shared interactive spotlight tutorial wizard

#### telegram

- Link the legal pages on the game website

## 2026-11-25

Animated commanders in Beachhead, game search from Telegram inline mode, and Stars purchases without the operator-data gate

### New

#### beachhead

- Render the commanders as animated Blender sprites

#### telegram

- Search games from Telegram inline mode

### Fixed

#### telegram

- Open Telegram Stars purchases without the operator-data gate

## 2026-11-24

House adverts, Stars purchases for looks and revives, and a Telegram and Beachhead polish pass

### New

- Litfass house adverts, MN5 gift code, one-time purchase consent and an admin statistics page

#### fury

- Add strait, dawn and autumn backdrops and weather for every theme

#### flamingo

- Redraw the Kerch bridge as an arched viaduct and vary time of day and weather
- Make the Crimea bridge a big target to strike

#### shop

- Sell a pack of five revival tokens for Telegram Stars
- Sell agent looks for Telegram Stars

#### home

- Move the leader picker above the game list and drop the filter chip

#### legal

- Add the Telegram contact to the imprint

#### bot

- Sell agent looks for Stars, link the legal pages and add a Telegram contact

### Fixed

#### bot

- Show every player of the chat on the group game leaderboard
- Name the legal links in English for every reader
- Name the legal links in the reader's language
- Cover agent looks in the consent, AGB, Widerruf and Datenschutz

#### ui

- Show only the icon on game header buttons on narrow screens

#### balloon

- Stack the wind layers into a taller sky on portrait screens

#### dome

- Grow the sky on portrait screens so the playfield fills the height

#### telegram

- Fit group games to Telegram's game browser and keep them readable

#### runcomrade

- Every obstacle hit costs a heart, and runs get harder

## 2026-11-23

The changelog groups entries by change type and game scope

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
- Add the rare Crimea bridge, worth a lot of points

#### parking

- One hint per level, now finished
- Finish the one-hint-per-level feature

#### telegram

- A mock login with a fake bot database for local development
- Add a mock login with a fake bot database

#### ui

- A refreshed game frame without sideways scrollbars

#### assets

- The canonical brand bomb for the PWA, regenerated game cards and missing link previews

#### telemetry

- A local-only event log with an in-app dashboard

### Fixed

#### flamingo

- Crashes into the Crimea bridge are labelled
- Label a crash into the Crimea bridge

#### dark

- Better contrast and readability in the night theme

#### deploy

- Gate builds on bun fmt alone, eslint no longer runs on CI

#### home

- Keep game cards on a dark stage and bring the start screen to life

## 2026-11-16

The start screen becomes a mission board, with a shared physics world and juice for every mode

### New

#### slider

- Add a rival campaign the press conference can push back

#### maze

- Add a shared daily building with its own best

#### convoy

- Add a fuel meter that barrels refill

#### assets

- Use the canonical brand logo for PWA and fill missing OG images

#### cards

- Regenerate every card without the game shell

#### physics

- Shared fixed-step planck world for game modes

#### juice

- Shared particle physics and joyful feedback for every mode

#### home

- Rethink the start screen as a mission board

#### ui

- Refresh the shared game frame and kill sideways scrollbars

#### telemetry

- Local-only event log with an in-app dashboard

### Fixed

#### slider

- Rename the local state that broke every $state rune

#### dark

- Improve contrast and readability of the night theme

#### hackers

- Rename the effect() helper that shadowed the Svelte rune

#### home

- Drop the tagline and the mode search

## 2026-11-11

Crossovers between the games, group play with chat leaderboards and a full Beachhead base builder.

### New

#### beachhead

- A sea-map base builder: place, move and upgrade buildings and defences, train troops and heroes, socket crystals and raid other players' islands
- Hero screens for the Azov commander and Prigozhin, with troop and support skills upgraded in the lab
- Round timers, rising prices, bigger storage, expeditions with reward chests and a defence test for your own base
- Every timer on round steps (1, 5, 15, 30 min, then 1, 1.5, 2 h and on), round prices that double the buildings and triple the troops, and bigger storage and starting stock to match

#### hackers

- A green terminal with a boot sequence and typed output, contracts against systems from the other modes and a bank of DogeLite
- Hardware and software shops, favourites, a mail archive and terminal easter eggs
- Other players' dossiers, a firewall log with a hack-back button and thefts taken from their banks
- Hack other players from the terminal: their dossier with avatar and name, one contract at the strength of their firewall, a firewall log of who got into your rig with a hack-back button, and thefts taken from the bank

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

#### bot

- The server side of player-versus-player, raids on Beachhead bases and hacks on hermits' rigs, with cooldowns, shields, revenge and logs

### Fixed

#### rivals

- Skip a rival entry the client cannot read instead of dropping the whole list
- Skip a rival entry the client cannot read instead of dropping the whole list, and publish the rig only after thefts are taken from the bank

#### bot

- An invite link makes two players friends, and the bot answers the friends and presence calls the app already makes
- An invite link makes the two players friends, and the bot answers the friends list and presence calls the app was already making

#### beachhead

- The selected building keeps its plain upgrade button; the grey lock stays on the upgrade page and the troop upgrades

## 2026-11-10

Beachhead's base builder gets a full interface pass: drag-and-drop building, upgrades, mines and a sea-map panel

### New

#### beachhead

- Proper hero screens for the Azov commander and Prigozhin, drawn as in battle with their attack and skill as bars, and the troop screens on the same layout; the Azov commander gets his own battle figure with a raised pennant
- One upgrade button everywhere, green with an arrow when it can be paid and grey with a lock instead when the resources are short
- A new building from the store waits on the island to be dragged to its spot and built with a button, and the store shows each kind of building once with how many of it stand
- The cottages stand on the grid like every other building, so they can be picked up and moved
- A sea map in the manner of a base builder, with the activity log as a panel of tinted rows down the left edge, island names and level badges that float over every island, the resources top right, the troops ready to land bottom left and a big home button bottom right
- A player's own buildings look in a raid and in the defence test just as they do in the home base, at their level
- Drag a picked building or mine to move it instead of a separate arrange mode with arrows, drop the level badge and the prices under the tag, plain one-colour buttons again, and springy tags, hopping resource numbers and a burst of stars on upgrade
- An upgrade window with the building on a lit tile, every number as a bar with the next level's gain in green, and the build time beside a big green button with the price
- A base builder menu, with the headquarters level on a round badge, resources as a row of bars, sky blue dock buttons, and a picked building's name and level floating above it with round info and upgrade buttons under it
- Mines up to the headquarters level plus one, and each gun its own allowance that grows with the headquarters
- A 22 × 22 home island with room for every building and 40 defences, moving bases from the small island towards the middle

### Fixed

#### icon

- Serve the Telegram globe bomb under new icon names, so home screens that kept an older icon fetch the bomb again

## 2026-11-06

The Telegram bot is rewritten in Python, seventeen group games, and progress mirrored to Telegram

### New

#### telegram

- When a group run beats another player's best, show the player's own agent rushing past them to the new place on the result sheet's leaderboard
- Offer sixteen more arcade modes as group games with chat leaderboards (convoy, merge, shootdown, flamingo, slice, whack, runcomrade, dome, leakpatrol, killswitch, veto, shuffle, centrifuge, rareearth, balloon, grain)

#### bot

- Rewrite the Telegram bot with python-telegram-bot and PostgreSQL, keeping its commands, payments, invites, streak reminders, legal pages and the game's endpoints, and offer all seventeen group games

#### crossover

- Gifts between the games (Prigozhin's hammer for the raids, crystals for the beachhead, Fake News and DogeLite from hacking) and the Matrix coat for finding the whole hacker network

#### hackers

- Bank owners from the cast, programs, mail and camera tabs on the desktop, a network of systems from the other modes, a mail archive and terminal easter eggs
- A bonus round on the bank's desktop after every contract, with the cast's silly folders, sticky-note clues, free apps, coin piles and a DogeLite vault lock

#### cloud

- Mirror progress to the Telegram account, hint browser players to continue in Telegram and carry their progress over with a transfer link

## 2026-11-05

Raids on rival bases from the chart in Telegram, and a hackers keypad that stays put

### New

#### beachhead

- Raid other players' bases from the chart in Telegram, lose stock to their raids, revenge flags and raid lines in the sea log
- A plain sea log on the chart, one line per event, tap to fly to the island it happened on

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
- The remaining effects for the last passes and the five modes in flight

#### pwa

- A new-version nudge that appears as a bottom sheet
- Show the new-version nudge as a bottom sheet

#### i18n

- Missing strings for the new modes in all six languages

#### dome

- Debris, smoke, recoil, shake and wave banners in Iron Dome

#### maple

- The truck lever, coffee and toque gadgets, rewinds, golden barrels and new moose routines, with field effects and a win panel

#### gpsliar

- Coast guard patrols, storms, spoofing pressure, particle wakes and a richer sea

#### fleethunt

- Salvos, depth charges, sonar, decoys and patrol boats, with shell arcs, splashes and sinking ships

#### curling

- Two stones per end with sweep, curl, gamble and hazards, scored rings, end summaries and a rebuilt sheet

#### slice

- Armoured and cluster threats, sea mines, focus and repair pickups, and a sharper radar

#### warroom

- Crisis desk, council directives, spring meters, wire ticker, map pulses, particles and shake, and a ranked result screen
- Home front stability, crises that chain, daily directives and Pact escalation tiers

#### killswitch

- Wave banners, energy meter, snapping link beams, parallax sky, fire and screen flashes, perfect and combo popups, haptics and sounds, translated into all six locales

#### falklands

- Hull, hazards, pickups, streaks and stars on an animated sea with springs, wakes, particles, shake, parallax and weather, plus haptics and sounds

#### purrpentagram

- Flickering candles you relight, smoke and ember particles, squash and stretch pounces, screen shake, omen warning, pact choice, treats, combo badge, star result, haptics and sounds
- Candle management, omens, escalation, combos, treats, pacts, cat body physics and star ratings in the ritual logic

#### slider

- Rework Sondage Slider into an approval-rating survival game with rallies, scandals, fake polls, a press conference, streaks, a spring-driven poll line, effects, a tutorial and stars

#### grain

- Canvas renderer with parallax sea, wakes, explosions and grain, ship picker, wave banners, haptics, sounds and six locales

#### shuffle

- Canvas board with eased swap arcs, wakes, bobbing ships, cover lift, sanction stamps, confetti, number pops and shake and red flash
- Escalating rounds with swaps, crossings, rotations, repainted flags and AIS blackouts, lives, combo scoring, satellite ping and stars

### Fixed

#### icon

- Install the bomb icon from the real PNG sizes

#### i18n

- Add the missing Grain Corridor and Chip Fab strings
- Add the missing mode card strings for Grain Corridor and Iceberg Curling

## 2026-11-03

A full terminal look for hackers, the grain corridor, and a wide Beachhead and sound pass

### New

#### hackers

- Fullscreen green terminal with boot sequence, typed output, glitch and flashes
- Terminal sounds, haptics and flash and warning signals in the game store

#### shell

- An optional terminal back button, and terminal looks for the pause card and the result sheet

#### grain

- Ships, hold and ports, waves with drifting mines, patrol boats and mine fields, minesweepers and stars

#### killswitch

- Eight waves with fast, swarm, hardened drones and news helicopters, link energy, precision cuts, stars and an unlimited-plan post

#### sound

- Link-snap, wave-horn and energy-empty effects

#### beachhead

- A hammer sound for the builders, knocking in time with the swing
- Crystals show on buildings and defences and can be socketed from the popup, the lab appears in the builder bar, and builders work beside defences being upgraded
- A boat under construction carries nobody, buildings gain health with their level, and upgrading all of a kind moves from the popup to the store
- Support skills are researched in the lab like troops with a detail page and stat gains, and the heroes leave the training ground
- Warehouses, bunker, extra cottages and later boats are built from the store, the headquarters stores a little, defence upgrades run on builders with times, and the upgrade popup is narrow
- The upgrade page shows only the target level, unlocks as pictures, unchanged stats, and the build time inside the upgrade button
- Mines cost three times as much and every defence of a kind can be upgraded in one tap
- Group the store into resources, guns, obstacles with the mines, and buildings, and open a building's upgrade page from it
- Compact sea log with tappable chips, avatars and colours for lost, raided and defended bases
- Short vibrations on clicks, errors, rewards and explosions through the shared haptic setting
- Show the resource bar and the help button only on the home island, not on the map
- The expedition chest stays closed and throws out one reward per tap with an animation
- Tapping a defence opens its upgrade page, and the upgrade window shows only the next level in a smaller picture
- Placed defences have levels up to six that raise health and damage, limited by the headquarters level
- Stack tanks, personnel carriers and howitzers in shaded layers so vehicles have height and visible sides instead of lying flat
- Troop levels are researched over time, and the lab shows details only when a troop is tapped
- Make recruiting and retraining troops five times as expensive
- No highscore, share or next attack; loot top left, timer and speed in the centre, and a give up button
- Take the dotted lines between the islands off the sea chart
- Show Prigozhin next to the Azov commander, with the troop's attack and ability animated
- A log on the left of the sea chart with the next island to fall and the traffic at sea
- A calmer selection chip and a detail sheet that opens on tap
- A store with category tabs, and only mines and hedgehogs can be removed
- Expeditions that return a chest of random rewards, started from the sea chart
- Upgradable cottages, sawmill, quarry and iron mine
- Watch an ad to cut a tenth of a build's time
- Czech hedgehogs on every beach slow the tanks as they land
- An EMP support skill that switches off defences, trained at the training ground
- Move the achievements to a trophy button in the top left
- Double and fourfold attack speed, fourfold for Pro only
- Missiles and shells set off mines, each mine goes off its own way, and the Neptune strike is tighter
- A crystal sheet to slot, merge and see every crystal
- Crystals that overcharge buildings and lift the whole base
- See what troops, guns and buildings look like before upgrading them
- A victory screen in the manner of a base raid, with the time of the attack
- Show how long an upgrade takes next to its price
- Move the mountain and its quarry to the back of the island
- Pinch to zoom and drag to pan the sea chart, your island and the battle
- Defensive guns for your own base, unlocked by the headquarters level
- A bunker that keeps 20% to 80% of the stockpile out of raiders' reach
- Cottages that pay gold taxes and a quarry ditch that digs stone
- Tap a resource in the HUD for its production and storage
- Collect hero shards from every conquest to promote the commander
- Limit every attack to three minutes
- Declutter the islands on the sea chart
- Enforce landscape on every screen
- Fifteen more islands in icy, jungle and desert biomes with fitting defences
- Slope the home island into the water on the attacking side
- A defence test mode that attacks your own base
- Tapping a builder hints that Pro unlocks a second building slot
- A detail screen for the Azov commander
- Open the training ground to see and upgrade troop and skill levels
- Train the support skills at the training ground
- Give the home island a forest for wood and a mountain with an iron mine
- Put your own base in the middle of the sea chart
- Buildings and boats grow with their level and boats show their waiting troops
- Limit every stockpile to what its warehouses hold
- A little builder hammers at every building under construction
- Make buildings cost twice as much and take five times as long
- Full-screen landscape base builder interface with icon HUDs
- Retrain fallen troops with gold and drop the star ratings
- Proper resource icons for logs, rock, iron ingots and gold coins
- Orc lands in the north and a cloud-covered sea chart
- Land on the bottom-left beach of the isometric battle view
- Orc visuals and cloud borders
- Azov commander, dojo and card drops
- Multiple upgradable warehouses per resource
- Takebacks, fortifications and radar chart
- (beachhead): Isometric base building

### Fixed

#### beachhead

- Build tanks, personnel carriers and howitzers from shaded solids instead of stacked layers, and keep the zoomed canvases within a pixel budget so zooming during an attack no longer lags
- Redraw canvases sharp only after a zoom gesture pauses, so zooming no longer stutters
- The defence test attacks your base from the correct side
- Keep the picture sharp while zooming
- Put the victory sunburst in the stylesheet so the panel compiles
- Drop the paved slabs under buildings and draw the selection ring under them

## 2026-11-02

Beachhead becomes playable with a campaign, and hackers grows a terminal shop and a botnet

### New

#### beachhead

- Resource economy and specialised landing troops
- Skill bar, casting UI and livelier battle effects
- Support skills, projectile physics and fullscreen helpers
- Playable mode with map, base and assault screens
- Shore base, island map and campaign UI
- Shore base campaign and island income
- Island assault engine and expanded defences

#### common

- Back button returns to the game's level select
- Move non-game dirs (common, profile) out of game/; settings folder ready

#### tycoon

- Way more expensive click_eternal (50Q) + global_eternal (2.5Q)
- Ultra-expensive click + global upgrades (ultimate/immortal)
- Achievements either give game bonus or unlock clothing (monocle/cylinder)
- Multiplier tap-breakdown + 10 new progression upgrades

#### sabotage

- Restore airport levels from original feature commit
- Restore airport levels (before broken map fix)
- Add 9 new levels + airport drone/plane theme

#### profile

- Group profile/hardware/botnet into feature dirs (hackers, profile, common)

#### hackers

- Terminal full-screen + logoff + time tracking
- Resolve recon conflict, keep hackers only
- Terminal shop + botnet commands + full-screen dark vibe
- Botnet rules file with nodes, data, download speed by cable
- Profile holds botnet + data - addBotnetNode guard, default with botnet, isProfile validates nodes
- Add the hardware-boosted miner and siphon values
- Boot terminal as the start screen - shell with help, neofetch, targets, hardware, hack <ip> and clear - targets program lists addresses, stars favourites to keep them on top and starts a run - hardware program buys CPU, RAM and GPU levels from the bank - game-over sheet gets a way back to the terminal, strings in all six languages
- Persistent profile with bank, hardware and favourites - finished runs bank their DogeLite, hardware is bought from it before a run - hardware feeds mining, trace creep and siphon share in the store - favourites and hardware survive reloads via local storage, profile guards bad data - tests for banking, hardware costs and favourite toggling
- Own hardware and target selection in the rules - CPU mines more, RAM slows every trace creep, GPU takes a bigger siphon share - createGame accepts the profile's hardware and target index, contract wins advance it, trace-outs keep it - tests for costs, multipliers, storage guard and the target list

#### recon

- Buildings near soldiers highlighted targets
- City building blocks, substations, farm/forest variety
- Warehouses, bunkers, river + bigger varied terrain
- Enemies chase civilian cars, soldiers move to buildings
- Artillery barrage + ground orders (attack/defend)
- Contacts move during active sortie
- Render new structures and new contact sprites
- Add radar/mortar/drone/supply contacts + barns/pylons/bridges
- Mute structure colors so buildings blend with terrain
- Tighter sortie time and harder decoy/cover/cold rates
- View labels and platform tutorial text
- Platform view selector on the play page and tutorial text

#### components

- AchievementUnlock animation + reusable ClothingUnlock card

#### combat

- Artillery barrage + ground orders (attack/defend)
- Contacts move during active sortie

#### grain

- Store, canvas component and page shell

#### stores

- Fix test expectations using producerDef baseCps and OFFLINE_EFFICIENCY

#### state

- Derive test expectations from producerDef instead of hardcoded constants

#### economy

- Rewrite test expectations from producerDef baseCps instead of magic numbers

#### config

- Rebalance producers (C=12, E=1.07, growth=1.12) and COST_GROWTH=1.12

### Fixed

#### maze

- Start a level from the size choice on the game page

#### tycoon

- Guard undefined reward in achievementReward
- Guard missing reward.kind in ACHIEVEMENTS_BY_REWARD
- Guard undefined owned in breakdown mult
- Parse error at hud breakdown mult (line 232)
- Revert broken external edit (kind undefined runtime)
- Parse error at hud breakdown mult; fix(sabotage): external edit kept

#### sabotage

- Restore clean levels/render/text from pre-airport base
- Remove broken airport levels (bad row lengths)
- Revert broken airport levels (bad map rows + render)

#### tycoon/sabotage

- Parse error + airport levels verified; both pages rebuilt clean

#### recon

- Leftover conflict marker <

#### hackers

- Remove leftover conflict markers from recon file
- Shop shows the hardware-boosted miner and siphon values - drop the unused last-deposit field
- Compute shop prices from reactive upgrade levels

## 2026-11-01

Recon gets zoomable views, hackers a software shop, and every mode a forfeit

### New

#### recon

- Map drag and tap input through the active view's zoom
- Render the scope at each view's zoom with its own HUD
- Expose platform view in the game store (view, chooseView)
- View-aware camera clamp, inView and setView

#### hackers

- Siphoned total on the game-over card - new stat key in all six languages
- Software shop in the terminal - HackersShop lists all five tools with level, effect and price - shop toggle in the trace bar, miner and wallet chips while installed - shop strings for all six languages
- Software upgrades (cost, buy, siphon, miner income, log events)

#### grain

- Pure corridor rules for the Black Sea run

#### i18n

- Hackers software upgrade / siphon messages (en/de/fa/ru/uk/ar)

#### game-over

- Batch E (maple/venezuela/fury/purrpentagram/chess/blocks/merge) forfeit + pages
- Forfeit onQuit wiring for remaining mode pages + maple store
- Forfeit support for remaining modes (rareearth, runcomrade, shootdown, slice, suez, vault, veto, whack)

#### curling

- Store forfeit + sealPositions + page fix
- Full canvas playfield (stone physics, sweep, seals, penguin, 8-end scoring)

### Fixed

#### curling

- Render import, canvas seed, store forfeit, page constructor

## 2026-10-31

A wave of rebuilt classics and a first set of brand-new modes.

### New

#### recon

- Procedural terrain and solvable sorties that scale with the sortie number
- A sortie engine with lock-on, strikes, collateral damage, AA fire and scoring
- Add view field to Run interface
- Add View type (fpv, satellite, uav) + VIEW_SCALE

#### hackers

- Hermit Hackers rebuilt around breaking into a system, with a retro terminal and a crypto wallet
- Software toolkit rules layer - software.ts: 5 fictional tools (breach, keylog, relays, miner, siphon) - state.ts: upgrades, wallet, miner income, siphon drain, buyUpgrade - miner gives passive DogeLite income; siphon drains wallet after access

#### killswitch

- Starlink Kill Switch rebuilt as a canvas reaction game

#### games

- Shadow Fleet Shuffle, plus fresh cards for every new mode on the play page

#### tycoon

- Producer tiers, new events, a turbo perk and a fullscreen offline earnings overview
- 3 expensive speed upgrades (+2% cycle each)
- +5% overall output when a producer reaches 1000

#### game-over

- Centrifuge/dome/chipfab/dronewall/droneworks/energiewende/redsquare forfeit
- Shared GameShell onQuit + balloon forfeit (back = lost)

#### chipfab

- Chipfab game updates

#### dome

- Dome game updates

### Fixed

#### i18n

- Missing Oil Tycoon translations in all six languages

## 2026-10-30

Recon, hackers, shuffle and killswitch start their runs, and tycoon gets a deep upgrade pass

### New

#### recon

- Start the recon mode
- Canvas renderer and English text module
- Sortie run rules for lock-on, strikes, collateral, AA damage and scoring
- Generate solvable sorties that scale with the sortie number
- Procedural terrain for the scope map
- Replace the mockup state with a sensor and contact model
- SAR camera, synthetic aperture radar, structures (fuel/factory/power/work/hangar), moving people, thermal
- Thermal vision, burn/napalm, radar/air def awareness, no open button
- Bunkers with foliage/buildings + open to reveal hidden targets
- Direct units attack/defend/destroy commands (FPV drone mode)
- Fpv drone camera + shell/artillery strikes (dropShell mechanics)
- Satellite/globalhawk/reaper imagery analysis mode (military target ID, camera switch, danger meter)

#### hackers

- Rebuild Hermit Hackers around breaking into a system
- Full crypto/wallet/installation/breaker mode (kim/nk, retro terminal, brute force, lights out, siphon/worm)

#### killswitch

- Rebuild Starlink Kill Switch as a canvas reaction game

#### shuffle

- Implement shadow fleet shuffle

#### tycoon

- Add 3 mega global upgrades + 1 god click upgrade, very high price
- Add turbo perk (+100% speed per level, 3 levels) for faster production
- Last tier at 1000 gives +2% overall production
- Tier upgrades now every 100 levels (100/200/300...)
- 3 new events (strike, leak, bonus) + bonus=double crit rate 20s
- Only double production tiers; -2% speed per upgrade; extra click multipliers (3x,4x,5x)
- Tier upgrade shows Double production/speed + glowing wave over producer card when ready
- Fullscreen animated welcome-back overview (offline production)
- Green buy button when producer upgrade available (upgradeReady)
- Add all new mode cards to registry + styles (shuffle/slider/grain/curling/sabotage/killswitch shown on root page)

#### gpsliar

- Tankers + submarine attack fields (subTimer/subAttack/subDiverted)

#### todos

- Shuffle slider grain fully engaged mechanics + animations
- Shuffle/slider/grain scaffolds with mechanics, physics and animations
- Curling, hackers, sabotage scaffold (engaging physics/animations)

#### spacex

- Killswitch page + field scaffold
- Killswitch mode scaffold (rocket/starlink, drone links)

#### chipfab

- Remove meta/spacex from leaders, keep nvidia/openai
- Event cards, nv/openai orders, gold layers, micro events, more engaging

### Fixed

#### tycoon

- Nationalize tab crash, producer scaling from platform16 on, crisis resolution crash
- Guard undefined perks[id] in sync to prevent nationalize 500
- Guard undefined perks[id] (turbo key missing from old saves) prevents nationalize 500
- PerkEffect guards undefined level (turbo/nationalize 500)
- Btn-disabled DaisyUI class when unaffordable, no shadow/click
- Grey out with 40% opacity on correct color (white/yellow) instead of grey bg
- White button for level up, yellow for tier upgrade, greyed when unaffordable
- Button colors — green tier upgrade / yellow level / greyed out if unaffordable
- Add missing oil tycoon translations\n\nAdd message keys for the click, global and event upgrades plus the\nevents upgrade effect that were defined in the game config but missing\nfrom every language file, so the Oil Tycoon mode is fully translated in\nen, de, fa, ru, uk and ar
- Slider extra closing tag
- Clean svelte pages for shuffle/slider/grain/killswitch/hackers (no nested tags)
- Killswitch field without unused export
- Close open svg tag in CentrifugeDial (pre-existing build break)

#### recon

- Clean up thermal button syntax + SAR camera, structures, people

#### registry

- Remove duplicate IconRadar import

## 2026-10-29

Telegram sign-in, a custom agent, the raid and Oil Tycoon.

### New

#### telegram

- A bot with Stars payments, invites, streak reminders and legal pages
- Mini App sign-in, with the Telegram profile and streak passed to the bot
- Group games with chat leaderboards, starting with Block Puzzle
- Retry account check and squad auth; friends load after bot startup

#### profile

- A customizable cartoon agent and a profile page to dress it up
- Looks unlocked by playing, by streaks and by levelling, plus ready-made presets
- Invite friends from the profile and earn a revival token for each one who starts the bot

#### raid

- A mo.co-style HUD, leave and result screens, weapon pages and a minimap
- New weapons, skills and armour perks, elite bosses and sandstorms
- Squad links shared through Telegram and a season of rewards
- Ice freezes players/enemies, freeze progress circle above head
- Remove HUD time/threat, announce new threat level in center with animation, threat every 5 min
- One level for every game, raid XP only fills the season
- Mark the assault allies on the minimap
- Sandstorm overhaul, minimap treasure marks and quest tracking

#### tycoon

- Oil Tycoon with producers, upgrade tiers, achievements and avatar hats
- Producer countdowns and rates, critical taps and nationalisation
- Producer countdowns and rates, crit investments, lighter and cleaner page
- Real prices, maxed producers, maxed achievements and the hat unlocks
- Upgrade prices scale with total owned and have min floor
- Add producer upgrade tiers 200-1000 and max-owned achievements
- 8 new producers, green update indicator, full-width scrollable page
- Rename SD abbreviations to SepDec/SexDc with clear Sex/Sep separation
- Massively increase fake news price per level (base 2000, growth 20x)
- Nationalize points vanish when spent on state investments
- Add 10 more achievements
- New state investment invest_boost increases prestige bonus per point
- Critical tap chance 10% with x5 multiplier
- Save selected buy mode (1x/10x/max) to state and save

#### career

- Revivals bought with Telegram Stars, a daily reward and double XP for Pro players
- A near-miss offer of a revival instead of an advert

#### social

- Gift codes in a leaner shop, with referrals, squads and friends kept apart
- Keep the referral link, friends and the squad apart; squads only in the raid

#### legal

- Imprint, privacy, terms and withdrawal pages, each with its own link preview

#### brand

- A globe-bomb app icon and a Telegram splash icon

#### avatar

- Play-earned looks: pelican beak, cat ears, mustache, Lula hat and the Trump suit
- Profile unlocks with Fake News purchase (lula hat) + hard-achievement rules
- Add small Lula-style hat (lula) for Brazil closer look
- Ready-made looks with locked presets in the editor
- Ready-made Agent 47 and ogre looks
- Group the games by playstyle, and only show landscape games sideways
- Friends invite button, tycoon hats on the agent, and a nationalization celebration
- Gift codes in the shop, a leaner shop, and a calmer settings page with a volume slider

#### icon

- App icon -> bomb from brand (manifest + apple-touch-icon)

#### petrobras

- Censorship meta for society feed (censorship score)

#### droneworks

- Supply-chain mode building Flamingo, Freyja, Pelikan under strikes

#### bordershift

- Tunnel crews, a ground probe and the heaviest wrong call
- Destabilisation meter ends the night shift

#### warroom

- Division experience levels, exercise button and strings

#### settings

- Explain the light and dark default
- Drop auto theme, remember light or dark only

#### home

- Slimmer home and profile, one recent mode

#### contest

- Daily featured game with medals and career rewards

#### runcomrade

- Make the fog a real threat

### Fixed

#### layout

- Game controls stay clear of Telegram's fullscreen buttons
- The build, the raid and the swipe that closes the Mini App
- Friends account retry, lint errors and formatting

#### telegram

- Call the bot's own server when one is configured, not Telegram's Serverless bridge

#### raid

- Finish the new weapons, skills and armor perks so the raid opens again
- Keep the season tier number above the rail
- The first assault crate lands on time and its helpers fall apart

#### tycoon

- Add proper lucide icons for all new producers
- Remove the gift code handler from the Oil Tycoon page

#### cards

- Add missing card images (warroom/droneworks/petrobras/redsquare)

#### icon

- Add brand bomb.svg so manifest/build passes (copies existing bomb art)

#### build

- Pin typescript to 6.0.3

#### tsconfig

- Self-contained, remove broken /tsconfig extend

#### vercel

- Npm install not npm ci (no package-lock)
- Switch build from broken bun to npm ci/run

## 2026-10-28

Raid's HUD and squad lobby, a dark theme, legal pages, group leaderboards and a settings page

### New

#### raid

- Elite Pion, reserved minimap colours, dust devils, boss stars, defense and boss fight HUD
- Restyled season rewards, a squad section in the lobby and squad links shared through Telegram
- Mo.co style HUD, leave screen, result screen and weapon pages
- Send the chat's leaderboard back with every score, and post games with Telegram's Play button only
- Play games only in groups, and point private chats to one
- Group leaderboards with Telegram games, starting with Block Puzzle

#### blocks

- Play without bonus objectives when opened from a group's game message

#### warroom

- Division experience levels, combat scaling, daily growth and exercise action

#### settings

- Language picker as DaisyUI dropdown; fix hints z-50 bottom
- Gather look, language and sound on a settings page

#### redsquare

- Air targets (drones / flamingo) over the square

#### telegram

- Put Block Puzzle runs on the leaderboard of the group they were opened from

#### about

- List the legal pages in the legal section

#### seo

- Give the legal pages their own link previews

#### legal

- Add imprint, privacy, terms and withdrawal pages

#### home

- Put the player under the title as a profile badge

#### convoy

- Steer the tanker by tilting the phone

#### theme

- Give the game a dark palette that follows the device

#### avatar

- Roll a random look from a play-cube button

#### brand

- Add a cream splash outline for dark mode
- Make the splash icon just the bomb, one small monochrome path

### Fixed

#### layout

- Take out the squad link lines that slipped into e711434

#### warroom

- Use hasFreeSlot for empty industry state; format WarRoomIndustry
- Open the game page from Play, with the session as the credential

#### telegram

- Read the group game session from the game page's URL

#### theme

- Give the dark palette readable slates and form tones

#### play

- Let the petrobras, redsquare and tycoon fields span the header

#### home

- Keep the top controls clear of Telegram's fullscreen bar

#### brand

- Build the splash outline from lines and cubic curves only
- Draw the splash bomb as one closed outline

## 2026-10-27

The first public build: the game collection, the career and the Telegram bot.

### New

#### games

- Dozens of playable modes, from chess and maze to Beachhead and the supply convoys

#### bot

- Telegram play with friends, raids on Beachhead bases and hacking other players' rigs

#### career

- Personal records, streaks, coins and a shop across every mode
- Offer the revival on a near miss, not an advert
- Unlock the daily reward through the challenge

#### brand

- The app branding across icons and messages
- Make the splash icon a single path, as Telegram's loading screen requires
- Keep the artwork in brand/, with a Telegram description picture and a splash icon

#### icons

- Add a 512×512 transparent SVG of the globe bomb for loading screens

#### avatar

- Keep the agent anonymous until the player is signed in with Telegram
- Unlock extra looks by playing, streaks and levels
- A customizable cartoon agent for the player

#### pwa

- Use the globe bomb from the Telegram bot as the app icon

#### profile

- Invite friends from the profile and earn a revival token for each who starts the bot
- /set_cmd also makes the menu button open the game as a Mini App
- Dress up your agent and a profile page
- Reward players with a revival token for each friend who starts the bot with their invite link
- Remind players on Telegram two hours before their streak ends
- Run the bot on a self-hosted server while Serverless is waitlisted, and set its profile with /set_cmd
- World War 3 bot on Telegram Serverless with Stars payments and German legal pages

#### telegram

- Take the Telegram profile from the Mini App launch and report the streak for reminders
- Mini App sign-in through Telegram Serverless

#### home

- Link the profile in the top left

#### petrobras

- Defend the company on two fronts

#### redsquare

- Keep the victory parade rolling

#### leaders

- Add five new countries and a Zuckerberg guest

#### runcomrade

- Jump sounds, tailwind surges, a louder drone and coins

#### sound

- Preload the voice lines with a progress line and an ETA

#### stars

- Buy revivals and Pro with Telegram Stars in the Mini App

#### raid

- The raider wears the player's agent

#### daily

- Fold the challenge bonus into one daily reward

### Fixed

#### brand

- Shape the splash like Telegram's sample icon

#### layout

- Keep game controls clear of Telegram's full-screen buttons and slim the raid result sheet

#### raid

- Take back the HUD rework that slipped into the anonymous agent commit

#### runner

- Create the database folder before opening the database

#### leaders

- Stop putting India and Britain on every card

## 2026-10-26

The career profile is reworked around shared coins, levels and a daily streak

### New

#### career

- Rework the career profile and its rewards
- Shared coins, levels, a daily streak and a supply depot across the games

#### ui

- Call the career currency Fake News

#### whack

- Statement categories that turn reflex into reading

#### blocks

- Objective cards and a cascade meter

## 2026-10-24

Raid gets live events, daily quests and a landscape lobby with weapon pages

### New

#### raid

- Live events, sprint, daily quests, a landscape lobby with the season screen and full weapon pages

## 2026-10-23

Raid seasons and weapons, full-screen landscape games, and darker game cards on the start screen

### New

#### raid

- Crystals, a monthly season track, new enemies, weapons, armour perks, terrain and weapon detail pages

#### games

- Full screen landscape games, edge-to-edge playfields and tutorials instead of in-game hints
- Fill the whole screen in raid, magyar's birds, flamingo flight, convoy runner and gps liar

#### home

- Dark game cards with the logo and white title on the left
- Game cards show a faint gameplay screenshot, a bigger icon and the title only

#### fleethunt

- Black Sea Fleet Hunt, buyable revivals in four games and monetization plans

## 2026-10-22

Two skills for every raid weapon

### New

#### raid

- Two skills for every weapon and lint fixes without disables

## 2026-10-21

Tycoon gets production cycles, a nationalization shop and more producers

### New

#### tycoon

- Production cycles, a nationalization shop, more producers and achievement boosts

### Fixed

- Restore the build and close the remaining offline gaps

## 2026-10-15

Four new modes: Rare Earth Squeeze, Maple Reserve Heist, Sanctions Wordle and Oil Tycoon

### New

#### rareearth

- Add Rare Earth Squeeze mode

#### maple

- Add Maple Reserve Heist mode

#### wordle

- Add Sanctions Wordle mode

#### tycoon

- Add Oil Tycoon idle clicker mode

## 2026-10-14

Eight new modes, per-game link previews, recorded sounds and fuller playfields

### New

#### leakpatrol

- Add Leak Patrol mode

#### gpsliar

- Add GPS Liar mode

#### dome

- Add Iron Dome Juggler mode

#### balloon

- Add Wandering Balloon mode

#### chipfab

- Jason Huang of Novideo replaces The Jacket; RAM and GPU price tags, stronger relief from big modules
- Add Chip Fab Rush mode

#### veto

- Add Security Council Veto mode

#### vault

- Add Gold & Cheese Vault mode

#### suez

- Add Suez Stuck mode

#### flamingo

- Bring barrage balloons back as a top obstacle next to drone nets; drop focus ring on try again button
- Wildberries warehouse and Yandex datacenter targets, Pantsir towers and drone nets, weather

#### purrpentagram

- Horned cat rises in the finished star, gentler purr, purr hearts back
- Possessed cat, look clues, poetic riddle, result sheet, lively cats

#### centrifuge

- Redraw the calm one as the scowling marker-style chud
- Full roulette bowl with a ring of NOTHING pockets and red SOMETHING

#### games

- Fuller playfields and new El Presidente moves

#### seo

- Per-game link preview images with the game's icon
- Open Graph and Twitter tags for the start screen, about page and every game

#### sound

- Use a recorded FPV drone for the Run Comrade chase
- Play a recorded laugh when a piece is taken in chess
- FPV-style electric whine for the Run Comrade drone

#### blocks

- Dash of light shoots along cleared rows and columns

### Fixed

#### vault

- Rename the banner class so daisyUI's .toast no longer stretches it
- Add the missing Suez preview image and clear the lint errors on main

## 2026-10-13

Country leaders with flags on the start screen, plus Sondage Surge and El Presidente

### New

#### centrifuge

- Roulette-wheel dial, ゴゴゴ scares and suited chud, closer to the nothing ever happens meme

#### home

- Country-based leaders, Kim and Maduro, draggable result sheet
- Add leaders and result character to Sondage Surge and El Presidente
- Leader flags and filter, result-sheet character, update hint

#### sondage

- Add Sondage Surge mode

#### venezuela

- Add El Presidente platformer mode

### Fixed

#### purrpentagram

- Petting by holding, clearer riddle progress and cats

## 2026-10-10

Six new modes and a bigger, wilder Drone Wall

### New

#### centrifuge

- Add Centrifuge Spin mode

#### dronewall

- 7 new maps incl. scrolling big ones, elite levels, weather, new units and powers

#### energiewende

- Add Energiewende Panic mode

#### purrpentagram

- Add Purr Pentagram riddle mode

#### maze

- Add Bureaucracy Maze mode
- Confirm leaving a running game and selling a defense, fade out the welcome clip, stop sound on leaving

#### chess

- Drop the hint under the cards and sit the hand closer to the board

#### beltroad

- Add Belt & Road: Fill Grid mode

### Fixed

#### fury

- Trigger the bird ability on a mouse click outside the canvas

## 2026-10-08

Run Comrade arrives, and chess cards open in a dialog

### New

#### chess

- Show a tapped card in full in a dialog with a button to use it

#### dronewall

- Bigger field, four maps, new enemies, Azov and Leopard melee units

#### runcomrade

- Glance-back, weather, drone maneuver sounds and scared-face cameo
- Add Run Comrade endless runner mode

## 2026-10-07

Four new games, polished cameos, a mascot in the game-over sheet, and Ukrainian and Russian locales

### New

#### fury

- Play a recorded Ukraine welcome clip on a three-star win
- Phoenix and parrot, levels built around the new birds, ability sounds
- Random levels, three new birds, new structures, hills and changing backgrounds

#### chess

- Show Zelensky as the player opposite Putin
- Putin laughs when he takes a piece, board and cards fit without scrolling
- Playing-card hand, filled pieces, Ukraine and USA cards, sharper Putin
- Add 4D chess

#### gameover

- Show the mascot in a random game-over pose

#### whack

- Add Whack-a-Spokesperson mode

#### cameos

- Drop Putin's table, keep him small with his torso at the bottom edge
- Country flags behind every character, drop coffee, croissant and striped cloth

#### dronewall

- Auto-collected Soviet helmets, x1/x2/x4 speed, FPV swarms, aircraft and Patriots
- Add Drone Wall tower defense mode

#### blocks

- Puff a little dust off cleared cells
- Sweep a subtle blast along cleared lines and add place/clear sounds

#### slice

- Add Radar Slice swipe mode

#### home

- Show every cameo in the header, fix Tanker Parking level select from the win panel

#### parking

- Add Tanker Parking sliding-block puzzle mode

#### theme

- Give the mascot a neck back and add angry and sad Putin portraits
- Redraw characters in the freeonis style, add Vance and more cameo jokes
- Add SVG caricatures for mascot poses and cameo portraits

#### games

- Difficulty picker, animated oil flow, bigger shootdown, blocks blast

#### i18n

- Add Ukrainian and Russian locales, drop switcher focus ring

### Fixed

#### cameos

- Extend Erdogan's torso to the bottom edge of his portrait

#### pwa

- Drop SVG manifest icon and keep service worker install from failing on a single asset

#### blocks

- Move sweep gradients into CSS so formatting cannot break the template

#### lint

- Drop the svelte.config.js import removed by the SvelteKit 3 migration

#### theme

- Slim down the mascot neck and lower the chin so it looks normal

#### build

- Migrate service worker to SvelteKit 3 modules
- Tidy the Svelte and Vite configuration

## 2026-10-06

Arabic joins the game, with touch dragging, a shared pause and lives

### New

#### i18n

- Add Arabic locale with Baloo Bhaijaan 2 font

#### drag

- Direct-manipulation touch controls for Blocks and Convoy with a shared pointer drag helper

#### shared

- Add pause overlay, cameo slot, daily seeds, About note and message helpers

#### lives

- Add LivesBar with deep red hearts and use it in convoy, shootdown and minefield

## 2026-09-30

A tighter pipeline board and smoother lane-crossing convoys

### New

#### pipeline

- Trim the mobile UI to essentials and fit the board without scrolling

#### convoy

- Let a single touch drag cross several lanes smoothly

## 2026-09-29

The PWA becomes installable, Magyar's Birds is renamed and polished, and blocks get bigger

### New

#### blocks

- Smoother touch dragging, ripple animation for cleared cells, keep dragging over illegal spots
- Make the board, tray pieces and dragged piece bigger

#### convoy

- Widen the strait to five lanes and let the shore narrow in

#### pwa

- Show install hint, drop redundant Shahed buttons, fit Magyar's Birds and Blocks without scrolling

#### merge

- Earn submarines with triple merges, show a how-to-play screen instead of permanent text

#### sound

- Add slingshot, impact and break sounds to Magyar's Birds, play the flamingo fart on the crash
- Add recorded clips for mines, Patriot, Shahed, refinery hits and losses

#### fury

- Rename to Magyar's Birds, add landmarks, rework pelican

#### games

- Show tutorial only on first play, trim mobile chrome

### Fixed

#### pwa

- Add manifest, service worker and icons so World War 3 is installable
- Dome mirror symmetry, revert variable-height towers to canvas

#### fury

- Style the placeholder dome after Red Square's onion domes

#### assets

- Redraw flamingo bird SVGs, drop scratch preview renders

## 2026-09-28

The first eight game modes, the shared shell and synthesized sounds

### New

#### assets

- Add mascot idle art and convert canvas placeholders to SVG

#### fury

- Add Feathered Fury mode

#### sound

- Add synthesized sound effects with mute toggle

#### flamingo

- Add Flamingo Flight mode

#### pipeline

- Add Pipeline Panic mode

#### blocks

- Drag pieces onto the board, SVG assets, explosion sprite
- Add Block Puzzle mode

#### shootdown

- Add Shahed Shootdown mode

#### convoy

- Add Convoy Runner mode

#### merge

- Add Merge Tankers mode

#### minefield

- Add Minefield mode
- Add shared placeholder sprites
- Add shared services and game-over cameo

### Fixed

#### assets

- Clean up the placeholder SVG artwork

#### shootdown

- Keep the German blimp line gender-neutral

#### convoy

- Keep the mascot intro line gender-neutral
- Let Tailwind utilities override the playful button and card styles
- Stop tracking local agent worktrees
