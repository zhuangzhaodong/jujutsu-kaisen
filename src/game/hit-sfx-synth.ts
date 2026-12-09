import * as Tone from '@/lib/tone';
import type { HitFeedbackProfile, HitMaterial, HitTier } from './hit-feel-config';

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

  trigger(tier: HitTier, material: HitMaterial, profile: HitFeedbackProfile, nowMs: number): void {
    if (!this.started || Tone.isMuted()) return;
    if (nowMs - this.lastTriggerMs < 24) return;
    this.lastTriggerMs = nowMs;
    const rig = this.ensureRig();
    if (rig === null) return;

    // ±5–10% pitch randomization per hit to avoid repetitive machine-gunning.
    const jitter = 0.91 + Math.random() * 0.18;
    // Map sfxGainDb (6..10 dB above whiff baseline) cleanly onto each bus.
    const gainBoost = profile.sfxGainDb - 10;

    // 1. Low band (60–120 Hz): impact punch body + compressor
    const baseLowHz = tier === 'ultimate' ? 68 : tier === 'heavy' ? 76 : tier === 'medium' ? 92 : 108;
    const lowDur = tier === 'ultimate' ? 0.14 : tier === 'heavy' ? 0.11 : tier === 'medium' ? 0.08 : 0.055;
    rig.lowBus.volume.value = -5 + gainBoost;
    rig.lowSynth.triggerAttackRelease(baseLowHz * jitter, lowDur);

    // 2. Mid band (2–4 kHz): material collision / shatter / blade ring
    const midFreq = material === 'blade' ? 3600 : material === 'lightning' ? 3200 : material === 'heavy' ? 2250 : material === 'blood' ? 2100 : 2750;
    rig.midFilter.frequency.value = midFreq * jitter;
    rig.midBus.volume.value = -9 + gainBoost;
    rig.midNoise.triggerAttackRelease(tier === 'light' ? 0.045 : 0.085);
    if (material === 'blade' || material === 'lightning') {
      rig.midPing.triggerAttackRelease((material === 'blade' ? 2450 : 2950) * jitter, 0.055);
    }

    // 3. High band (>8 kHz): crisp air-slice / razor zing / spark hiss
    const highFreq = material === 'blade' ? 9600 : material === 'lightning' ? 10400 : 8600;
    rig.highFilter.frequency.value = highFreq * jitter;
    rig.highBus.volume.value = (material === 'blade' || material === 'lightning' ? -11 : -15) + gainBoost;
    rig.highNoise.triggerAttackRelease(tier === 'light' ? 0.032 : 0.062);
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
