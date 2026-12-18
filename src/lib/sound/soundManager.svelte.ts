/*
 * Global sound effects switch: lazily creates a single AudioContext (browsers require a user
 * gesture before audio can start, and every call to play() is itself triggered by one), routes
 * every sound through one master gain so muting is instant and click-free, and remembers the
 * player's mute preference the same way shootdown/pipeline remember their settings.
 */
import { localStore } from '#lib/services/storage.js';
import { EAGER_CLIPS, warmClips, type ClipId } from './clips';
import { SOUNDS, type SoundId } from './sounds';

const SETTINGS_KEY = 'sound:settings';

interface SoundSettings {
	muted: boolean;
	/** Master volume from 0 to 1; saves from before the slider have none */
	volume?: number;
}

const isSettings = (value: unknown): value is SoundSettings =>
	typeof value === 'object' &&
	value !== null &&
	typeof (value as SoundSettings).muted === 'boolean' &&
	((value as SoundSettings).volume === undefined ||
		typeof (value as SoundSettings).volume === 'number');

/** The master gain at full volume, as the sounds were balanced against */
const FULL_GAIN = 0.5;

const clampVolume = (value: number) =>
	Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;

class SoundManager {
	muted = $state(false);
	/** Master volume from 0 to 1 */
	volume = $state(1);

	#ctx: AudioContext | null = null;
	#master: GainNode | null = null;
	// The recorded clips are decoded once the first gesture gives us a context, in the background
	#warmed = false;
	#toWarm = new Set<ClipId>(EAGER_CLIPS);

	constructor() {
		const saved = localStore().read<SoundSettings>(SETTINGS_KEY, { muted: false }, isSettings);
		this.muted = saved.muted;
		this.volume = clampVolume(saved.volume ?? 1);
	}

	/**
	 * Plays a sound effect; silently does nothing when muted or when audio is unavailable. The
	 * optional intensity (0 to 1) lets sounds such as impacts scale with how hard something was,
	 * and the optional pan (-1 left to 1 right) places a sound in the stereo field.
	 */
	play(id: SoundId, intensity = 1, pan = 0) {
		if (this.muted) return;
		const context = this.#ensureContext();
		if (!context) return;
		try {
			SOUNDS[id](context, this.#destination(context, pan), Math.min(1, Math.max(0, intensity)));
		} catch {
			// Best-effort: a sound glitch should never break gameplay
		}
	}

	/**
	 * Asks for recorded clips to be decoded ahead of time, so a voice line lands on cue; a game
	 * calls it for the long lines it plays. Without a context yet, they are decoded on the first
	 * gesture together with the short lines.
	 */
	warm(...ids: ClipId[]) {
		for (const id of ids) this.#toWarm.add(id);
		if (this.#ctx && this.#warmed) warmClips(this.#ctx, ids);
	}

	/** The master gain, or a stereo panner in front of it when the sound is placed to one side */
	#destination(context: AudioContext, pan: number): AudioNode {
		if (pan === 0 || typeof context.createStereoPanner !== 'function') return this.#master!;
		const panner = context.createStereoPanner();
		panner.pan.value = Math.min(1, Math.max(-1, pan));
		panner.connect(this.#master!);
		return panner;
	}

	setMuted(muted: boolean) {
		this.muted = muted;
		this.#save();
	}

	/** Sets the master volume (0 to 1); sounds that are playing follow at once */
	setVolume(volume: number) {
		this.volume = clampVolume(volume);
		if (this.#master && this.#ctx) {
			this.#master.gain.setTargetAtTime(FULL_GAIN * this.volume, this.#ctx.currentTime, 0.02);
		}
		this.#save();
	}

	#save() {
		localStore().write(SETTINGS_KEY, {
			muted: this.muted,
			volume: this.volume
		} satisfies SoundSettings);
	}

	toggleMuted() {
		this.setMuted(!this.muted);
	}

	#createMaster(context: AudioContext): GainNode {
		const master = context.createGain();
		master.gain.value = FULL_GAIN * this.volume;
		master.connect(context.destination);
		return master;
	}

	/**
	 * Silences everything that is still playing, such as a long voice line when the player leaves
	 * a game. Sounds already started are cut off from the output, and later ones go through a
	 * fresh master gain, so the next page sounds as usual.
	 */
	stopAll() {
		if (!this.#master) return;
		this.#master.disconnect();
		this.#master = null;
	}

	#ensureContext(): AudioContext | null {
		if (typeof window === 'undefined') return null;
		const AudioContextClass =
			window.AudioContext ??
			(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioContextClass) return null;
		if (!this.#ctx) {
			this.#ctx = new AudioContextClass();
			this.#suspendWhileHidden(this.#ctx);
		}
		if (!this.#master) this.#master = this.#createMaster(this.#ctx);
		if (this.#ctx.state === 'suspended') void this.#ctx.resume();
		// Decoding only needs a context, not playback, so do the slow part now rather than when a
		// voice line is supposed to land; a failure is retried by the next playClip.
		if (!this.#warmed) {
			this.#warmed = true;
			warmClips(this.#ctx, this.#toWarm);
		}
		return this.#ctx;
	}

	/**
	 * A running context keeps the audio thread rendering silence, which costs battery and keeps a
	 * phone's browser from freezing a hidden tab. Suspend it while the page is hidden; coming back
	 * resumes it, and the next play() resumes it too should the browser refuse without a gesture.
	 */
	#suspendWhileHidden(context: AudioContext) {
		if (typeof document === 'undefined') return;
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'hidden') {
				if (context.state === 'running') void context.suspend().catch(() => {});
			} else if (context.state === 'suspended') {
				void context.resume().catch(() => {});
			}
		});
	}
}

let shared: SoundManager | undefined;

/** The app-wide sound manager (created on first use) */
export function soundManager(): SoundManager {
	shared ??= new SoundManager();
	return shared;
}
