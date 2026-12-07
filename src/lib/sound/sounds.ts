/*
 * The catalog of sound effects, as a small set of reusable "flavors" (a laser, a few sizes of
 * explosion, a chime, a buzz, ...) rather than one bespoke sound per event. Modes pick whichever
 * flavor fits the moment, so a shootdown "boss destroyed" and a merge "mega tanker" can share the
 * same triumphant chime without the catalog growing one entry per event per mode.
 */
import { playClip, playClipSlice, playRandomClip } from './clips';
import { noise, sequence, tone } from './synth';

/** Seconds the sung "Welcome to Ukraine" fades out over, so the recording doesn't end abruptly */
const WELCOME_FADE_OUT = 2;

/** Seconds of the recorded laugh that play (the whole recording is about 15), and its fade-out */
const PUTIN_LAUGH_SECONDS = 4;
const PUTIN_LAUGH_FADE_OUT = 0.6;

export type SoundId =
	| 'ui-tap'
	| 'ui-toggle'
	| 'ui-error'
	| 'term-type'
	| 'term-granted'
	| 'term-warn'
	| 'game-over'
	| 'new-best'
	| 'fire'
	| 'zap'
	| 'hit'
	| 'explosion-tiny'
	| 'explosion-small'
	| 'explosion-big'
	| 'thud'
	| 'alarm'
	| 'whoosh'
	| 'run-jump'
	| 'run-land'
	| 'flap'
	| 'ding'
	| 'click'
	| 'pop'
	| 'pickup'
	| 'chime'
	| 'chime-big'
	| 'splash'
	| 'sparkle'
	| 'mine-explosion'
	| 'patriot-launch'
	| 'shahed-impact'
	| 'slava-ukraini'
	| 'fart'
	| 'fake-news'
	| 'welcome-to-ukraine'
	| 'putin-laugh'
	| 'sling-draw'
	| 'sling-release'
	| 'impact-wood'
	| 'hammer'
	| 'impact-stone'
	| 'impact-ice'
	| 'impact-dome'
	| 'break-wood'
	| 'break-stone'
	| 'break-ice'
	| 'dome-pop'
	| 'ability-split'
	| 'ability-dash'
	| 'ability-egg'
	| 'ability-dive'
	| 'ability-blast'
	| 'ability-boomerang'
	| 'blocks-place'
	| 'blocks-clear'
	| 'drone-buzz'
	| 'drone-brzzz'
	| 'cat-hiss'
	| 'thunder'
	| 'door-creak'
	| 'draft'
	| 'candle-snuff'
	| 'candle-light'
	| 'treat-crunch'
	| 'omen-toll'
	| 'cat-pounce'
	| 'star-earn'
	| 'ritual-line'
	| 'ritual-burst'
	| 'curl-glide'
	| 'curl-scrub'
	| 'seal-bark'
	| 'penguin-squawk'
	| 'sonar-ping'
	| 'ais-off'
	| 'link-snap'
	| 'wave-horn'
	| 'energy-empty'
	| 'maple-alert'
	| 'maple-gadget'
	| 'maple-lever'
	| 'maple-rewind'
	| 'slice-clang'
	| 'slice-focus-in'
	| 'slice-focus-out'
	| 'foghorn'
	| 'spoof-glitch'
	| 'patrol-siren'
	| 'shell-whistle'
	| 'depth-charge'
	| 'ship-sink'
	| 'poll-rally'
	| 'poll-scandal'
	| 'war-crisis'
	| 'war-stamp'
	| 'war-escalate'
	| 'crunch'
	| 'combo-up'
	| 'coin'
	| 'level-up';

/** Intensity runs from 0 to 1 and lets one sound scale (louder, higher) with how hard something happened */
type SoundEffect = (ctx: AudioContext, dest: AudioNode, intensity: number) => void;

