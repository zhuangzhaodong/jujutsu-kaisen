import * as Tone from '@/lib/tone';
import type { HitFeedbackProfile, HitMaterial, HitTier } from './hit-feel-config';
import { isMobileDevice } from './perf-tier';

interface BandRig {
  lowSynth: Tone.MembraneSynth;
  lowFilter: Tone.Filter;
  lowCompressor: Tone.Compressor;
  lowBus: Tone.Volume;
  midNoise: Tone.NoiseSynth;
  midPing: Tone.Synth;
  midFilter: Tone.Filter;
  midBus: Tone.Volume;
  highNoise: Tone.NoiseSynth;
  highFilter: Tone.Filter;
  highBus: Tone.Volume;
}

/**
 * 3-band parallel impact synthesizer built strictly on @/lib/tone:
 * - Low band (60–120 Hz): punch body routed through Tone.Compressor
 * - Mid band (2–4 kHz): material shatter/blade-clash bandpass bus
 * - High band (>8 kHz): wind-slice/metallic sting highpass bus
 * Synchronized in a single hit-frame dispatch with ±5–10% pitch jitter.
 */
export class HitSfxSynth {
  private rig: BandRig | null = null;
  private started = false;
  private starting = false;
  private lastTriggerMs = -Infinity;

  unlock(): void {
    if (this.started || this.starting || typeof window === 'undefined') return;
    this.starting = true;
    void Tone.start()
      .then(() => {
        this.started = true;
        this.ensureRig();
      })
      .catch(() => {
        this.starting = false;
      });
  }

  trigger(tier: HitTier, material: HitMaterial, profile: HitFeedbackProfile, nowMs: number): boolean {
    if (!this.started || Tone.isMuted()) return false;
    const mobile = isMobileDevice();
    if (nowMs - this.lastTriggerMs < (mobile ? 68 : 24)) return false;
    this.lastTriggerMs = nowMs;
    const rig = this.ensureRig();
    if (rig === null) return false;

    // ±5–10% pitch randomization per hit to avoid repetitive machine-gunning.
    const jitter = 0.91 + Math.random() * 0.18;
    // Map sfxGainDb (6..10 dB above whiff baseline) cleanly onto each bus.
    const gainBoost = profile.sfxGainDb - 10;

    // 1. Low band (60–120 Hz): meaty fist punch body vs tight blade impact + compressor
    const isFist = material === 'fist';
    const isBlade = material === 'blade';
    const baseLowHz = isFist
      ? tier === 'heavy' || tier === 'ultimate'
        ? 66
        : tier === 'medium'
          ? 80
          : 94
      : tier === 'ultimate'
        ? 68
        : tier === 'heavy'
          ? 76
          : tier === 'medium'
            ? 92
            : 108;
    const lowDur = isFist ? (tier === 'heavy' ? 0.13 : 0.085) : tier === 'ultimate' ? 0.14 : tier === 'heavy' ? 0.11 : tier === 'medium' ? 0.08 : 0.055;
    rig.lowBus.volume.value = (isFist ? -2.2 : isBlade ? -6.5 : -5) + gainBoost;
    rig.lowSynth.triggerAttackRelease(baseLowHz * jitter, lowDur);

    // 2. Mid band (2–4 kHz): fist leather/bone smack vs metallic katana ring & shatter
    const midFreq = isBlade ? 3750 : isFist ? 1850 : material === 'lightning' ? 3200 : material === 'heavy' ? 2250 : material === 'blood' ? 2100 : 2750;
    rig.midFilter.frequency.value = midFreq * jitter;
    rig.midBus.volume.value = (isBlade ? -6.5 : isFist ? -7.2 : -9) + gainBoost;
    rig.midNoise.triggerAttackRelease(isFist ? 0.055 : tier === 'light' ? 0.045 : 0.085);
    if (isBlade || material === 'lightning') {
      rig.midPing.triggerAttackRelease((isBlade ? 2680 : 2950) * jitter, isBlade ? 0.07 : 0.055);
    } else if (isFist) {
      // Short percussive bone-knuckle pop on fist impacts.
      rig.midPing.triggerAttackRelease(340 * jitter, 0.032);
    }

    // 3. High band (>8 kHz): crisp blade steel-zing vs sharp air-crack (skip on mobile light hits to stay lightweight)
    if (!mobile || tier !== 'light') {
      const highFreq = isBlade ? 9800 : material === 'lightning' ? 10400 : isFist ? 8200 : 8600;
      rig.highFilter.frequency.value = highFreq * jitter;
      rig.highBus.volume.value = (isBlade ? -8.5 : material === 'lightning' ? -10.5 : isFist ? -13 : -15) + gainBoost;
      rig.highNoise.triggerAttackRelease(isBlade ? 0.068 : tier === 'light' ? 0.032 : 0.062);
    }
    return true;
  }

  dispose(): void {
    const rig = this.rig;
    if (rig === null) return;
    this.rig = null;
    rig.lowSynth.dispose();
    rig.lowFilter.dispose();
    rig.lowCompressor.dispose();
    rig.lowBus.dispose();
    rig.midNoise.dispose();
    rig.midPing.dispose();
    rig.midFilter.dispose();
    rig.midBus.dispose();
    rig.highNoise.dispose();
    rig.highFilter.dispose();
    rig.highBus.dispose();
  }

  private ensureRig(): BandRig | null {
    if (this.rig !== null) return this.rig;
    try {
      const wire = <T extends { connect: (dest: Tone.InputNode) => T }>(from: T, to: unknown): T => from.connect(to as Tone.InputNode);

      const lowBus = new Tone.Volume(-6).toDestination();
      const lowCompressor = wire(new Tone.Compressor({ threshold: -18, ratio: 4, attack: 0.003, release: 0.08 }), lowBus);
      const lowFilter = wire(new Tone.Filter({ frequency: 120, type: 'lowpass', rolloff: -24 }), lowCompressor);
      const lowSynth = wire(
        new Tone.MembraneSynth({
          pitchDecay: 0.042,
          octaves: 2.2,
          oscillator: { type: 'sine' },
          envelope: { attack: 0.001, decay: 0.13, sustain: 0, release: 0.05 },
        }),
        lowFilter,
      );

      const midBus = new Tone.Volume(-10).toDestination();
      const midFilter = wire(new Tone.Filter({ frequency: 2800, type: 'bandpass', Q: 1.8 }), midBus);
      const midNoise = wire(
        new Tone.NoiseSynth({
          noise: { type: 'pink' },
          envelope: { attack: 0.001, decay: 0.075, sustain: 0, release: 0.025 },
        }),
        midFilter,
      );
      const midPing = wire(
        new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.001, decay: 0.065, sustain: 0, release: 0.02 },
        }),
        midFilter,
      );
      midPing.volume.value = -8;

      const highBus = new Tone.Volume(-13).toDestination();
      const highFilter = wire(new Tone.Filter({ frequency: 8800, type: 'highpass', rolloff: -12 }), highBus);
      const highNoise = wire(
        new Tone.NoiseSynth({
          noise: { type: 'white' },
          envelope: { attack: 0.001, decay: 0.048, sustain: 0, release: 0.02 },
        }),
        highFilter,
      );

      this.rig = { lowSynth, lowFilter, lowCompressor, lowBus, midNoise, midPing, midFilter, midBus, highNoise, highFilter, highBus };
      return this.rig;
    } catch {
      return null;
    }
  }
}