export const SOUNDS: Record<SoundId, SoundEffect> = {
	// A granite stone rumbling over ice: a low filtered hiss that gets louder with speed
	'curl-glide': (ctx, dest, intensity) =>
		noise(ctx, dest, {
			duration: 0.3,
			filterType: 'lowpass',
			filterFrequency: 380 + intensity * 500,
			filterTo: 200,
			gain: 0.05 + intensity * 0.08,
			attack: 0.06
		}),

	// Brooms scrubbing: a short, bright, scratchy burst
	'curl-scrub': (ctx, dest, intensity) =>
		noise(ctx, dest, {
			duration: 0.11,
			filterType: 'bandpass',
			filterFrequency: 2600 + intensity * 1400,
			q: 1.4,
			gain: 0.11 + intensity * 0.05,
			attack: 0.015
		}),

	// A seal's indignant honk
	'seal-bark': (ctx, dest) => {
		tone(ctx, dest, { frequency: 190, glideTo: 120, duration: 0.2, type: 'sawtooth', gain: 0.13 });
		tone(ctx, dest, {
			frequency: 150,
			glideTo: 105,
			duration: 0.16,
			type: 'square',
			gain: 0.06,
			delay: 0.05
		});
	},

	// A penguin's two-note squawk
	'penguin-squawk': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 900, glideTo: 1250, duration: 0.07, type: 'square', gain: 0.11 },
			{ frequency: 1250, glideTo: 780, duration: 0.11, type: 'square', gain: 0.11, delay: 0.08 }
		]),

	// A soft, neutral tap for buttons, taps and toggles
	'ui-tap': (ctx, dest) =>
		tone(ctx, dest, { frequency: 720, duration: 0.05, type: 'triangle', gain: 0.18 }),

	'ui-toggle': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 520, duration: 0.045, type: 'triangle', gain: 0.16 },
			{ frequency: 720, duration: 0.05, type: 'triangle', gain: 0.16, delay: 0.045 }
		]),

	// A short, low buzz for a blocked or invalid action
	'ui-error': (ctx, dest) =>
		tone(ctx, dest, { frequency: 180, glideTo: 120, duration: 0.16, type: 'square', gain: 0.16 }),

	// A tiny terminal tick for typed-out text
	'term-type': (ctx, dest) =>
		tone(ctx, dest, { frequency: 1500, duration: 0.018, type: 'square', gain: 0.05 }),

	// Three quick rising blips for access granted
	'term-granted': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 660, duration: 0.06, type: 'square', gain: 0.1 },
			{ frequency: 880, duration: 0.06, type: 'square', gain: 0.1, delay: 0.07 },
			{ frequency: 1320, duration: 0.12, type: 'square', gain: 0.1, delay: 0.14 }
		]),

	// A static burst under a low buzz when the trace turns critical
	'term-warn': (ctx, dest) => {
		noise(ctx, dest, { duration: 0.25, filterType: 'bandpass', filterFrequency: 1800, gain: 0.12 });
		tone(ctx, dest, { frequency: 140, glideTo: 90, duration: 0.25, type: 'sawtooth', gain: 0.12 });
	},

	// A gentle downward phrase for a run that ends without a new best
	'game-over': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 392, duration: 0.16, type: 'triangle', gain: 0.22 },
			{ frequency: 330, duration: 0.16, type: 'triangle', gain: 0.22, delay: 0.14 },
			{ frequency: 262, duration: 0.3, type: 'triangle', gain: 0.22, delay: 0.28 }
		]),

	// A bright, rising fanfare for a new personal best
	'new-best': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 523.25, duration: 0.12, type: 'square', gain: 0.2 },
			{ frequency: 659.25, duration: 0.12, type: 'square', gain: 0.2, delay: 0.1 },
			{ frequency: 783.99, duration: 0.12, type: 'square', gain: 0.2, delay: 0.2 },
			{ frequency: 1046.5, duration: 0.35, type: 'square', gain: 0.22, delay: 0.3 }
		]),

	// A quick laser pew for firing a shot
	fire: (ctx, dest) =>
		tone(ctx, dest, { frequency: 900, glideTo: 220, duration: 0.11, type: 'sawtooth', gain: 0.16 }),

	// A bright electronic zap for an interceptor or submarine strike
	zap: (ctx, dest) =>
		tone(ctx, dest, { frequency: 1400, glideTo: 300, duration: 0.14, type: 'square', gain: 0.18 }),

	// A short metallic clank for a hit that does not destroy its target
	hit: (ctx, dest) => {
		tone(ctx, dest, { frequency: 220, duration: 0.08, type: 'square', gain: 0.16 });
		noise(ctx, dest, { duration: 0.08, filterType: 'bandpass', filterFrequency: 1800, gain: 0.14 });
	},

	'explosion-tiny': (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.14,
			filterType: 'lowpass',
			filterFrequency: 1600,
			filterTo: 220,
			gain: 0.22
		}),

	'explosion-small': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.28,
			filterType: 'lowpass',
			filterFrequency: 2200,
			filterTo: 160,
			gain: 0.3
		});
		tone(ctx, dest, { frequency: 140, glideTo: 50, duration: 0.22, type: 'sine', gain: 0.2 });
	},

	'explosion-big': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.55,
			filterType: 'lowpass',
			filterFrequency: 2400,
			filterTo: 90,
			gain: 0.36
		});
		tone(ctx, dest, { frequency: 110, glideTo: 30, duration: 0.5, type: 'sine', gain: 0.28 });
	},

	// A soft, padded impact for something that lands without breaking
	thud: (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.12,
			filterType: 'lowpass',
			filterFrequency: 400,
			filterTo: 120,
			gain: 0.22
		}),

	// A short warning buzz for danger arriving or a life lost
	alarm: (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 500, duration: 0.09, type: 'square', gain: 0.15 },
			{ frequency: 380, duration: 0.09, type: 'square', gain: 0.15, delay: 0.12 }
		]),

	// A fast sweep for a near miss or something rushing past
	whoosh: (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.2,
			filterType: 'bandpass',
			filterFrequency: 300,
			filterTo: 3000,
			q: 0.7,
			gain: 0.18
		}),

	// Run Comrade take-off: a short rising sweep from the boots
	'run-jump': (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.18,
			filterType: 'bandpass',
			filterFrequency: 420,
			filterTo: 1800,
			q: 0.8,
			gain: 0.14
		}),

	// The landing thud; a longer jump lands heavier (intensity is the airtime)
	'run-land': (ctx, dest, intensity) => {
		const weight = 0.5 + 0.5 * Math.min(1, Math.max(0, intensity));
		noise(ctx, dest, {
			duration: 0.1 + 0.05 * weight,
			filterType: 'lowpass',
			filterFrequency: 320,
			filterTo: 110,
			gain: 0.14 + 0.12 * weight
		});
		tone(ctx, dest, {
			frequency: 95 + 35 * weight,
			glideTo: 55,
			duration: 0.09,
			type: 'sine',
			gain: 0.1 + 0.08 * weight
		});
	},

	// A single soft wingbeat
	flap: (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.1,
			filterType: 'bandpass',
			filterFrequency: 500,
			filterTo: 220,
			gain: 0.2
		}),

	// A single bright point-scored ding
	ding: (ctx, dest) =>
		tone(ctx, dest, { frequency: 987.77, duration: 0.1, type: 'sine', gain: 0.2 }),

	// A crisp mechanical click for rotating or picking something up
	click: (ctx, dest) =>
		noise(ctx, dest, { duration: 0.03, filterType: 'highpass', filterFrequency: 2500, gain: 0.2 }),

	// A light bubbly pop for tiles combining
	pop: (ctx, dest) =>
		tone(ctx, dest, { frequency: 500, glideTo: 900, duration: 0.09, type: 'sine', gain: 0.2 }),

	// A bright ascending blip for collecting something useful
	pickup: (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 660, duration: 0.06, type: 'square', gain: 0.16 },
			{ frequency: 880, duration: 0.08, type: 'square', gain: 0.16, delay: 0.055 }
		]),

	// A short two-note success chime
	chime: (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 659.25, duration: 0.1, type: 'triangle', gain: 0.2 },
			{ frequency: 987.77, duration: 0.16, type: 'triangle', gain: 0.2, delay: 0.08 }
		]),

	// A bigger celebratory arpeggio for a combo, wave clear or similar high point
	'chime-big': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 523.25, duration: 0.09, type: 'triangle', gain: 0.2 },
			{ frequency: 659.25, duration: 0.09, type: 'triangle', gain: 0.2, delay: 0.08 },
			{ frequency: 783.99, duration: 0.09, type: 'triangle', gain: 0.2, delay: 0.16 },
			{ frequency: 1046.5, duration: 0.22, type: 'triangle', gain: 0.22, delay: 0.24 }
		]),

	// A watery skid
	splash: (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.22,
			filterType: 'bandpass',
			filterFrequency: 900,
			filterTo: 250,
			gain: 0.2
		}),

	// A light shimmer for a shield, a sweep, or something magical happening
	sparkle: (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 1200, duration: 0.07, type: 'sine', gain: 0.14 },
			{ frequency: 1600, duration: 0.07, type: 'sine', gain: 0.14, delay: 0.05 },
			{ frequency: 2000, duration: 0.09, type: 'sine', gain: 0.14, delay: 0.1 }
		]),

	// A recorded mine blast, for a mine going off in the minefield
	'mine-explosion': (ctx, dest) =>
		playRandomClip(ctx, dest, ['mine-explosion-1', 'mine-explosion-2']),

	// A recorded rocket motor igniting, for a Patriot missile launching
	'patriot-launch': (ctx, dest) =>
		playRandomClip(ctx, dest, ['patriot-launch-1', 'patriot-launch-2']),

	// A recorded impact, for a Shahed drone that gets through and hits its target
	'shahed-impact': (ctx, dest) => playRandomClip(ctx, dest, ['shahed-impact-1', 'shahed-impact-2']),

	// A recorded voice line, for a refinery struck in Flamingo Flight
	'slava-ukraini': (ctx, dest) => playClip(ctx, dest, 'slava-ukraini'),

	// A recorded fart, for the flamingo finally coming to rest after a crash
	fart: (ctx, dest) => playClip(ctx, dest, 'fart'),

	// A recorded "you are fake news" jab, for a lost game of Block Puzzle
	'fake-news': (ctx, dest) => playClip(ctx, dest, 'fake-news'),

	// A recorded sung "Welcome to Ukraine" line, for a three-star win in Fury
	'welcome-to-ukraine': (ctx, dest) =>
		playClip(ctx, dest, 'welcome-to-ukraine', 0.8, WELCOME_FADE_OUT),

	// A recorded laugh, for taking a piece in chess. The recording runs long and a capture can
	// follow another quickly, so it is cut to its opening stretch and faded out
	'putin-laugh': (ctx, dest) =>
		playClip(ctx, dest, 'putin-laugh', 0.8, PUTIN_LAUGH_FADE_OUT, PUTIN_LAUGH_SECONDS),

	// A creaking stretch of leather and rubber as the slingshot is pulled back; a stronger pull
	// creaks higher and louder
	'sling-draw': (ctx, dest, intensity) => {
		const pitch = 90 + intensity * 150;
		tone(ctx, dest, {
			frequency: pitch,
			glideTo: pitch * 1.6,
			duration: 0.14,
			type: 'sawtooth',
			gain: 0.05 + intensity * 0.05
		});
		noise(ctx, dest, {
			duration: 0.12,
			filterType: 'bandpass',
			filterFrequency: 350 + intensity * 400,
			filterTo: 800 + intensity * 500,
			q: 3,
			gain: 0.08 + intensity * 0.05
		});
	},

	// The band letting go: a snap, a twang that dies away, and the whoosh of the bird leaving
	'sling-release': (ctx, dest, intensity) => {
		const strength = 0.55 + intensity * 0.45;
		noise(ctx, dest, {
			duration: 0.03,
			filterType: 'highpass',
			filterFrequency: 3000,
			gain: 0.22 * strength
		});
		tone(ctx, dest, {
			frequency: 340,
			glideTo: 120,
			duration: 0.32,
			type: 'triangle',
			gain: 0.24 * strength
		});
		tone(ctx, dest, {
			frequency: 680,
			glideTo: 210,
			duration: 0.18,
			type: 'square',
			gain: 0.07 * strength,
			delay: 0.01
		});
		noise(ctx, dest, {
			duration: 0.3,
			filterType: 'bandpass',
			filterFrequency: 400,
			filterTo: 2600,
			q: 0.8,
			gain: 0.2 * strength,
			delay: 0.03
		});
	},

	// A dull knock of a bird against a wooden block
	// A builder's hammer: a dry wooden knock with a short metallic ring on top; the pitch varies a little
	// so several builders do not sound like one repeated sample
	hammer: (ctx, dest, intensity) => {
		const strength = 0.45 + Math.min(1, Math.max(0, intensity)) * 0.55;
		const pitch = 0.92 + Math.random() * 0.16;
		noise(ctx, dest, {
			duration: 0.06,
			filterType: 'bandpass',
			filterFrequency: 900 * pitch,
			filterTo: 380,
			q: 1.1,
			gain: 0.2 * strength
		});
		tone(ctx, dest, {
			frequency: 190 * pitch,
			glideTo: 110,
			duration: 0.07,
			type: 'triangle',
			gain: 0.2 * strength
		});
		tone(ctx, dest, {
			frequency: 2350 * pitch,
			duration: 0.12,
			type: 'sine',
			gain: 0.05 * strength,
			delay: 0.012
		});
	},

	'impact-wood': (ctx, dest, intensity) => {
		const strength = 0.5 + intensity * 0.5;
		noise(ctx, dest, {
			duration: 0.09,
			filterType: 'bandpass',
			filterFrequency: 750,
			filterTo: 260,
			gain: 0.3 * strength
		});
		tone(ctx, dest, {
			frequency: 190,
			glideTo: 90,
			duration: 0.1,
			type: 'triangle',
			gain: 0.22 * strength
		});
	},

	// A heavy, low thump with a little grit, for stone
	'impact-stone': (ctx, dest, intensity) => {
		const strength = 0.5 + intensity * 0.5;
		tone(ctx, dest, {
			frequency: 100,
			glideTo: 48,
			duration: 0.18,
			type: 'sine',
			gain: 0.32 * strength
		});
		noise(ctx, dest, {
			duration: 0.1,
			filterType: 'lowpass',
			filterFrequency: 900,
			filterTo: 200,
			gain: 0.24 * strength
		});
		noise(ctx, dest, {
			duration: 0.02,
			filterType: 'highpass',
			filterFrequency: 4000,
			gain: 0.12 * strength
		});
	},

	// A short glassy tick for ice
	'impact-ice': (ctx, dest, intensity) => {
		const strength = 0.5 + intensity * 0.5;
		tone(ctx, dest, { frequency: 2200, glideTo: 1800, duration: 0.12, gain: 0.12 * strength });
		tone(ctx, dest, { frequency: 3100, duration: 0.1, gain: 0.09 * strength, delay: 0.02 });
		noise(ctx, dest, {
			duration: 0.05,
			filterType: 'highpass',
			filterFrequency: 5000,
			gain: 0.14 * strength
		});
	},

	// A hollow gold bonk when a bird knocks an onion dome
	'impact-dome': (ctx, dest, intensity) => {
		const strength = 0.5 + intensity * 0.5;
		tone(ctx, dest, {
			frequency: 420,
			glideTo: 300,
			duration: 0.26,
			type: 'sine',
			gain: 0.22 * strength
		});
		tone(ctx, dest, {
			frequency: 630,
			glideTo: 450,
			duration: 0.2,
			type: 'triangle',
			gain: 0.1 * strength
		});
	},

	// Splintering wood: a crack followed by a few fast splinters
	'break-wood': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.22,
			filterType: 'bandpass',
			filterFrequency: 1200,
			filterTo: 300,
			gain: 0.3
		});
		tone(ctx, dest, { frequency: 150, glideTo: 70, duration: 0.12, type: 'square', gain: 0.12 });
		for (const delay of [0.04, 0.09, 0.15]) {
			noise(ctx, dest, {
				duration: 0.02,
				filterType: 'highpass',
				filterFrequency: 2500,
				gain: 0.18,
				delay
			});
		}
	},

	// A stone block cracking apart and the rubble settling
	'break-stone': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.4,
			filterType: 'lowpass',
			filterFrequency: 1800,
			filterTo: 120,
			gain: 0.34
		});
		tone(ctx, dest, { frequency: 90, glideTo: 35, duration: 0.35, type: 'sine', gain: 0.3 });
		for (const delay of [0.1, 0.19, 0.27]) {
			noise(ctx, dest, {
				duration: 0.04,
				filterType: 'bandpass',
				filterFrequency: 900,
				gain: 0.14,
				delay
			});
		}
	},

	// Shattering ice, ending in a few falling tinkles
	'break-ice': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.25,
			filterType: 'highpass',
			filterFrequency: 6000,
			filterTo: 2500,
			gain: 0.25
		});
		[2600, 3400, 4200].forEach((frequency, index) =>
			tone(ctx, dest, { frequency, duration: 0.08, gain: 0.1, delay: 0.03 + index * 0.04 })
		);
	},

	// A dome bursting into gold: a pop and a bright chime
	'dome-pop': (ctx, dest) => {
		tone(ctx, dest, { frequency: 300, glideTo: 900, duration: 0.1, type: 'sine', gain: 0.24 });
		noise(ctx, dest, {
			duration: 0.14,
			filterType: 'lowpass',
			filterFrequency: 2000,
			filterTo: 300,
			gain: 0.22
		});
		sequence(ctx, dest, [
			{ frequency: 880, duration: 0.12, type: 'triangle', gain: 0.18, delay: 0.06 },
			{ frequency: 1318.5, duration: 0.22, type: 'triangle', gain: 0.18, delay: 0.13 }
		]);
	},

	// The flamingo splitting in three: a quick run of bubbly pops
	'ability-split': (ctx, dest) => {
		[520, 700, 940].forEach((frequency, index) =>
			tone(ctx, dest, {
				frequency,
				glideTo: frequency * 1.6,
				duration: 0.07,
				type: 'sine',
				gain: 0.2,
				delay: index * 0.05
			})
		);
		noise(ctx, dest, { duration: 0.1, filterType: 'highpass', filterFrequency: 4000, gain: 0.08 });
	},

	// The stork's dash: a sharp rising whoosh with a snap of speed
	'ability-dash': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.28,
			filterType: 'bandpass',
			filterFrequency: 500,
			filterTo: 3200,
			q: 2,
			gain: 0.26
		});
		tone(ctx, dest, { frequency: 260, glideTo: 1100, duration: 0.2, type: 'sawtooth', gain: 0.1 });
	},

	// The goose's honk, then a soft plop as the egg drops
	'ability-egg': (ctx, dest) => {
		tone(ctx, dest, { frequency: 330, glideTo: 270, duration: 0.2, type: 'sawtooth', gain: 0.18 });
		tone(ctx, dest, {
			frequency: 440,
			glideTo: 360,
			duration: 0.18,
			type: 'square',
			gain: 0.08,
			delay: 0.01
		});
		tone(ctx, dest, {
			frequency: 520,
			glideTo: 160,
			duration: 0.12,
			type: 'sine',
			gain: 0.2,
			delay: 0.2
		});
	},

	// The falcon's dive: a falling screech over a rush of air
	'ability-dive': (ctx, dest) => {
		tone(ctx, dest, { frequency: 2600, glideTo: 700, duration: 0.3, type: 'sawtooth', gain: 0.14 });
		noise(ctx, dest, {
			duration: 0.32,
			filterType: 'bandpass',
			filterFrequency: 3000,
			filterTo: 500,
			q: 1.5,
			gain: 0.2
		});
	},

	// The phoenix bursting into flames: a boom, crackle and a shimmering rise
	'ability-blast': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.45,
			filterType: 'lowpass',
			filterFrequency: 2600,
			filterTo: 120,
			gain: 0.36
		});
		tone(ctx, dest, { frequency: 120, glideTo: 40, duration: 0.4, type: 'sine', gain: 0.3 });
		for (const delay of [0.05, 0.13, 0.2, 0.3]) {
			noise(ctx, dest, {
				duration: 0.03,
				filterType: 'highpass',
				filterFrequency: 3500,
				gain: 0.14,
				delay
			});
		}
		sequence(ctx, dest, [
			{ frequency: 660, duration: 0.1, type: 'triangle', gain: 0.12, delay: 0.1 },
			{ frequency: 990, duration: 0.1, type: 'triangle', gain: 0.12, delay: 0.18 },
			{ frequency: 1480, duration: 0.2, type: 'triangle', gain: 0.12, delay: 0.26 }
		]);
	},

	// The parrot's squawk: two chirps, up and then back down
	'ability-boomerang': (ctx, dest) => {
		sequence(ctx, dest, [
			{ frequency: 700, glideTo: 1500, duration: 0.09, type: 'square', gain: 0.12 },
			{ frequency: 1500, glideTo: 900, duration: 0.09, type: 'square', gain: 0.12, delay: 0.1 },
			{ frequency: 900, glideTo: 1700, duration: 0.12, type: 'triangle', gain: 0.14, delay: 0.2 }
		]);
		noise(ctx, dest, {
			duration: 0.22,
			filterType: 'bandpass',
			filterFrequency: 800,
			filterTo: 2200,
			gain: 0.1,
			delay: 0.05
		});
	},

	// A soft wooden tock for setting a block down
	'blocks-place': (ctx, dest) => {
		tone(ctx, dest, { frequency: 260, glideTo: 150, duration: 0.09, type: 'triangle', gain: 0.22 });
		noise(ctx, dest, {
			duration: 0.05,
			filterType: 'bandpass',
			filterFrequency: 1100,
			filterTo: 500,
			gain: 0.14
		});
	},

	// A line going off: a soft burst and an airy sweep under a run of glassy notes climbing a
	// pentatonic scale. Intensity (bigger or chained clears) adds notes and lifts the pitch.
	'blocks-clear': (ctx, dest, intensity) => {
		const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
		const notes = 3 + Math.round(intensity * 3);
		const lift = Math.round(intensity * 2);
		noise(ctx, dest, {
			duration: 0.3,
			filterType: 'lowpass',
			filterFrequency: 1800,
			filterTo: 140,
			gain: 0.12 + intensity * 0.1
		});
		tone(ctx, dest, { frequency: 150, glideTo: 55, duration: 0.2, type: 'sine', gain: 0.16 });
		noise(ctx, dest, {
			duration: 0.26,
			filterType: 'bandpass',
			filterFrequency: 500,
			filterTo: 4000,
			q: 1.2,
			gain: 0.1,
			delay: 0.02
		});
		for (let i = 0; i < notes; i++) {
			const frequency = PENTATONIC[Math.min(PENTATONIC.length - 1, lift + i)];
			tone(ctx, dest, {
				frequency,
				duration: 0.2,
				type: 'triangle',
				gain: 0.16,
				delay: 0.04 + i * 0.055
			});
			tone(ctx, dest, {
				frequency: frequency * 2,
				duration: 0.14,
				type: 'sine',
				gain: 0.05,
				delay: 0.04 + i * 0.055
			});
		}
	},

	// A recorded FPV drone (a DJI Avata flying past), for the one chasing the runner: a slice of the
	// steady stretch of the recording. Intensity (how near the drone is) makes it louder.
	'drone-buzz': (ctx, dest, intensity) =>
		playClipSlice(ctx, dest, 'drone-fpv', [10.4, 11.8], 0.9, 0.25 + intensity * 0.6),

	// A drone maneuvering: the slice of the recording where it screams past and its pitch swings
	'drone-brzzz': (ctx, dest, intensity) =>
		playClipSlice(ctx, dest, 'drone-fpv', [3.9, 4.2], 1, 0.35 + intensity * 0.6),

	// A cat's hiss: a long airy "sshh" with a spit at the start. Intensity makes it louder.
	'cat-hiss': (ctx, dest, intensity) => {
		noise(ctx, dest, {
			duration: 0.55,
			filterType: 'highpass',
			filterFrequency: 3200,
			filterTo: 2000,
			q: 0.8,
			gain: 0.12 + intensity * 0.16,
			attack: 0.04
		});
		noise(ctx, dest, {
			duration: 0.08,
			filterType: 'bandpass',
			filterFrequency: 5200,
			q: 2,
			gain: 0.16 + intensity * 0.1
		});
	},

	// A rolling rumble with a crack in front of it
	thunder: (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.14,
			filterType: 'highpass',
			filterFrequency: 900,
			gain: 0.3
		});
		noise(ctx, dest, {
			duration: 2.3,
			filterType: 'lowpass',
			filterFrequency: 220,
			filterTo: 50,
			gain: 0.55,
			attack: 0.08,
			delay: 0.05
		});
		noise(ctx, dest, {
			duration: 1.3,
			filterType: 'lowpass',
			filterFrequency: 160,
			filterTo: 45,
			gain: 0.35,
			attack: 0.2,
			delay: 0.55
		});
	},

	// A door creaking open: a resonant filter sweeping up over a low, grating moan
	'door-creak': (ctx, dest) => {
		noise(ctx, dest, {
			duration: 0.95,
			filterType: 'bandpass',
			filterFrequency: 420,
			filterTo: 1150,
			q: 16,
			gain: 0.3,
			attack: 0.15
		});
		tone(ctx, dest, {
			frequency: 118,
			glideTo: 86,
			duration: 0.9,
			type: 'sawtooth',
			gain: 0.05,
			attack: 0.2
		});
	},

	// A cold draught from an open window: a slow breath of wind
	draft: (ctx, dest) =>
		noise(ctx, dest, {
			duration: 1.9,
			filterType: 'bandpass',
			filterFrequency: 380,
			filterTo: 760,
			q: 1.6,
			gain: 0.2,
			attack: 0.6
		}),

	// A match struck and a wick catching: a scratch, then a soft rising flutter
	'candle-light': (ctx, dest, intensity) => {
		noise(ctx, dest, {
			duration: 0.12,
			filterType: 'highpass',
			filterFrequency: 3500,
			gain: 0.14,
			attack: 0.01
		});
		tone(ctx, dest, {
			frequency: 260 + intensity * 120,
			glideTo: 520 + intensity * 200,
			duration: 0.22,
			type: 'triangle',
			gain: 0.08,
			attack: 0.06,
			delay: 0.08
		});
	},

	// A treat being crunched: two dry little crackles
	'treat-crunch': (ctx, dest) => {
		for (const delay of [0, 0.09]) {
			noise(ctx, dest, {
				duration: 0.07,
				filterType: 'bandpass',
				filterFrequency: 2200,
				q: 1.2,
				gain: 0.2,
				attack: 0.01,
				delay
			});
		}
	},

	// A single low bell tolling before something happens in the room
	'omen-toll': (ctx, dest, intensity) => {
		tone(ctx, dest, {
			frequency: 110 + intensity * 30,
			glideTo: 104 + intensity * 30,
			duration: 0.9,
			type: 'sine',
			gain: 0.26,
			attack: 0.01
		});
		tone(ctx, dest, {
			frequency: 277,
			duration: 0.6,
			type: 'triangle',
			gain: 0.05,
			attack: 0.01
		});
	},

	// A cat landing a pounce: a soft thump with a quick rush of air
	'cat-pounce': (ctx, dest) => {
		tone(ctx, dest, { frequency: 170, glideTo: 70, duration: 0.14, type: 'sine', gain: 0.2 });
		noise(ctx, dest, {
			duration: 0.1,
			filterType: 'lowpass',
			filterFrequency: 1200,
			gain: 0.1,
			attack: 0.02
		});
	},

	// A star earned on the result screen: a bright two-note ping; intensity lifts the pitch for each star
	'star-earn': (ctx, dest, intensity) => {
		const base = 660 * (1 + intensity * 0.5);
		tone(ctx, dest, { frequency: base, duration: 0.25, type: 'triangle', gain: 0.14 });
		tone(ctx, dest, {
			frequency: base * 1.5,
			duration: 0.3,
			type: 'sine',
			gain: 0.1,
			delay: 0.07
		});
	},

	// A candle pinched out: a short puff of air
	'candle-snuff': (ctx, dest) =>
		noise(ctx, dest, {
			duration: 0.2,
			filterType: 'bandpass',
			filterFrequency: 3000,
			filterTo: 1400,
			q: 0.9,
			gain: 0.2,
			attack: 0.02
		}),

	// One line of the pentagram taking light: a dark rising swell with a hiss of sparks. Intensity
	// (how far along the star we are) lifts the pitch, so the five lines climb.
	'ritual-line': (ctx, dest, intensity) => {
		const base = 150 + intensity * 140;
		tone(ctx, dest, {
			frequency: base,
			glideTo: base * 2,
			duration: 0.5,
			type: 'sine',
			gain: 0.2,
			attack: 0.05
		});
		tone(ctx, dest, {
			frequency: base * 1.5,
			glideTo: base * 3,
			duration: 0.45,
			type: 'triangle',
			gain: 0.08,
			attack: 0.08
		});
		noise(ctx, dest, {
			duration: 0.35,
			filterType: 'highpass',
			filterFrequency: 4500,
			gain: 0.07,
			attack: 0.1
		});
	},

	// A satellite ping: a clean sonar blip with a softer echo
	'sonar-ping': (ctx, dest) => {
		tone(ctx, dest, { frequency: 1320, glideTo: 1180, duration: 0.32, type: 'sine', gain: 0.22 });
		tone(ctx, dest, {
			frequency: 1320,
			glideTo: 1180,
			duration: 0.4,
			type: 'sine',
			gain: 0.08,
			delay: 0.22
		});
	},

	// A transponder going dark: a quick falling blip
	'ais-off': (ctx, dest) =>
		tone(ctx, dest, { frequency: 640, glideTo: 140, duration: 0.2, type: 'triangle', gain: 0.16 }),

	// The star complete: a deep boom, a swell of noise and a minor chord blooming over it
	'ritual-burst': (ctx, dest) => {
		tone(ctx, dest, { frequency: 92, glideTo: 36, duration: 1.5, type: 'sine', gain: 0.5 });
		noise(ctx, dest, {
			duration: 1.7,
			filterType: 'lowpass',
			filterFrequency: 1600,
			filterTo: 90,
			gain: 0.3,
			attack: 0.03
		});
		[293.66, 349.23, 440, 587.33].forEach((frequency, index) =>
			tone(ctx, dest, {
				frequency,
				duration: 2.2,
				type: 'triangle',
				gain: 0.07,
				attack: 0.25,
				delay: 0.08 + index * 0.05
			})
		);
	},

	// A satellite link being cut: a crackle and a quick falling blip
	'link-snap': (ctx, dest, intensity) => {
		noise(ctx, dest, {
			duration: 0.09,
			filterType: 'highpass',
			filterFrequency: 2600,
			gain: 0.14 + intensity * 0.06
		});
		tone(ctx, dest, {
			frequency: 1100 + intensity * 500,
			glideTo: 260,
			duration: 0.12,
			type: 'square',
			gain: 0.13
		});
	},

	// A moose hearing something: a short, questioning rise
	'maple-alert': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 330, duration: 0.08, type: 'triangle', gain: 0.16 },
			{ frequency: 520, duration: 0.14, type: 'triangle', gain: 0.16, delay: 0.08 }
		]),

	// Picking up or using a gadget: a bright two-note blip
	'maple-gadget': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 660, duration: 0.07, type: 'square', gain: 0.09 },
			{ frequency: 990, duration: 0.1, type: 'square', gain: 0.09, delay: 0.06 }
		]),

	// A heavy lever thrown: a clunk and a latch
	'maple-lever': (ctx, dest) => {
		tone(ctx, dest, { frequency: 150, glideTo: 70, duration: 0.14, type: 'triangle', gain: 0.26 });
		tone(ctx, dest, { frequency: 900, duration: 0.04, type: 'square', gain: 0.08, delay: 0.14 });
	},

	// Time running backwards: a quick falling sweep
	'maple-rewind': (ctx, dest) =>
		tone(ctx, dest, { frequency: 900, glideTo: 220, duration: 0.25, type: 'sawtooth', gain: 0.1 }),

	// A low two-note horn announcing the next wave
	'wave-horn': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 196, duration: 0.22, type: 'sawtooth', gain: 0.16 },
			{ frequency: 262, duration: 0.34, type: 'sawtooth', gain: 0.17, delay: 0.2 }
		]),

	// A rally tap: a bright rising blip whose pitch climbs with the streak
	'poll-rally': (ctx, dest, intensity) =>
		sequence(ctx, dest, [
			{ frequency: 520 + intensity * 520, duration: 0.07, type: 'triangle', gain: 0.17 },
			{ frequency: 780 + intensity * 780, duration: 0.1, type: 'triangle', gain: 0.15, delay: 0.05 }
		]),

	// A scandal breaking: a low thud under a falling, snarling buzz
	'poll-scandal': (ctx, dest, intensity) => {
		tone(ctx, dest, { frequency: 120, glideTo: 55, duration: 0.25, type: 'triangle', gain: 0.26 });
		tone(ctx, dest, {
			frequency: 330 + intensity * 100,
			glideTo: 140,
			duration: 0.22,
			type: 'sawtooth',
			gain: 0.13
		});
	},

	// A dull, short click for an action that is not ready yet
	'energy-empty': (ctx, dest) =>
		tone(ctx, dest, { frequency: 140, glideTo: 90, duration: 0.09, type: 'triangle', gain: 0.18 }),

	// A blade glancing off armour plating: a bright metallic ting
	'slice-clang': (ctx, dest, intensity) => {
		tone(ctx, dest, {
			frequency: 1180 + intensity * 200,
			duration: 0.14,
			type: 'square',
			gain: 0.1
		});
		tone(ctx, dest, { frequency: 1770, duration: 0.18, type: 'sine', gain: 0.1, delay: 0.01 });
	},

	// Time slowing down: a long falling sweep
	'slice-focus-in': (ctx, dest) => {
		tone(ctx, dest, { frequency: 700, glideTo: 120, duration: 0.5, type: 'sine', gain: 0.2 });
		noise(ctx, dest, {
			duration: 0.45,
			filterType: 'lowpass',
			filterFrequency: 1800,
			filterTo: 300,
			gain: 0.08
		});
	},

	// Time speeding up again: a short rising sweep
	'slice-focus-out': (ctx, dest) =>
		tone(ctx, dest, { frequency: 160, glideTo: 640, duration: 0.25, type: 'sine', gain: 0.15 }),

	// A missile leaving and whistling down: a quick falling tone over a hiss
	'shell-whistle': (ctx, dest, intensity) => {
		tone(ctx, dest, {
			frequency: 1500 + intensity * 400,
			glideTo: 420,
			duration: 0.4,
			type: 'sine',
			gain: 0.07
		});
		noise(ctx, dest, {
			duration: 0.3,
			filterType: 'highpass',
			filterFrequency: 3000,
			gain: 0.05
		});
	},

	// A depth charge going off underwater: a muffled, low thump
	'depth-charge': (ctx, dest) => {
		tone(ctx, dest, { frequency: 120, glideTo: 38, duration: 0.7, type: 'sine', gain: 0.4 });
		noise(ctx, dest, {
			duration: 0.6,
			filterType: 'lowpass',
			filterFrequency: 500,
			filterTo: 70,
			gain: 0.25
		});
	},

	// A ship going under: a groan falling away over bubbling noise
	'ship-sink': (ctx, dest) => {
		tone(ctx, dest, { frequency: 180, glideTo: 50, duration: 1.4, type: 'sawtooth', gain: 0.12 });
		noise(ctx, dest, {
			duration: 1.5,
			filterType: 'lowpass',
			filterFrequency: 900,
			filterTo: 120,
			gain: 0.16
		});
	},

	// A wailing two-tone siren for a crisis landing on the desk
	'war-crisis': (ctx, dest, intensity) =>
		sequence(ctx, dest, [
			{
				frequency: 520 + intensity * 80,
				glideTo: 380,
				duration: 0.2,
				type: 'sawtooth',
				gain: 0.14
			},
			{
				frequency: 520 + intensity * 80,
				glideTo: 380,
				duration: 0.2,
				type: 'sawtooth',
				gain: 0.14,
				delay: 0.22
			}
		]),

	// A rubber stamp hitting paper: a thump and a short papery slap
	'war-stamp': (ctx, dest, intensity) => {
		tone(ctx, dest, { frequency: 120, glideTo: 60, duration: 0.1, type: 'triangle', gain: 0.22 });
		noise(ctx, dest, {
			duration: 0.06,
			filterType: 'bandpass',
			filterFrequency: 1800,
			gain: 0.08 + intensity * 0.05
		});
	},

	// Distant war drums when the Pact steps up a tier
	'war-escalate': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 80, glideTo: 50, duration: 0.18, type: 'triangle', gain: 0.24 },
			{ frequency: 80, glideTo: 50, duration: 0.18, type: 'triangle', gain: 0.24, delay: 0.22 },
			{ frequency: 62, glideTo: 40, duration: 0.4, type: 'triangle', gain: 0.28, delay: 0.5 }
		]),

	// A deep two-tone ship's foghorn with a slow swell, rolling out over the sea
	foghorn: (ctx, dest, intensity) => {
		for (const frequency of [92, 138]) {
			tone(ctx, dest, {
				frequency,
				glideTo: frequency * 0.97,
				duration: 1.5,
				type: 'sawtooth',
				gain: 0.07 + intensity * 0.05,
				attack: 0.25,
				release: 1.25
			});
		}
		noise(ctx, dest, {
			duration: 1.2,
			filterType: 'lowpass',
			filterFrequency: 300,
			gain: 0.05
		});
	},

	// A stuttering digital glitch when the spoofer switches on
	'spoof-glitch': (ctx, dest) => {
		noise(ctx, dest, { duration: 0.12, filterType: 'highpass', filterFrequency: 3000, gain: 0.14 });
		sequence(ctx, dest, [
			{ frequency: 900, duration: 0.04, type: 'square', gain: 0.1 },
			{ frequency: 380, duration: 0.04, type: 'square', gain: 0.1, delay: 0.05 },
			{ frequency: 1300, duration: 0.05, type: 'square', gain: 0.1, delay: 0.1 }
		]);
	},

	// A two-tone coast guard siren
	'patrol-siren': (ctx, dest) =>
		sequence(ctx, dest, [
			{ frequency: 720, duration: 0.18, type: 'triangle', gain: 0.17 },
			{ frequency: 540, duration: 0.18, type: 'triangle', gain: 0.17, delay: 0.19 },
			{ frequency: 720, duration: 0.18, type: 'triangle', gain: 0.17, delay: 0.38 }
		]),

	// Something brittle giving way: a dry, gritty crackle that decays into crumbs
	crunch: (ctx, dest, intensity) => {
		const strength = 0.5 + Math.min(1, Math.max(0, intensity)) * 0.5;
		noise(ctx, dest, {
			duration: 0.16,
			filterType: 'lowpass',
			filterFrequency: 1800,
			filterTo: 380,
			gain: 0.26 * strength,
			attack: 0.005
		});
		for (const [delay, frequency, gain] of [
			[0.05, 3200, 0.16],
			[0.11, 2400, 0.12]
		] as const) {
			noise(ctx, dest, {
				duration: 0.05,
				filterType: 'bandpass',
				filterFrequency: frequency,
				q: 1.4,
				gain: gain * strength,
				delay
			});
		}
	},

	// A combo climbing: three quick notes that climb with the streak
	'combo-up': (ctx, dest, intensity) => {
		const step = Math.round(Math.min(1, Math.max(0, intensity)) * 6);
		const base = 440 * Math.pow(1.12, step);
		[1, 1.25, 1.5].forEach((ratio, index) =>
			tone(ctx, dest, {
				frequency: base * ratio,
				duration: 0.08,
				type: 'triangle',
				gain: 0.16,
				delay: index * 0.055
			})
		);
	},

	// A coin landing in the wallet: a bright metallic ching
	coin: (ctx, dest) => {
		tone(ctx, dest, { frequency: 988, glideTo: 1319, duration: 0.08, type: 'square', gain: 0.12 });
		tone(ctx, dest, { frequency: 1319, duration: 0.22, type: 'triangle', gain: 0.16, delay: 0.06 });
		tone(ctx, dest, { frequency: 2637, duration: 0.18, type: 'sine', gain: 0.06, delay: 0.06 });
	},

	// A level up: a rising four-note fanfare with a shimmer on top
	'level-up': (ctx, dest) => {
		sequence(ctx, dest, [
			{ frequency: 523.25, duration: 0.1, type: 'triangle', gain: 0.18 },
			{ frequency: 659.25, duration: 0.1, type: 'triangle', gain: 0.18, delay: 0.09 },
			{ frequency: 783.99, duration: 0.1, type: 'triangle', gain: 0.18, delay: 0.18 },
			{ frequency: 1046.5, duration: 0.3, type: 'triangle', gain: 0.2, delay: 0.27 }
		]);
		tone(ctx, dest, { frequency: 2093, duration: 0.35, type: 'sine', gain: 0.05, delay: 0.27 });
	}
};
